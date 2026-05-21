import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { FurnitureData, Vector3D } from '../types/editor';
import { state, updateFurniture, selectObject, saveHistory } from '../store/editorState';
import { TextureManager } from './TextureManager';

export class FurnitureManager {
  private static furnitureGroup: THREE.Group = new THREE.Group();
  public static transformControls: TransformControls | null = null;
  private static sceneRef: THREE.Scene | null = null;
  
  // 快取 3D Mesh 與 ID 的對照，方便選取時查找
  private static meshMap: Map<string, THREE.Object3D> = new Map();

  public static init(scene: THREE.Scene) {
    this.sceneRef = scene;
    this.furnitureGroup = new THREE.Group();
    scene.add(this.furnitureGroup);
  }

  // -------------------------------------------------------------
  // TransformControls 3D 移動/旋轉三軸輔助器設定
  public static setupTransformControls(scene: THREE.Scene, camera: THREE.Camera, domElement: HTMLElement) {
    // 停用內建的 TransformControls，改用自製的 3D 滑鼠拖曳平移
    this.transformControls = null;
  }

  // 附加 TransformControls 到特定家具
  public static attachTo(id: string | null) {
    // 停用內建控制軸，此處為空操作
  }

  // 設定輔助器的 mode
  public static setControlMode(mode: 'translate' | 'rotate') {
    // 停用內建控制軸，此處為空操作
  }

