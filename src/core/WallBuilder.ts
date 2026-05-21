import * as THREE from 'three';
import { WallData, OpeningData, FloorData, Vector2D } from '../types/editor';
import { state } from '../store/editorState';
import { TextureManager } from './TextureManager';

export class WallBuilder {
  private static wallGroup: THREE.Group = new THREE.Group();
  private static floorGroup: THREE.Group = new THREE.Group();
  private static decorGroup: THREE.Group = new THREE.Group();

  // 初始化並將 group 加入場景
  public static init(scene: THREE.Scene) {
    this.wallGroup = new THREE.Group();
    this.floorGroup = new THREE.Group();
    this.decorGroup = new THREE.Group();
    scene.add(this.wallGroup);
    scene.add(this.floorGroup);
    scene.add(this.decorGroup);
  }

  // 重建所有牆體與地板
  public static rebuildAll(scene: THREE.Scene) {
    // 確保已加入場景
    if (!scene.children.includes(this.wallGroup)) scene.add(this.wallGroup);
    if (!scene.children.includes(this.floorGroup)) scene.add(this.floorGroup);
    if (!scene.children.includes(this.decorGroup)) scene.add(this.decorGroup);

    // 清空舊物件
    this.clearGroup(this.wallGroup);
    this.clearGroup(this.floorGroup);
    this.clearGroup(this.decorGroup);

    // 1. 建立地板
    this.buildFloors();

    // 2. 建立牆壁與門窗裝飾
    this.buildWalls();
  }

