<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import * as THREE from 'three';
import { SceneManager } from '../core/SceneManager';
import { WallBuilder } from '../core/WallBuilder';
import { FurnitureManager } from '../core/FurnitureManager';
import { 
  state, 
  selectObject, 
  addWall, 
  addOpening, 
  addFurniture, 
  updateFurniture,
  saveHistory 
} from '../store/editorState';
import { Vector2D } from '../types/editor';

const containerRef = ref<HTMLDivElement | null>(null);
let sceneManager: SceneManager | null = null;

// 狀態變量
const isDrawingWall = ref(false);
const wallStartPoint = ref<Vector2D | null>(null);
const currentMousePos = ref<Vector2D | null>(null);
const wallLength = ref(0);

// 2D 直接拖曳家具狀態
const isDraggingFurniture = ref(false);
const dragOffset = new THREE.Vector3();

// 端點吸附鎖點狀態
const snappedPoint = ref<Vector2D | null>(null);
let snapIndicator: THREE.Mesh | null = null;

// UI 標籤跟隨滑鼠
const tooltipStyle = ref({ display: 'none', left: '0px', top: '0px' });

// 預覽 2D 畫牆的線段與門窗預覽
let previewLine: THREE.Line | null = null;
let previewOpeningMesh: THREE.Mesh | null = null;

onMounted(() => {
  if (!containerRef.value) return;

  // 1. 初始化 SceneManager
  sceneManager = new SceneManager(containerRef.value);

  // 2. 初始化核心渲染模組
  WallBuilder.init(sceneManager.scene);
  FurnitureManager.init(sceneManager.scene);
  FurnitureManager.setupTransformControls(
    sceneManager.scene, 
    sceneManager.activeCamera, 
    sceneManager.renderer.domElement
  );

  // 3. 首次渲染
  WallBuilder.rebuildAll(sceneManager.scene);
  FurnitureManager.rebuildAll();

  // 4. 建立 2D 畫線預覽物件 - 改為蜜桃洋紅高對比
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const lineMat = new THREE.LineBasicMaterial({ color: '#f43f5e', linewidth: 3, depthTest: false });
  previewLine = new THREE.Line(lineGeo, lineMat);
  previewLine.visible = false;
  previewLine.renderOrder = 999;
  sceneManager.scene.add(previewLine);

  // 4.5 建立 2D 鎖點吸附深玫瑰紅指示環
  const snapGeo = new THREE.RingGeometry(0.12, 0.20, 32);
  const snapMat = new THREE.MeshBasicMaterial({
    color: '#be123c', // 深玫瑰紅
    side: THREE.DoubleSide,
    depthTest: false,
    transparent: true,
    opacity: 0.8
  });
  snapIndicator = new THREE.Mesh(snapGeo, snapMat);
  snapIndicator.rotation.x = -Math.PI / 2; // 水平躺在地面
  snapIndicator.visible = false;
  snapIndicator.renderOrder = 1000;
  sceneManager.scene.add(snapIndicator);

  // 6. 監聽點擊與移動
  containerRef.value.addEventListener('mousedown', handleMouseDown);
  containerRef.value.addEventListener('mousemove', handleMouseMove);
  containerRef.value.addEventListener('mouseup', handleMouseUp);
  containerRef.value.addEventListener('contextmenu', handleContextMenu);
});

onBeforeUnmount(() => {
  if (containerRef.value) {
    containerRef.value.removeEventListener('mousedown', handleMouseDown);
    containerRef.value.removeEventListener('mousemove', handleMouseMove);
    containerRef.value.removeEventListener('mouseup', handleMouseUp);
    containerRef.value.removeEventListener('contextmenu', handleContextMenu);
  }
  if (sceneManager) {
    sceneManager.dispose();
  }
});