  // -------------------------------------------------------------
  // 家具 3D 模型拼裝渲染
  // -------------------------------------------------------------
  public static rebuildAll() {
    this.clearAll();
    this.meshMap.clear();

    state.furnitures.forEach(furn => {
      const group = new THREE.Group();
      group.position.set(furn.position.x / 100, furn.position.y / 100, furn.position.z / 100);
      group.rotation.y = furn.rotation;
      group.scale.set(furn.scale.x, furn.scale.y, furn.scale.z);
      
      // 將主要資訊綁在 group 上
      group.userData = { id: furn.id, type: 'furniture' };

      // 依種類生成拼裝 Mesh
      this.buildModelByType(group, furn);

      // 開啟陰影與遞迴設定 userData
      group.traverse(child => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          // 子 mesh 也要綁定同個 ID，以便滑鼠 Raycaster 射中子物件時能向上追蹤到該家具
          child.userData = { id: furn.id, type: 'furniture' };
        }
      });

      this.furnitureGroup.add(group);
      this.meshMap.set(furn.id, group);
    });

    // 如果目前有選中的家具，重新 attach
    if (state.selectedId && state.selectedType === 'furniture') {
      this.attachTo(state.selectedId);
    } else {
      this.attachTo(null);
    }
  }

  private static clearAll() {
    if (this.transformControls) {
      this.transformControls.detach();
    }
    while (this.furnitureGroup.children.length > 0) {
      const obj = this.furnitureGroup.children[0];
      this.furnitureGroup.remove(obj);
      // 遞迴釋放資源
      obj.traverse(child => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) child.geometry.dispose();
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else if (child.material) child.material.dispose();
        }
      });
    }
  }

  // -------------------------------------------------------------
  // 家具拼裝模型詳細實作
  // -------------------------------------------------------------
  private static buildModelByType(parent: THREE.Group, furn: FurnitureData) {
    const type = furn.type;
    const color = furn.color;

    switch (type) {
      case 'sofa':
        this.buildSofa(parent, color);
        break;
      case 'table':
        this.buildTable(parent, color);
        break;
      case 'chair':
        this.buildChair(parent, color);
        break;
      case 'bed':
        this.buildBed(parent, color);
        break;
      case 'plant':
        this.buildPlant(parent, color);
        break;
      case 'light':
        this.buildLight(parent, color);
        break;
      case 'cabinet':
        this.buildCabinet(parent, color);
        break;
      case 'kitchen-counter':
        this.buildKitchenCounter(parent, color);
        break;
      case 'bathtub':
        this.buildBathtub(parent, color);
        break;
      case 'toilet':
        this.buildToilet(parent, color);
        break;
      case 'bathroom-vanity':
        this.buildBathroomVanity(parent, color);
        break;
      case 'wardrobe':
        this.buildWardrobe(parent, color);
        break;
      case 'shower-set':
        this.buildShowerSet(parent, color);
        break;
      case 'refrigerator':
        this.buildRefrigerator(parent, color);
        break;
      case 'coffee-table':
        this.buildCoffeeTable(parent, color);
        break;
      case 'tv-bench':
        this.buildTvBench(parent, color);
        break;
      case 'vanity-table':
        this.buildVanityTable(parent, color);
        break;
      default:
        this.buildPlaceholder(parent, color);
        break;
    }
  }

  // 1. 簡約北歐沙發 (Sofa)
  private static buildSofa(group: THREE.Group, colorHex: string) {
    const mat = TextureManager.getMaterial('fabric', colorHex);
    const legMat = TextureManager.getMaterial('wood-furniture', '#78350f'); // 褐木色椅腳

    // 沙發底座 (長度 1.8m, 寬 0.8m, 高 0.15m)
    const baseGeo = new THREE.BoxGeometry(1.8, 0.15, 0.8);
    const base = new THREE.Mesh(baseGeo, mat);
    base.position.y = 0.225; // 0.15椅腳 + 0.15/2底座
    group.add(base);

    // 座墊 (3個，每個寬 0.54m, 長 0.72m, 高 0.15m)
    const cushionGeo = new THREE.BoxGeometry(0.54, 0.15, 0.72);
    for (let i = -1; i <= 1; i++) {
      const cushion = new THREE.Mesh(cushionGeo, mat);
      cushion.position.set(i * 0.56, 0.35, 0.02);
      group.add(cushion);
    }

    // 靠背 (長度 1.8m, 厚 0.12m, 高 0.5m)
    const backGeo = new THREE.BoxGeometry(1.8, 0.5, 0.12);
    const back = new THREE.Mesh(backGeo, mat);
    back.position.set(0, 0.6, -0.34);
    group.add(back);

    // 左右扶手 (厚 0.12m, 寬 0.8m, 高 0.42m)
    const armGeo = new THREE.BoxGeometry(0.12, 0.42, 0.8);
    const leftArm = new THREE.Mesh(armGeo, mat);
    leftArm.position.set(-0.9, 0.36, 0);
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, mat);
    rightArm.position.set(0.9, 0.36, 0);
    group.add(rightArm);

    // 四支木椅腳 (圓柱體，直徑 0.04m, 高 0.15m)
    const legGeo = new THREE.CylinderGeometry(0.02, 0.015, 0.15, 8);
    const lx = 0.82;
    const lz = 0.32;
    const legY = 0.075;

    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];
    
    legs.forEach(coords => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      group.add(leg);
    });
  }

  // 2. 北歐風木質餐桌/工作桌 (Table)
  private static buildTable(group: THREE.Group, colorHex: string) {
    const tableMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const legMat = TextureManager.getMaterial('metal', '#334155'); // 鐵灰金屬椅腳

    // 桌面 (1.4m x 0.8m x 0.04m)
    const topGeo = new THREE.BoxGeometry(1.4, 0.04, 0.8);
    const top = new THREE.Mesh(topGeo, tableMat);
    top.position.y = 0.73; // 桌面高度 75cm
    group.add(top);

    // 四支桌腳 (斜向圓柱體，高 0.71m)
    const legGeo = new THREE.CylinderGeometry(0.02, 0.015, 0.71, 8);
    const lx = 0.62;
    const lz = 0.32;
    const legY = 0.355;

    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];

    legs.forEach((coords, idx) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      // 微微向外傾斜，顯得更有北歐風設計感
      const angleX = coords[2] > 0 ? 0.08 : -0.08;
      const angleZ = coords[0] > 0 ? 0.08 : -0.08;
      leg.rotation.x = angleX;
      leg.rotation.z = angleZ;
      group.add(leg);
    });
  }

  // 3. 極簡木椅 (Chair)
  private static buildChair(group: THREE.Group, colorHex: string) {
    const mat = TextureManager.getMaterial('wood-furniture', colorHex);
    const frameMat = TextureManager.getMaterial('metal', '#1e293b'); // 黑金屬椅腳

    // 坐墊 (0.42m x 0.42m x 0.03m)
    const seatGeo = new THREE.BoxGeometry(0.42, 0.03, 0.42);
    const seat = new THREE.Mesh(seatGeo, mat);
    seat.position.y = 0.435; // 45cm 高
    group.add(seat);

    // 靠背 (0.42m x 0.25m x 0.02m)
    const backGeo = new THREE.BoxGeometry(0.42, 0.25, 0.02);
    const back = new THREE.Mesh(backGeo, mat);
    back.position.set(0, 0.71, -0.19);
    back.rotation.x = -0.05; // 微微後仰
    group.add(back);

    // 靠背支撐桿 (兩條，0.02m x 0.25m x 0.02m)
    const poleGeo = new THREE.BoxGeometry(0.02, 0.25, 0.02);
    for (let i = -1; i <= 1; i += 2) {
      const pole = new THREE.Mesh(poleGeo, frameMat);
      pole.position.set(i * 0.16, 0.56, -0.18);
      group.add(pole);
    }

    // 四支斜向椅腳
    const legGeo = new THREE.CylinderGeometry(0.015, 0.01, 0.42, 8);
    const lx = 0.17;
    const lz = 0.17;
    const legY = 0.21;

    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];

    legs.forEach(coords => {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      leg.rotation.x = coords[2] > 0 ? 0.08 : -0.08;
      leg.rotation.z = coords[0] > 0 ? 0.08 : -0.08;
      group.add(leg);
    });
  }

  // 4. 溫馨雙人床 (Bed)
  private static buildBed(group: THREE.Group, colorHex: string) {
    const matFrame = TextureManager.getMaterial('wood-furniture', '#78350f'); // 深木色床架
    const matSheet = TextureManager.getMaterial('default', '#f8fafc');        // 白色床單
    const matCover = TextureManager.getMaterial('fabric', colorHex);          // 莫蘭迪色被子
    const matPillow = TextureManager.getMaterial('default', '#f1f5f9');       // 淺灰白枕頭

    // 床架 (2.05m x 1.85m x 0.1m)
    const frameGeo = new THREE.BoxGeometry(2.05, 0.1, 1.85);
    const frame = new THREE.Mesh(frameGeo, matFrame);
    frame.position.y = 0.13; // 8cm 貼地空隙 + 10cm/2
    group.add(frame);

    // 床頭板 (0.08m x 1.0m x 1.85m)
    const headboardGeo = new THREE.BoxGeometry(0.08, 0.9, 1.85);
    const headboard = new THREE.Mesh(headboardGeo, matFrame);
    headboard.position.set(-1.0, 0.45, 0); // 擺在 X- 側 (床頭)
    group.add(headboard);

    // 床墊 (1.98m x 1.76m x 0.25m)
    const mattressGeo = new THREE.BoxGeometry(1.98, 0.25, 1.76);
    const mattress = new THREE.Mesh(mattressGeo, matSheet);
    mattress.position.set(0.02, 0.275, 0);
    group.add(mattress);

    // 棉被 (1.3m x 0.26m x 1.78m)
    const coverGeo = new THREE.BoxGeometry(1.3, 0.26, 1.78);
    const cover = new THREE.Mesh(coverGeo, matCover);
    cover.position.set(0.35, 0.285, 0);
    group.add(cover);

    // 枕頭 (兩個，0.35m x 0.08m x 0.6m)
    const pillowGeo = new THREE.BoxGeometry(0.35, 0.08, 0.6);
    for (let i = -1; i <= 1; i += 2) {
      const pillow = new THREE.Mesh(pillowGeo, matPillow);
      pillow.position.set(-0.7, 0.34, i * 0.4);
      group.add(pillow);
    }
    
    // 床底腳
    const legGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const legCoords = [
      [-0.98, 0.04, -0.88],
      [0.98, 0.04, -0.88],
      [-0.98, 0.04, 0.88],
      [0.98, 0.04, 0.88]
    ];
    legCoords.forEach(c => {
      const leg = new THREE.Mesh(legGeo, matFrame);
      leg.position.set(c[0], c[1], c[2]);
      group.add(leg);
    });
  }

  // 5. 北歐極簡植栽盆栽 (Plant)
  private static buildPlant(group: THREE.Group, colorHex: string) {
    const potMat = TextureManager.getMaterial('default', '#e2e8f0'); // 白色陶瓷盆
    const earthMat = TextureManager.getMaterial('default', '#451a03'); // 深褐色泥土
    const leafMat = TextureManager.getMaterial('leaves', colorHex);   // 綠色葉片

    // 盆 (上徑 0.22m, 下徑 0.16m, 高 0.35m)
    const potGeo = new THREE.CylinderGeometry(0.11, 0.08, 0.35, 12);
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = 0.175;
    group.add(pot);

    // 泥土
    const earthGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10);
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earth.position.set(0, 0.34, 0);
    group.add(earth);

    // 葉片 (拼裝多個高低交錯且旋轉的葉片幾何體，做出飽滿、精緻的效果)
    const stemGeo = new THREE.CylinderGeometry(0.005, 0.008, 0.4, 6);
    const leafGeo = new THREE.SphereGeometry(0.08, 8, 8);
    leafGeo.scale(1.5, 0.2, 0.6); // 壓扁拉長

    const numBranches = 7;
    for (let i = 0; i < numBranches; i++) {
      const branchGroup = new THREE.Group();
      branchGroup.position.set(0, 0.34, 0);

      // 分佈角度與傾斜度
      const yaw = (i * Math.PI * 2) / numBranches + (Math.random() - 0.5) * 0.3;
      const pitch = 0.2 + Math.random() * 0.4;
      const roll = (Math.random() - 0.5) * 0.2;

      branchGroup.rotation.y = yaw;
      branchGroup.rotation.x = pitch;
      branchGroup.rotation.z = roll;

      // 枝幹
      const stem = new THREE.Mesh(stemGeo, leafMat);
      stem.position.y = 0.2;
      branchGroup.add(stem);

      // 頂端大片葉片
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.y = 0.38;
      leaf.rotation.z = 0.3;
      branchGroup.add(leaf);
      
      // 側邊小片葉片
      const leafSmall = leaf.clone();
      leafSmall.scale.multiplyScalar(0.7);
      leafSmall.position.set(0.04, 0.25, 0);
      leafSmall.rotation.z = 0.7;
      branchGroup.add(leafSmall);

      group.add(branchGroup);
    }
  }

  // 6. 現代感落地燈 (Light)
  private static buildLight(group: THREE.Group, colorHex: string) {
    const baseMat = TextureManager.getMaterial('metal', '#334155'); // 金屬黑
    const poleMat = TextureManager.getMaterial('metal', '#cbd5e1'); // 鉻銀色燈桿
    const shadeMat = TextureManager.getMaterial('default', colorHex); // 發光/彩色燈罩
    
    // 底盤
    const baseGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16);
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.01;
    group.add(base);

    // 彎折燈桿 (垂直一根 + 水平一根)
    const vertPoleGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.4, 8);
    const vertPole = new THREE.Mesh(vertPoleGeo, poleMat);
    vertPole.position.set(0, 0.7, 0);
    group.add(vertPole);

    // 彎折水平部 (0.01m 直徑, 0.4m 長)
    const horizPoleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8);
    horizPoleGeo.rotateZ(Math.PI / 2);
    const horizPole = new THREE.Mesh(horizPoleGeo, poleMat);
    horizPole.position.set(0.2, 1.4, 0);
    group.add(horizPole);

    // 燈罩 (倒扣圓台)
    const shadeGeo = new THREE.CylinderGeometry(0.08, 0.15, 0.16, 12);
    const shade = new THREE.Mesh(shadeGeo, shadeMat);
    shade.position.set(0.4, 1.32, 0);
    group.add(shade);

    // 燈泡發光體 (黃色/白色 MeshBasicMaterial)
    const bulbGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef08a' }); // 溫暖發光黃色
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(0.4, 1.25, 0);
    group.add(bulb);
  }

  // 佔位立方體
  private static buildPlaceholder(group: THREE.Group, colorHex: string) {
    const mat = TextureManager.getMaterial('default', colorHex);
    const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.25;
    group.add(mesh);
  }

  // 7. 奶油收納櫃 (Cabinet)
  private static buildCabinet(group: THREE.Group, colorHex: string) {
    const cabinetMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const legMat = TextureManager.getMaterial('wood-furniture', '#78350f'); // 褐木色櫃腳
    const handleMat = TextureManager.getMaterial('metal', '#cbd5e1'); // 亮面金屬拉手

    // 櫃體主體 (寬 1.2m, 高 0.8m, 深 0.4m)
    // 櫃腳高 0.08m，所以主體 center Y = 0.08 + 0.72 / 2 = 0.44
    const bodyGeo = new THREE.BoxGeometry(1.2, 0.72, 0.4);
    const body = new THREE.Mesh(bodyGeo, cabinetMat);
    body.position.y = 0.44;
    group.add(body);

    // 兩扇櫃門 (寬 0.57m, 高 0.66m, 厚 0.02m)
    const doorGeo = new THREE.BoxGeometry(0.57, 0.66, 0.02);
    const leftDoor = new THREE.Mesh(doorGeo, cabinetMat);
    leftDoor.position.set(-0.29, 0.44, 0.21); // 稍微突出一點
    group.add(leftDoor);

    const rightDoor = new THREE.Mesh(doorGeo, cabinetMat);
    rightDoor.position.set(0.29, 0.44, 0.21);
    group.add(rightDoor);

    // 拉手兩個
    const handleGeo = new THREE.BoxGeometry(0.02, 0.08, 0.02);
    const leftHandle = new THREE.Mesh(handleGeo, handleMat);
    leftHandle.position.set(-0.05, 0.44, 0.225);
    group.add(leftHandle);

    const rightHandle = new THREE.Mesh(handleGeo, handleMat);
    rightHandle.position.set(0.05, 0.44, 0.225);
    group.add(rightHandle);

    // 四支木質櫃腳
    const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8);
    const lx = 0.55;
    const lz = 0.15;
    const legY = 0.04;

    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];
    legs.forEach(coords => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      group.add(leg);
    });
  }

  // 8. 北歐流理台 (Kitchen Counter)
  private static buildKitchenCounter(group: THREE.Group, colorHex: string) {
    const counterMat = TextureManager.getMaterial('default', colorHex); // 奶油色下櫃
    const topMat = TextureManager.getMaterial('marble', '#ffffff'); // 白色大理石檯面
    const metalMat = TextureManager.getMaterial('metal', '#cbd5e1'); // 亮面不銹鋼

    // 下櫃主體 (寬 1.5m, 高 0.82m, 深 0.6m)
    // 檯面厚度 0.03m，總高 0.85m
    const bodyGeo = new THREE.BoxGeometry(1.5, 0.82, 0.6);
    const body = new THREE.Mesh(bodyGeo, counterMat);
    body.position.y = 0.41;
    group.add(body);

    // 檯面 (寬 1.52m, 高 0.03m, 深 0.62m)
    const topGeo = new THREE.BoxGeometry(1.52, 0.03, 0.62);
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.835;
    group.add(top);

    // 嵌入式水槽 (寬 0.5m, 高 0.002m, 深 0.4m)
    const sinkGeo = new THREE.BoxGeometry(0.5, 0.002, 0.4);
    const sink = new THREE.Mesh(sinkGeo, metalMat);
    sink.position.set(-0.3, 0.851, 0); // 擺在左側
    group.add(sink);

    // 水龍頭 (由幾段圓柱拼接)
    const tapBaseGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.15, 8);
    const tapBase = new THREE.Mesh(tapBaseGeo, metalMat);
    tapBase.position.set(-0.3, 0.925, -0.18); // 水槽後方
    group.add(tapBase);

    const tapSpoutGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8);
    tapSpoutGeo.rotateX(Math.PI / 2);
    const tapSpout = new THREE.Mesh(tapSpoutGeo, metalMat);
    tapSpout.position.set(-0.3, 1.0, -0.12);
    group.add(tapSpout);
  }

  // 9. 治癒風浴缸 (Bathtub)
  private static buildBathtub(group: THREE.Group, colorHex: string) {
    const tubMat = TextureManager.getMaterial('default', '#fdfbf7'); // 溫暖白浴缸
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#93c5fd', // 水面淺藍
      transparent: true,
      opacity: 0.6,
      roughness: 0.1,
      metalness: 0.1
    });
    const metalMat = TextureManager.getMaterial('metal', '#cbd5e1'); // 亮面金屬

    // 拼裝中空浴缸：底部 + 四周壁 (長 1.6m, 寬 0.7m, 高 0.55m)
    // 1. 底部
    const botGeo = new THREE.BoxGeometry(1.5, 0.05, 0.6);
    const bot = new THREE.Mesh(botGeo, tubMat);
    bot.position.y = 0.025;
    group.add(bot);

    // 2. 前壁與後壁
    const wallLongGeo = new THREE.BoxGeometry(1.6, 0.55, 0.05);
    const frontWall = new THREE.Mesh(wallLongGeo, tubMat);
    frontWall.position.set(0, 0.275, 0.325);
    group.add(frontWall);

    const backWall = new THREE.Mesh(wallLongGeo, tubMat);
    backWall.position.set(0, 0.275, -0.325);
    group.add(backWall);

    // 3. 左壁與右壁
    const wallShortGeo = new THREE.BoxGeometry(0.05, 0.55, 0.6);
    const leftWall = new THREE.Mesh(wallShortGeo, tubMat);
    leftWall.position.set(-0.775, 0.275, 0);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(wallShortGeo, tubMat);
    rightWall.position.set(0.775, 0.275, 0);
    group.add(rightWall);

    // 4. 水面 (1.5m x 0.01m x 0.6m)
    const waterGeo = new THREE.BoxGeometry(1.5, 0.01, 0.6);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0, 0.4, 0); // 內部裝水
    group.add(water);

    // 5. 獨立出水龍頭
    const tapGeo = new THREE.BoxGeometry(0.04, 0.12, 0.08);
    const tap = new THREE.Mesh(tapGeo, metalMat);
    tap.position.set(0.7, 0.6, 0);
    group.add(tap);
  }

  // 10. 馬桶 (Toilet)
  private static buildToilet(group: THREE.Group, colorHex: string) {
    const matCeramic = TextureManager.getMaterial('default', '#fdfbf7');
    const matSeat = TextureManager.getMaterial('default', colorHex);
    const matButton = TextureManager.getMaterial('metal', '#cbd5e1');

    const baseGeo = new THREE.BoxGeometry(0.38, 0.38, 0.52);
    const base = new THREE.Mesh(baseGeo, matCeramic);
    base.position.set(0, 0.19, 0.04);
    group.add(base);

    const lidGeo = new THREE.BoxGeometry(0.36, 0.03, 0.48);
    const lid = new THREE.Mesh(lidGeo, matSeat);
    lid.position.set(0, 0.395, 0.06);
    group.add(lid);

    const tankGeo = new THREE.BoxGeometry(0.4, 0.42, 0.2);
    const tank = new THREE.Mesh(tankGeo, matCeramic);
    tank.position.set(0, 0.6, -0.15);
    group.add(tank);

    const buttonGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.015, 8);
    const button = new THREE.Mesh(buttonGeo, matButton);
    button.position.set(0.1, 0.815, -0.15);
    group.add(button);
  }

  // 11. 浴室洗手台 (Bathroom Vanity)
  private static buildBathroomVanity(group: THREE.Group, colorHex: string) {
    const cabinetMat = TextureManager.getMaterial('plaster', colorHex);
    const topMat = TextureManager.getMaterial('marble', '#fafaf6');
    const metalMat = TextureManager.getMaterial('metal', '#cbd5e1');
    const mirrorMat = TextureManager.getMaterial('glass', '#e2e8f0');
    const mirrorBackMat = TextureManager.getMaterial('wood-furniture', '#78350f');

    const bodyGeo = new THREE.BoxGeometry(0.8, 0.77, 0.48);
    const body = new THREE.Mesh(bodyGeo, cabinetMat);
    body.position.y = 0.385;
    group.add(body);

    const topGeo = new THREE.BoxGeometry(0.82, 0.03, 0.5);
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.785;
    group.add(top);

    const sinkGeo = new THREE.BoxGeometry(0.48, 0.002, 0.34);
    const sinkMat = TextureManager.getMaterial('default', '#ffffff');
    const sink = new THREE.Mesh(sinkGeo, sinkMat);
    sink.position.set(0, 0.801, 0.02);
    group.add(sink);

    const tapBaseGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8);
    const tapBase = new THREE.Mesh(tapBaseGeo, metalMat);
    tapBase.position.set(0, 0.86, -0.12);
    group.add(tapBase);

    const tapSpoutGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8);
    tapSpoutGeo.rotateX(Math.PI / 2);
    const tapSpout = new THREE.Mesh(tapSpoutGeo, metalMat);
    tapSpout.position.set(0, 0.91, -0.08);
    group.add(tapSpout);

    const mirrorFrameGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.02, 16);
    mirrorFrameGeo.rotateX(Math.PI / 2);
    const mirrorFrame = new THREE.Mesh(mirrorFrameGeo, mirrorBackMat);
    mirrorFrame.position.set(0, 1.4, -0.22);
    group.add(mirrorFrame);

    const mirrorGlassGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.005, 16);
    mirrorGlassGeo.rotateX(Math.PI / 2);
    const mirrorGlass = new THREE.Mesh(mirrorGlassGeo, mirrorMat);
    mirrorGlass.position.set(0, 1.4, -0.208);
    group.add(mirrorGlass);
  }

  // 12. 大衣櫃 (Wardrobe)
  private static buildWardrobe(group: THREE.Group, colorHex: string) {
    const cabinetMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const handleMat = TextureManager.getMaterial('metal', '#cbd5e1');
    const footMat = TextureManager.getMaterial('wood-furniture', '#451a03');

    const baseGeo = new THREE.BoxGeometry(1.46, 0.08, 0.58);
    const base = new THREE.Mesh(baseGeo, footMat);
    base.position.y = 0.04;
    group.add(base);

    const bodyGeo = new THREE.BoxGeometry(1.5, 2.02, 0.6);
    const body = new THREE.Mesh(bodyGeo, cabinetMat);
    body.position.y = 1.09;
    group.add(body);

    const doorGeo = new THREE.BoxGeometry(0.48, 1.96, 0.02);
    for (let i = -1; i <= 1; i++) {
      const door = new THREE.Mesh(doorGeo, cabinetMat);
      door.position.set(i * 0.49, 1.09, 0.31);
      group.add(door);

      const handleGeo = new THREE.BoxGeometry(0.015, 0.35, 0.015);
      const handle = new THREE.Mesh(handleGeo, handleMat);
      const handleX = i * 0.49 + 0.18;
      handle.position.set(handleX, 1.09, 0.325);
      group.add(handle);
    }
  }

  // 13. 淋浴花灑 (Shower Set)
  private static buildShowerSet(group: THREE.Group, colorHex: string) {
    const metalMat = TextureManager.getMaterial('metal', '#cbd5e1');
    const darkMetal = TextureManager.getMaterial('metal', '#475569');
    
    const backPanelGeo = new THREE.BoxGeometry(0.12, 1.9, 0.02);
    const backPanel = new THREE.Mesh(backPanelGeo, darkMetal);
    backPanel.position.set(0, 0.95, -0.01);
    group.add(backPanel);

    const pipeGeo = new THREE.CylinderGeometry(0.01, 0.01, 2.0, 8);
    const pipe = new THREE.Mesh(pipeGeo, metalMat);
    pipe.position.set(0, 1.0, 0.015);
    group.add(pipe);

    const topPipeGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8);
    topPipeGeo.rotateX(Math.PI / 2);
    const topPipe = new THREE.Mesh(topPipeGeo, metalMat);
    topPipe.position.set(0, 2.0, 0.15);
    group.add(topPipe);

    const headGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 12);
    const head = new THREE.Mesh(headGeo, metalMat);
    head.position.set(0, 1.98, 0.3);
    group.add(head);

    const valveGeo = new THREE.BoxGeometry(0.18, 0.1, 0.08);
    const valve = new THREE.Mesh(valveGeo, metalMat);
    valve.position.set(0, 0.9, 0.05);
    group.add(valve);

    const leverGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8);
    leverGeo.rotateX(Math.PI / 2);
    for (let i = -1; i <= 1; i += 2) {
      const lever = new THREE.Mesh(leverGeo, metalMat);
      lever.position.set(i * 0.05, 0.9, 0.1);
      group.add(lever);
    }
  }

  // 14. 復古冰箱 (Refrigerator)
  private static buildRefrigerator(group: THREE.Group, colorHex: string) {
    const fridgeMat = TextureManager.getMaterial('plaster', colorHex);
    const handleMat = TextureManager.getMaterial('metal', '#cbd5e1');
    const logoMat = TextureManager.getMaterial('metal', '#e2e8f0');

    const bodyGeo = new THREE.BoxGeometry(0.58, 1.76, 0.58);
    const body = new THREE.Mesh(bodyGeo, fridgeMat);
    body.position.y = 0.88;
    group.add(body);

    const upperDoorGeo = new THREE.BoxGeometry(0.58, 0.55, 0.02);
    const upperDoor = new THREE.Mesh(upperDoorGeo, fridgeMat);
    upperDoor.position.set(0, 1.485, 0.3);
    group.add(upperDoor);

    const lowerDoorGeo = new THREE.BoxGeometry(0.58, 1.15, 0.02);
    const lowerDoor = new THREE.Mesh(lowerDoorGeo, fridgeMat);
    lowerDoor.position.set(0, 0.615, 0.3);
    group.add(lowerDoor);

    const upperHandleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8);
    const upperHandle = new THREE.Mesh(upperHandleGeo, handleMat);
    upperHandle.position.set(0.24, 1.35, 0.32);
    group.add(upperHandle);

    const lowerHandleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8);
    const lowerHandle = new THREE.Mesh(lowerHandleGeo, handleMat);
    lowerHandle.position.set(0.24, 0.85, 0.32);
    group.add(lowerHandle);

    const logoGeo = new THREE.BoxGeometry(0.1, 0.02, 0.005);
    const logo = new THREE.Mesh(logoGeo, logoMat);
    logo.position.set(0, 1.62, 0.311);
    group.add(logo);
  }

  // 15. 圓形茶几 (Coffee Table)
  private static buildCoffeeTable(group: THREE.Group, colorHex: string) {
    const tableMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const legMat = TextureManager.getMaterial('wood-furniture', '#78350f');

    const topGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.03, 24);
    const top = new THREE.Mesh(topGeo, tableMat);
    top.position.y = 0.435;
    group.add(top);

    const legGeo = new THREE.CylinderGeometry(0.015, 0.01, 0.42, 8);
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(legGeo, legMat);
      const radius = 0.28;
      const lx = Math.cos(angle) * radius;
      const lz = Math.sin(angle) * radius;
      leg.position.set(lx, 0.21, lz);
      leg.rotation.z = Math.cos(angle) * 0.12;
      leg.rotation.x = -Math.sin(angle) * 0.12;
      group.add(leg);
    }
  }

  // 16. 電視櫃 (TV Bench)
  private static buildTvBench(group: THREE.Group, colorHex: string) {
    const mainMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const innerMat = TextureManager.getMaterial('wood-furniture', '#451a03');
    const legMat = TextureManager.getMaterial('metal', '#334155');

    const bodyGeo = new THREE.BoxGeometry(1.8, 0.32, 0.45);
    const body = new THREE.Mesh(bodyGeo, mainMat);
    body.position.y = 0.29;
    group.add(body);

    const slotGeo = new THREE.BoxGeometry(0.6, 0.24, 0.43);
    const slot = new THREE.Mesh(slotGeo, innerMat);
    slot.position.set(0, 0.29, 0.015);
    group.add(slot);

    const drawerGeo = new THREE.BoxGeometry(0.54, 0.28, 0.02);
    const leftDrawer = new THREE.Mesh(drawerGeo, mainMat);
    leftDrawer.position.set(-0.58, 0.29, 0.23);
    group.add(leftDrawer);

    const rightDrawer = new THREE.Mesh(drawerGeo, mainMat);
    rightDrawer.position.set(0.58, 0.29, 0.23);
    group.add(rightDrawer);

    const handleGeo = new THREE.BoxGeometry(0.12, 0.015, 0.015);
    const leftHandle = new THREE.Mesh(handleGeo, legMat);
    leftHandle.position.set(-0.58, 0.29, 0.24);
    group.add(leftHandle);

    const rightHandle = new THREE.Mesh(handleGeo, legMat);
    rightHandle.position.set(0.58, 0.29, 0.24);
    group.add(rightHandle);

    const legGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.13, 8);
    const lx = 0.85;
    const lz = 0.18;
    const legY = 0.065;
    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];
    legs.forEach(coords => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      group.add(leg);
    });
  }

  // 17. 法式化妝桌 (Vanity Table)
  private static buildVanityTable(group: THREE.Group, colorHex: string) {
    const tableMat = TextureManager.getMaterial('wood-furniture', colorHex);
    const mirrorMat = TextureManager.getMaterial('glass', '#e2e8f0');
    const mirrorFrameMat = TextureManager.getMaterial('wood-furniture', '#d97706');
    const handleMat = TextureManager.getMaterial('metal', '#cbd5e1');

    const topGeo = new THREE.BoxGeometry(1.0, 0.04, 0.45);
    const top = new THREE.Mesh(topGeo, tableMat);
    top.position.y = 0.73;
    group.add(top);

    const legGeo = new THREE.CylinderGeometry(0.018, 0.01, 0.71, 8);
    const lx = 0.46;
    const lz = 0.18;
    const legY = 0.355;
    const legs = [
      [-lx, legY, -lz],
      [lx, legY, -lz],
      [-lx, legY, lz],
      [lx, legY, lz]
    ];
    legs.forEach(coords => {
      const leg = new THREE.Mesh(legGeo, tableMat);
      leg.position.set(coords[0], coords[1], coords[2]);
      leg.rotation.x = coords[2] > 0 ? 0.06 : -0.06;
      leg.rotation.z = coords[0] > 0 ? 0.06 : -0.06;
      group.add(leg);
    });

    const drawerGeo = new THREE.BoxGeometry(0.42, 0.1, 0.4);
    const leftDrawer = new THREE.Mesh(drawerGeo, tableMat);
    leftDrawer.position.set(-0.24, 0.66, 0.01);
    group.add(leftDrawer);

    const rightDrawer = new THREE.Mesh(drawerGeo, tableMat);
    rightDrawer.position.set(0.24, 0.66, 0.01);
    group.add(rightDrawer);

    const btnGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.015, 8);
    btnGeo.rotateX(Math.PI / 2);
    const leftBtn = new THREE.Mesh(btnGeo, handleMat);
    leftBtn.position.set(-0.24, 0.66, 0.215);
    group.add(leftBtn);

    const rightBtn = new THREE.Mesh(btnGeo, handleMat);
    rightBtn.position.set(0.24, 0.66, 0.215);
    group.add(rightBtn);

    const mirrorFrameGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.02, 16);
    mirrorFrameGeo.rotateX(Math.PI / 2);
    const mirrorFrame = new THREE.Mesh(mirrorFrameGeo, mirrorFrameMat);
    mirrorFrame.position.set(0, 1.05, -0.16);
    group.add(mirrorFrame);

    const mirrorGlassGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.005, 16);
    mirrorGlassGeo.rotateX(Math.PI / 2);
    const mirrorGlass = new THREE.Mesh(mirrorGlassGeo, mirrorMat);
    mirrorGlass.position.set(0, 1.05, -0.148);
    group.add(mirrorGlass);

    const standGeo = new THREE.BoxGeometry(0.04, 0.2, 0.02);
    const stand = new THREE.Mesh(standGeo, tableMat);
    stand.position.set(0, 0.85, -0.17);
    group.add(stand);
  }
}