  private static clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    }
  }

  // -------------------------------------------------------------
  // 地板 (Floor) 渲染
  // -------------------------------------------------------------
  private static buildFloors() {
    state.floors.forEach(floor => {
      if (floor.points.length < 3) return;

      const shape = new THREE.Shape();
      // 在 Shape 中頂點坐標需要除以 100 轉換成米
      shape.moveTo(floor.points[0].x / 100, floor.points[0].y / 100);
      for (let i = 1; i < floor.points.length; i++) {
        shape.lineTo(floor.points[i].x / 100, floor.points[i].y / 100);
      }
      shape.closePath();

      // 向下擠壓一點厚度，形成 3D 地板
      const extrudeSettings = {
        steps: 1,
        depth: 2 / 100, // 2cm 厚度
        bevelEnabled: true,
        bevelThickness: 0.5 / 100, // 0.5cm 倒角
        bevelSize: 0.5 / 100,
        bevelOffset: 0,
        bevelSegments: 3,
      };

      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      // 因為 Shape 在 X-Y 平面，我們需要旋轉到 X-Z 平面，且 2D Y 軸對應 3D Z 軸
      geometry.rotateX(Math.PI / 2);

      const material = TextureManager.getMaterial(floor.materialId, floor.color);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = 0.02; // 稍微高於 0，防止 Z-fighting 且厚度向下
      mesh.castShadow = false;
      mesh.receiveShadow = true;

      // 綁定資料，以便點擊選取
      mesh.userData = { id: floor.id, type: 'floor' };

      this.floorGroup.add(mesh);
    });
  }

  // -------------------------------------------------------------
  // 牆體 (Wall) 與門窗挖洞拼接渲染
  // -------------------------------------------------------------
  private static buildWalls() {
    state.walls.forEach(wall => {
      const pStart = wall.start;
      const pEnd = wall.end;

      // 計算牆的方向、長度和角度
      const dx = pEnd.x - pStart.x;
      const dy = pEnd.y - pStart.y;
      const wallLen = Math.hypot(dx, dy);
      if (wallLen < 1) return; // 長度太小不渲染

      const angle = Math.atan2(dy, dx);

      // 取得這面牆上的所有門窗開口
      const wallOpenings = state.openings.filter(o => o.wallId === wall.id);
      
      // 計算開口的起終點（離 start 的距離，單位: cm）
      const segmentBounds: { start: number; end: number; opening: OpeningData }[] = [];
      wallOpenings.forEach(op => {
        const centerDist = op.positionRatio * wallLen;
        const halfW = op.width / 2;
        segmentBounds.push({
          start: Math.max(0, centerDist - halfW),
          end: Math.min(wallLen, centerDist + halfW),
          opening: op,
        });
      });

      // 依據水平起點排序
      segmentBounds.sort((a, b) => a.start - b.start);

      // 進行拼接段劃分：
      // 我們將牆面從 0 到 wallLen 劃分成數個水平區段。
      // 對於沒有開口的區段，生成一個高度為 height、厚度為 thickness 的 Box 牆體。
      // 對於開口區段，依據門/窗屬性，拼裝出窗下牆、窗上牆或門上牆。
      
      const wallSegments: { xStart: number; xEnd: number; type: 'solid' | 'opening'; opening?: OpeningData }[] = [];
      let currentX = 0;

      segmentBounds.forEach(seg => {
        if (seg.start > currentX + 0.1) {
          // 有實心牆段
          wallSegments.push({ xStart: currentX, xEnd: seg.start, type: 'solid' });
        }
        // 開口段
        wallSegments.push({ xStart: seg.start, xEnd: seg.end, type: 'opening', opening: seg.opening });
        currentX = seg.end;
      });

      if (wallLen > currentX + 0.1) {
        // 最後一段實心牆
        wallSegments.push({ xStart: currentX, xEnd: wallLen, type: 'solid' });
      }

      // 用來群組這面牆的所有段，方便做旋轉和定位
      const singleWallGroup = new THREE.Group();
      // 設定這面牆的起點為 group 位置
      singleWallGroup.position.set(pStart.x / 100, 0, pStart.y / 100);
      singleWallGroup.rotation.y = -angle; // 2D 畫布 y 軸朝下，Three.js Y旋轉需要取負

      const wallMaterial = TextureManager.getMaterial(wall.materialId, wall.color);
      const wallThickM = wall.thickness / 100;
      const wallHeightM = wall.height / 100;

      wallSegments.forEach(seg => {
        const segLenM = (seg.xEnd - seg.xStart) / 100;
        const xPosM = (seg.xStart + seg.xEnd) / 2 / 100; // Segment 中心點

        if (seg.type === 'solid') {
          // 實心牆 Box
          const geo = new THREE.BoxGeometry(segLenM, wallHeightM, wallThickM);
          const mesh = new THREE.Mesh(geo, wallMaterial);
          mesh.position.set(xPosM, wallHeightM / 2, 0);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          
          // 點擊事件綁定：整面牆同個 ID
          mesh.userData = { id: wall.id, type: 'wall' };
          singleWallGroup.add(mesh);
        } else if (seg.type === 'opening' && seg.opening) {
          const op = seg.opening;
          const opHeightM = op.height / 100;
          const opOffsetM = op.yOffset / 100;

          // 1. 窗戶下方牆 (窗台)
          if (op.type === 'window' && opOffsetM > 0.01) {
            const botGeo = new THREE.BoxGeometry(segLenM, opOffsetM, wallThickM);
            const botMesh = new THREE.Mesh(botGeo, wallMaterial);
            botMesh.position.set(xPosM, opOffsetM / 2, 0);
            botMesh.castShadow = true;
            botMesh.receiveShadow = true;
            botMesh.userData = { id: wall.id, type: 'wall' };
            singleWallGroup.add(botMesh);
          }

          // 2. 窗戶/門上方牆 (過樑)
          const topStartM = opOffsetM + opHeightM;
          const topHeightM = wallHeightM - topStartM;
          if (topHeightM > 0.01) {
            const topGeo = new THREE.BoxGeometry(segLenM, topHeightM, wallThickM);
            const topMesh = new THREE.Mesh(topGeo, wallMaterial);
            topMesh.position.set(xPosM, topStartM + topHeightM / 2, 0);
            topMesh.castShadow = true;
            topMesh.receiveShadow = true;
            topMesh.userData = { id: wall.id, type: 'wall' };
            singleWallGroup.add(topMesh);
          }

          // 3. 在開口處建立 3D 裝飾物件 (門框/窗框/玻璃/把手)
          this.buildOpeningDecor(singleWallGroup, xPosM, opOffsetM, opHeightM, segLenM, wallThickM, op);
        }
      });

      this.wallGroup.add(singleWallGroup);
    });
  }

  // -------------------------------------------------------------
  // 建立門和窗戶的 3D 框與模型細節
  // -------------------------------------------------------------
  private static buildOpeningDecor(
    parent: THREE.Group, 
    xPosM: number, 
    yOffsetM: number, 
    heightM: number, 
    widthM: number, 
    thickM: number, 
    opening: OpeningData
  ) {
    const frameThick = thickM + 0.02; // 比牆厚一點點，做出框凸出感
    const frameWidth = 0.04;          // 框線寬度 4cm
    const frameMaterial = TextureManager.getMaterial('wood-furniture', '#1e293b'); // 深灰木色框

    const group = new THREE.Group();
    group.position.set(xPosM, yOffsetM, 0);

    if (opening.type === 'window') {
      // --- 繪製窗框 ---
      // 外框上、下、左、右
      const buildFrameSegment = (w: number, h: number, d: number, px: number, py: number, pz: number) => {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, frameMaterial);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { id: opening.id, type: 'opening' };
        group.add(mesh);
      };

      // 頂邊與底邊
      buildFrameSegment(widthM, frameWidth, frameThick, 0, heightM - frameWidth/2, 0);
      buildFrameSegment(widthM, frameWidth, frameThick, 0, frameWidth/2, 0);
      // 左邊與右邊
      buildFrameSegment(frameWidth, heightM - frameWidth * 2, frameThick, -widthM/2 + frameWidth/2, heightM / 2, 0);
      buildFrameSegment(frameWidth, heightM - frameWidth * 2, frameThick, widthM/2 - frameWidth/2, heightM / 2, 0);

      // 中間橫檔 (十字窗格)
      buildFrameSegment(widthM - frameWidth*2, frameWidth, frameThick - 0.01, 0, heightM / 2, 0);
      buildFrameSegment(frameWidth, heightM - frameWidth*2, frameThick - 0.01, 0, heightM / 2, 0);

      // 玻璃 (透明材質)
      const glassGeo = new THREE.BoxGeometry(widthM - frameWidth * 2, heightM - frameWidth * 2, 0.01);
      const glassMat = TextureManager.getMaterial('glass');
      const glassMesh = new THREE.Mesh(glassGeo, glassMat);
      glassMesh.position.set(0, heightM / 2, 0);
      glassMesh.userData = { id: opening.id, type: 'opening' };
      group.add(glassMesh);

    } else if (opening.type === 'door') {
      // --- 繪製門框與門板 ---
      // 左、右、頂框
      const buildFrameSegment = (w: number, h: number, d: number, px: number, py: number, pz: number) => {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, frameMaterial);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { id: opening.id, type: 'opening' };
        group.add(mesh);
      };

      // 頂框
      buildFrameSegment(widthM, frameWidth, frameThick, 0, heightM - frameWidth/2, 0);
      // 左右框
      buildFrameSegment(frameWidth, heightM - frameWidth, frameThick, -widthM/2 + frameWidth/2, (heightM - frameWidth)/2, 0);
      buildFrameSegment(frameWidth, heightM - frameWidth, frameThick, widthM/2 - frameWidth/2, (heightM - frameWidth)/2, 0);

      // 門板 (微微開啟 30 度角，效果極致炫酷，非常有空間感！)
      const doorPanelWidth = widthM - frameWidth * 2;
      const doorPanelHeight = heightM - frameWidth;
      const doorPanelThick = 0.03; // 3cm 門厚

      const doorPanelGroup = new THREE.Group();
      // 旋轉點設在門的邊緣 (鉸鏈處)，通常在左邊
      doorPanelGroup.position.set(-widthM/2 + frameWidth, 0, 0);
      doorPanelGroup.rotation.y = Math.PI / 6; // 開啟 30 度

      const doorMat = TextureManager.getMaterial('wood-furniture', '#854d0e'); // 橡木色門
      const doorPanelGeo = new THREE.BoxGeometry(doorPanelWidth, doorPanelHeight, doorPanelThick);
      // 移動幾何體本身，讓 group 旋轉中心落在左側邊緣
      doorPanelGeo.translate(doorPanelWidth / 2, doorPanelHeight / 2, 0);
      const doorPanelMesh = new THREE.Mesh(doorPanelGeo, doorMat);
      doorPanelMesh.castShadow = true;
      doorPanelMesh.receiveShadow = true;
      doorPanelMesh.userData = { id: opening.id, type: 'opening' };
      doorPanelGroup.add(doorPanelMesh);

      // 金屬門把 (拼裝一個極小圓柱體與長方體)
      const handleGroup = new THREE.Group();
      handleGroup.position.set(doorPanelWidth - 0.08, doorPanelHeight / 2, 0);

      const metalMat = TextureManager.getMaterial('metal', '#cbd5e1'); // 亮面金屬把手
      
      const pinGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.04);
      pinGeo.rotateX(Math.PI / 2);
      const pin = new THREE.Mesh(pinGeo, metalMat);
      pin.position.set(0, 0, 0.02);
      handleGroup.add(pin);

      const leverGeo = new THREE.BoxGeometry(0.015, 0.01, 0.08);
      const lever = new THREE.Mesh(leverGeo, metalMat);
      lever.position.set(0.03, 0, 0.04);
      handleGroup.add(lever);
      
      // 背面把手
      const pinBack = pin.clone();
      pinBack.position.z = -0.02;
      handleGroup.add(pinBack);

      const leverBack = lever.clone();
      leverBack.position.z = -0.04;
      handleGroup.add(leverBack);

      doorPanelGroup.add(handleGroup);
      group.add(doorPanelGroup);
    }

    parent.add(group);
  }
}