// 監聽 Store 資料變更並即時重建
watch(
  () => [state.walls, state.openings, state.floors],
  () => {
    if (sceneManager) {
      WallBuilder.rebuildAll(sceneManager.scene);
    }
  },
  { deep: true }
);

watch(
  () => state.furnitures,
  () => {
    FurnitureManager.rebuildAll();
  },
  { deep: true }
);

// 監聽選擇物件變更
watch(
  () => [state.selectedId, state.selectedType],
  ([newId, newType]) => {
    if (newType === 'furniture') {
      FurnitureManager.attachTo(newId as string);
    } else {
      FurnitureManager.attachTo(null);
    }
  }
);

// -------------------------------------------------------------
// 滑鼠事件處理 (繪製與選取)
// -------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// 取得滑鼠在地面 Y=0 的交點 (cm)
function getGroundIntersect(e: MouseEvent): Vector2D | null {
  if (!sceneManager || !containerRef.value) return null;

  const rect = containerRef.value.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, sceneManager.activeCamera);
  const intersects = raycaster.intersectObject(sceneManager.groundPlane);

  if (intersects.length > 0) {
    let x = intersects[0].point.x * 100;
    let y = intersects[0].point.z * 100; // Three.js Z 軸對應 2D Y 軸

    // 1. 端點吸附 (Vertex Snapping) - 優先於網格吸附，便於閉合房間
    let vertexSnapped = false;
    let snapPt: Vector2D | null = null;
    
    if (state.toolType === 'wall') {
      const snapTolerance = 25; // 25cm 內自動吸附
      let minDist = snapTolerance;

      for (const wall of state.walls) {
        const dStart = Math.hypot(wall.start.x - x, wall.start.y - y);
        if (dStart < minDist) {
          minDist = dStart;
          snapPt = wall.start;
        }
        const dEnd = Math.hypot(wall.end.x - x, wall.end.y - y);
        if (dEnd < minDist) {
          minDist = dEnd;
          snapPt = wall.end;
        }
      }

      if (snapPt) {
        x = snapPt.x;
        y = snapPt.y;
        vertexSnapped = true;
      }
    }
    
    snappedPoint.value = snapPt;

    // 2. 網格吸附 (Snap to Grid)
    if (!vertexSnapped && state.settings.gridSnap && state.toolType !== 'select') {
      const snap = state.settings.gridSize;
      x = Math.round(x / snap) * snap;
      y = Math.round(y / snap) * snap;
    }
    return { x, y };
  }
  return null;
}

// 畫牆鎖點與自動正交吸附輔助函數
function getWallTargetPoint(pt: Vector2D, start: Vector2D, isShiftPressed: boolean): Vector2D {
  if (snappedPoint.value) {
    return snappedPoint.value; // 若有端點吸附，直接使用端點
  }

  const target = { ...pt };
  const dx = pt.x - start.x;
  const dy = pt.y - start.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 5) return target; // 距離太近不處理

  // 當夾角接近水平/垂直 (5 度內) 或按住 Shift 時自動鎖定正交
  const angle = Math.abs(Math.atan2(dy, dx)); // [0, Math.PI]
  const angleDeg = (angle * 180) / Math.PI;

  const isCloseToHorizontal = angleDeg < 5 || angleDeg > 175;
  const isCloseToVertical = Math.abs(angleDeg - 90) < 5;

  if (isShiftPressed || isCloseToHorizontal || isCloseToVertical) {
    if (Math.abs(dx) > Math.abs(dy)) {
      target.y = start.y;
      if (state.settings.gridSnap) {
        const snap = state.settings.gridSize;
        target.x = Math.round(target.x / snap) * snap;
      }
    } else {
      target.x = start.x;
      if (state.settings.gridSnap) {
        const snap = state.settings.gridSize;
        target.y = Math.round(target.y / snap) * snap;
      }
    }
  }

  return target;
}

// 取得滑鼠所射中的所有場景 Mesh
function getRaycastIntersects(e: MouseEvent) {
  if (!sceneManager || !containerRef.value) return [];

  const rect = containerRef.value.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, sceneManager.activeCamera);
  
  // 對整個 scene 底下的物件進行檢測
  return raycaster.intersectObjects(sceneManager.scene.children, true);
}

function handleMouseDown(e: MouseEvent) {
  // 漫遊模式下禁止任何點擊選取、放置或編輯行為
  if (state.activeMode === 'ROAM') return;

  // 只處理左鍵
  if (e.button !== 0) return;

  // 如果 TransformControls 正在被使用，不進行任何操作
  if (FurnitureManager.transformControls && FurnitureManager.transformControls.dragging) {
    return;
  }

  const pt = getGroundIntersect(e);
  if (!pt) return;

  // 1. 牆體繪製模式
  if (state.toolType === 'wall' && state.activeMode === '2D') {
    if (!isDrawingWall.value) {
      // 點擊起點
      isDrawingWall.value = true;
      wallStartPoint.value = pt;
      currentMousePos.value = pt;
      
      if (previewLine) {
        previewLine.visible = true;
        updatePreviewLine(pt, pt);
      }
    } else {
      // 點擊終點，儲存牆壁
      const start = wallStartPoint.value!;
      const end = getWallTargetPoint(pt, start, e.shiftKey);

      // 長度大於 10cm 才儲存
      if (Math.hypot(end.x - start.x, end.y - start.y) > 10) {
        addWall(start, end);
      }

      // 如果按住 Shift 可以連續畫，否則結束畫牆
      if (e.shiftKey) {
        // 連續畫時將終點設為新的起點
        wallStartPoint.value = end;
        currentMousePos.value = end;
        updatePreviewLine(end, end);
      } else {
        isDrawingWall.value = false;
        wallStartPoint.value = null;
        currentMousePos.value = null;
        if (previewLine) previewLine.visible = false;
        if (snapIndicator) snapIndicator.visible = false;
        tooltipStyle.value = { display: 'none', left: '0px', top: '0px' };
      }
    }
  }

  // 2. 放置門窗模式
  else if ((state.toolType === 'door' || state.toolType === 'window') && state.activeMode === '2D') {
    const hits = getRaycastIntersects(e);
    // 尋找射中的牆壁 Mesh
    const wallHit = hits.find(h => h.object.userData && h.object.userData.type === 'wall');
    
    if (wallHit) {
      const wallId = wallHit.object.userData.id;
      const wallData = state.walls.find(w => w.id === wallId);
      
      if (wallData) {
        // 計算交點在牆壁上的 positionRatio
        // 我們將交點射中處投影到牆壁的 2D 線段上
        const pStart = wallData.start;
        const pEnd = wallData.end;
        const hitX = wallHit.point.x * 100;
        const hitY = wallHit.point.z * 100;

        // 計算向量
        const dx = pEnd.x - pStart.x;
        const dy = pEnd.y - pStart.y;
        const wallLenSq = dx*dx + dy*dy;

        if (wallLenSq > 0) {
          // 線段投影公式取得比例 ratio
          let ratio = ((hitX - pStart.x) * dx + (hitY - pStart.y) * dy) / wallLenSq;
          ratio = Math.max(0.1, Math.min(0.9, ratio)); // 限制不要擺在牆角邊緣

          addOpening(state.toolType, wallId, ratio);
          
          // 放完後切回選取工具
          state.toolType = 'select';
          if (previewOpeningMesh) previewOpeningMesh.visible = false;
        }
      }
    }
  }

  // 3. 放置家具模式
  else if (state.toolType === 'furniture') {
    const furnitureType = state.selectedFurnitureType;
    if (furnitureType) {
      let name = '家具';
      if (furnitureType === 'sofa') name = '現代沙發';
      else if (furnitureType === 'table') name = '北歐餐桌';
      else if (furnitureType === 'chair') name = '簡約餐椅';
      else if (furnitureType === 'bed') name = '雙人床鋪';
      else if (furnitureType === 'plant') name = '極簡盆栽';
      else if (furnitureType === 'light') name = '現代落地燈';
      else if (furnitureType === 'cabinet') name = '奶油收納櫃';
      else if (furnitureType === 'kitchen-counter') name = '北歐流理台';
      else if (furnitureType === 'bathtub') name = '治癒風浴缸';
      else if (furnitureType === 'toilet') name = '靜音馬桶';
      else if (furnitureType === 'bathroom-vanity') name = '大理石洗手台';
      else if (furnitureType === 'wardrobe') name = '木質大衣櫃';
      else if (furnitureType === 'shower-set') name = '淋浴花灑';
      else if (furnitureType === 'refrigerator') name = '復古冰箱';
      else if (furnitureType === 'coffee-table') name = '圓形茶几';
      else if (furnitureType === 'tv-bench') name = '木質電視櫃';
      else if (furnitureType === 'vanity-table') name = '法式化妝桌';

      // 在滑鼠點擊的地板點生成家具，高度貼齊地面
      addFurniture(furnitureType, name, { x: pt.x, y: 0, z: pt.y });
      
      state.toolType = 'select';
      state.selectedFurnitureType = null;
    }
  }

  // 4. 選取物件模式
  else if (state.toolType === 'select') {
    const hits = getRaycastIntersects(e);
    // 依優先順序選取：門窗(opening) > 家具(furniture) > 牆壁(wall) > 地板(floor)
    const openingHit = hits.find(h => h.object.userData && h.object.userData.type === 'opening');
    const furnitureHit = hits.find(h => h.object.userData && h.object.userData.type === 'furniture');
    const wallHit = hits.find(h => h.object.userData && h.object.userData.type === 'wall');
    const floorHit = hits.find(h => h.object.userData && h.object.userData.type === 'floor');

    if (openingHit) {
      selectObject(openingHit.object.userData.id, 'opening');
    } else if (furnitureHit) {
      selectObject(furnitureHit.object.userData.id, 'furniture');
      // 直接滑鼠拖曳移動家具 (2D/3D 通用)
      isDraggingFurniture.value = true;
      if (sceneManager) sceneManager.controls.enabled = false; // 拖曳時停用 OrbitControls 避免干擾
      
      const furn = state.furnitures.find(f => f.id === furnitureHit.object.userData.id);
      if (furn) {
        dragOffset.set(furn.position.x - pt.x, furn.position.y, furn.position.z - pt.y);
      }
    } else if (wallHit) {
      selectObject(wallHit.object.userData.id, 'wall');
    } else if (floorHit) {
      selectObject(floorHit.object.userData.id, 'floor');
    } else {
      // 點空處取消選取
      selectObject(null, null);
    }
  }
}

function handleMouseMove(e: MouseEvent) {
  // 漫遊模式下不處理任何編輯懸停預覽或吸附提示
  if (state.activeMode === 'ROAM') {
    if (tooltipStyle.value.display !== 'none') {
      tooltipStyle.value = { display: 'none', left: '0px', top: '0px' };
    }
    if (snapIndicator) snapIndicator.visible = false;
    return;
  }

  const pt = getGroundIntersect(e);
  if (!pt) return;

  // 0. 直接拖曳家具 (2D/3D 通用)
  if (isDraggingFurniture.value && state.selectedId && state.selectedType === 'furniture') {
    let dragX = pt.x + dragOffset.x;
    let dragZ = pt.y + dragOffset.z;
    
    if (state.settings.gridSnap) {
      const snap = state.settings.gridSize;
      dragX = Math.round(dragX / snap) * snap;
      dragZ = Math.round(dragZ / snap) * snap;
    }
    
    updateFurniture(state.selectedId, {
      position: {
        x: dragX,
        y: dragOffset.y, // 保持原本的 Y 軸高度
        z: dragZ
      }
    });
    
    if (snapIndicator) snapIndicator.visible = false;
    return;
  }

  // 1. 2D 畫牆預覽與長度 tooltip
  if (state.toolType === 'wall' && isDrawingWall.value && wallStartPoint.value) {
    const start = wallStartPoint.value;
    const targetPt = getWallTargetPoint(pt, start, e.shiftKey);
    
    currentMousePos.value = targetPt;
    
    // 計算 2D 長度 (cm)
    wallLength.value = Math.round(Math.hypot(targetPt.x - start.x, targetPt.y - start.y));

    // 更新 3D 虛擬預覽線
    updatePreviewLine(start, targetPt);

    // 更新端點吸附視覺指示環與預覽線顏色
    if (snapIndicator) {
      if (snappedPoint.value) {
        // 因相機高度調低，指示環 y 高度調整至 0.05
        snapIndicator.position.set(snappedPoint.value.x / 100, 0.05, snappedPoint.value.y / 100);
        snapIndicator.visible = true;
        if (previewLine) {
          (previewLine.material as THREE.LineBasicMaterial).color.set('#be123c'); // 吸附時為深玫瑰紅
        }
      } else {
        snapIndicator.visible = false;
        if (previewLine) {
          (previewLine.material as THREE.LineBasicMaterial).color.set('#f43f5e'); // 一般為蜜桃洋紅
        }
      }
    }

    // 更新 tooltip UI 的位置
    if (containerRef.value) {
      const rect = containerRef.value.getBoundingClientRect();
      const tooltipX = e.clientX - rect.left + 15;
      const tooltipY = e.clientY - rect.top + 15;
      tooltipStyle.value = {
        display: 'block',
        left: `${tooltipX}px`,
        top: `${tooltipY}px`
      };
    }
  }

  // 2. 門窗吸附與預覽線條 (2D 下有吸附提示)
  else if ((state.toolType === 'door' || state.toolType === 'window') && state.activeMode === '2D') {
    const hits = getRaycastIntersects(e);
    const wallHit = hits.find(h => h.object.userData && h.object.userData.type === 'wall');
    
    if (wallHit) {
      if (containerRef.value) {
        const rect = containerRef.value.getBoundingClientRect();
        tooltipStyle.value = {
          display: 'block',
          left: `${e.clientX - rect.left + 15}px`,
          top: `${e.clientY - rect.top + 15}px`
        };
      }
    } else {
      tooltipStyle.value = { display: 'none', left: '0px', top: '0px' };
    }
    
    if (snapIndicator) snapIndicator.visible = false;
  }
  
  // 其它情況隱藏 tooltip 與鎖點指示環
  else {
    if (tooltipStyle.value.display !== 'none') {
      tooltipStyle.value = { display: 'none', left: '0px', top: '0px' };
    }
    if (snapIndicator) snapIndicator.visible = false;
  }
}

function handleMouseUp(e: MouseEvent) {
  if (isDraggingFurniture.value) {
    isDraggingFurniture.value = false;
    if (sceneManager) {
      sceneManager.controls.enabled = true; // 恢復 OrbitControls
    }
    saveHistory();
  }
}

// 點擊右鍵取消當前操作 (如繪製中、放置中)
function handleContextMenu(e: MouseEvent) {
  e.preventDefault();
  // 漫遊模式下不變更工具狀態，防干擾右鍵平移
  if (state.activeMode === 'ROAM') return;
  
  if (isDrawingWall.value) {
    isDrawingWall.value = false;
    wallStartPoint.value = null;
    currentMousePos.value = null;
    if (previewLine) previewLine.visible = false;
    if (snapIndicator) snapIndicator.visible = false;
  }
  
  state.toolType = 'select';
  state.selectedFurnitureType = null;
  selectObject(null, null);
  tooltipStyle.value = { display: 'none', left: '0px', top: '0px' };
}

// 更新 3D 繪製預覽線
function updatePreviewLine(start: Vector2D, end: Vector2D) {
  if (!previewLine) return;
  const p1 = new THREE.Vector3(start.x / 100, 0.15, start.y / 100);
  const p2 = new THREE.Vector3(end.x / 100, 0.15, end.y / 100);
  
  previewLine.geometry.setFromPoints([p1, p2]);
  previewLine.geometry.computeBoundingSphere();
}

// 擷圖功能：隱藏 controls 和網格後拍照
defineExpose({
  takeScreenshot() {
    if (!sceneManager) return null;

    // 1. 備份輔助線顯示狀態
    const prevGridVisible = sceneManager.gridHelper.visible;

    // 2. 隱藏它們
    sceneManager.gridHelper.visible = false;

    // 3. 強制進行一次無輔助項的渲染
    sceneManager.renderer.render(sceneManager.scene, sceneManager.activeCamera);

    // 4. 取得 Data URL
    const dataUrl = sceneManager.renderer.domElement.toDataURL('image/png');

    // 5. 還原顯示狀態
    sceneManager.gridHelper.visible = prevGridVisible;
    sceneManager.renderer.render(sceneManager.scene, sceneManager.activeCamera);

    return dataUrl;
  }
});
</script>

<template>
  <div class="relative w-full h-full">
    <!-- Three.js Canvas Container -->
    <div 
      ref="containerRef" 
      class="canvas-container w-full h-full"
      :class="{
        'cursor-crosshair': state.toolType === 'wall' || state.toolType === 'door' || state.toolType === 'window' || state.toolType === 'furniture',
        'cursor-grab': state.toolType === 'select' && !state.selectedId,
      }"
    ></div>

    <!-- 2D 畫牆/門窗放置 長度與提示浮動標籤 -->
    <div 
      :style="tooltipStyle" 
      class="absolute z-50 pointer-events-none glass-panel px-3 py-1.5 rounded-xl border border-rose-300/40 text-xs font-semibold text-slate-700 flex flex-col gap-1 transition-all shadow-lg shadow-rose-100/30"
    >
      <template v-if="state.toolType === 'wall' && isDrawingWall">
        <span class="text-rose-500 font-bold">● 溫柔繪製牆壁中</span>
        <span>長度: <strong class="text-rose-600 text-sm">{{ wallLength }}</strong> cm</span>
        <span class="text-[10px] text-slate-400">點擊左鍵確定 / 右鍵取消</span>
        <span class="text-[10px] text-rose-400/90">接近水平/垂直可自動對齊</span>
      </template>

      <template v-else-if="state.toolType === 'door'">
        <span class="text-rose-400 font-bold">● 放置門戶</span>
        <span class="text-[10px] text-slate-500">移至牆壁上以自動吸附</span>
      </template>

      <template v-else-if="state.toolType === 'window'">
        <span class="text-rose-400 font-bold">● 放置窗戶</span>
        <span class="text-[10px] text-slate-500">移至牆壁上以自動吸附</span>
      </template>
    </div>

    <!-- 2D 下的繪製操作提示按鈕 -->
    <div 
      v-if="state.toolType !== 'select' && state.activeMode === '2D'"
      class="absolute bottom-6 left-1/2 -translate-x-1/2 glass-panel border border-rose-300/40 px-4 py-2 rounded-full text-xs text-rose-600 shadow-xl flex items-center gap-3 animate-pulse"
    >
      <span class="w-2 h-2 rounded-full bg-rose-400"></span>
      <span>
        正在使用 <strong>{{ state.toolType === 'wall' ? '牆體繪製' : state.toolType === 'door' ? '放置門' : state.toolType === 'window' ? '放置窗' : '放置家具' }}</strong> 工具。按滑鼠 <strong>右鍵</strong> 可退出。
      </span>
    </div>
  </div>
</template>
