import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { state, selectObject } from '../store/editorState';
import { watch } from 'vue';
import type { ActiveMode } from '../types/editor';

export class SceneManager {
  public container: HTMLDivElement;
  public scene!: THREE.Scene;
  public renderer!: THREE.WebGLRenderer;
  
  // 相機
  public perspectiveCamera!: THREE.PerspectiveCamera;
  public orthographicCamera!: THREE.OrthographicCamera;
  public activeCamera!: THREE.Camera;
  
  // 控制器
  public controls!: OrbitControls;
  
  // 光源
  public ambientLight!: THREE.AmbientLight;
  public dirLight!: THREE.DirectionalLight;
  
  // 輔助網格與地面
  public gridHelper!: THREE.GridHelper;
  public groundPlane!: THREE.Mesh;
  public skybox!: THREE.Mesh;
  
  private animationFrameId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  
  // 相機切換動畫參數
  private isTransitioning = false;
  private transitionProgress = 0;
  private transitionDuration = 0.8; // 秒
  private transitionClock = new THREE.Clock();
  
  // 相機動畫起點與終點狀態
  private camStartPos = new THREE.Vector3();
  private camEndPos = new THREE.Vector3();
  private targetStart = new THREE.Vector3();
  private targetEnd = new THREE.Vector3();

  // 第一人稱鍵盤移動狀態
  private keysPressed: { [key: string]: boolean } = {};

  private handleKeyDown = (e: KeyboardEvent) => {
    if (state.activeMode === 'ROAM') {
      const key = e.key.toLowerCase();
      this.keysPressed[key] = true;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    this.keysPressed[key] = false;
  };

  constructor(container: HTMLDivElement) {
    this.container = container;
    this.initScene();
    this.initCameras();
    this.initRenderer();
    this.initLights();
    this.initHelpers();
    this.setupEvents();
    this.startLoop();
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#faf6f0'); // 溫柔的粉嫩暖米白
    
    // 微弱的霧氣 - 隨尺度調整密度
    this.scene.fog = new THREE.FogExp2('#faf6f0', 0.002);
  }

  private initCameras() {
    const aspect = this.container.clientWidth / this.container.clientHeight;
    
    // 3D 透視相機 - 相機拉近，使家具看起來更大，對齊公尺尺度
    this.perspectiveCamera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
    this.perspectiveCamera.position.set(15, 20, 25); // 預設靠近原點 (m)
    
    // 2D 正交相機 - frustumSize 從 500 改為 30，拉近畫面以契合房間尺度 (m)
    const frustumSize = 30;
    this.orthographicCamera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      1000
    );
    this.orthographicCamera.position.set(0, 50, 0); // 降低高度至 50m
    this.orthographicCamera.lookAt(0, 0, 0);

    // 預設為 2D 正交相機
    this.activeCamera = this.orthographicCamera;
  }

  private initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // 陰影配置
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // 顏色映射配置
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    
    this.container.appendChild(this.renderer.domElement);
  }

  private initLights() {
    // 環境光
    this.ambientLight = new THREE.AmbientLight(
      state.settings.ambientColor, 
      state.settings.ambientIntensity
    );
    this.scene.add(this.ambientLight);

    // 主平行光（模擬陽光與軟陰影） - 位置移近以匹配 m 單位，提升陰影解析度
    this.dirLight = new THREE.DirectionalLight('#ffffff', 1.2);
    this.dirLight.position.set(50, 80, 30);
    this.dirLight.castShadow = true;
    
    // 陰影分辨率與邊界
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 0.1;
    this.dirLight.shadow.camera.far = 250;
    
    const d = 40; // 覆蓋範圍縮小至 40m，使陰影超精緻
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    
    this.scene.add(this.dirLight);
    
    // 二次溫暖補光 (從斜下方打光，使用草莓粉與燕麥奶配色，做出溫柔背光反色)
    const hemiLight = new THREE.HemisphereLight('#fda4af', '#f5ebe0', 0.4);
    hemiLight.position.set(0, 50, 0);
    this.scene.add(hemiLight);
  }

  private initHelpers() {
    // 2D/3D 共用輔助網格
    // 每一格為 1m (1單位)，因為在 Three.js 中 1單位 = 1m，所以網格間距為 1m
    // 改為溫柔的蜜桃橘與米黃細線，以降低科技冰冷感
    const gridSize = 100;
    const gridDivisions = 100; // 1m 一格，共 100m 範圍
    this.gridHelper = new THREE.GridHelper(gridSize, gridDivisions, '#fed7aa', '#fef3c7');
    this.gridHelper.position.y = 0.01; // 稍微浮出地面，防止 Z-fighting
    this.gridHelper.material.opacity = 0.35;
    this.gridHelper.material.transparent = true;
    this.scene.add(this.gridHelper);

    // 地底大平面 (用來接收陰影與做為大地板)
    const groundGeo = new THREE.PlaneGeometry(500, 500);
    // 使用溫馨明亮的粉米色底座
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#faf6f0', // 溫柔奶油暖米白
      roughness: 0.95,
      metalness: 0.02,
    });
    this.groundPlane = new THREE.Mesh(groundGeo, groundMat);
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.y = 0;
    this.groundPlane.receiveShadow = true;
    this.scene.add(this.groundPlane);
    
    // 背景星空 (配合暖白色，改為明亮天空背景)
    const skyGeo = new THREE.SphereGeometry(400, 32, 15);
    const skyMat = new THREE.MeshBasicMaterial({
      color: '#faf6f0', // 溫柔粉嫩背景
      side: THREE.BackSide,
      fog: false,
    });
    this.skybox = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skybox);
  }

  private setupEvents() {
    // 初始化 OrbitControls，用於 3D 旋轉與平移
    this.controls = new OrbitControls(this.perspectiveCamera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // 禁止穿透地面
    this.controls.minDistance = 2; // 縮小至 m 單位
    this.controls.maxDistance = 200; // 縮小至 m 單位
    
    // 預設 OrbitControls 是控制透視相機的
    // 當前在 2D 正交模式下，我們需要手動控制正交相機的平移與縮放，或者透過 controls 控制 OrthographicCamera。
    // OrbitControls 事實上可以控制 OrthographicCamera，但為了簡單分工：
    // 在 2D 模式下，我們將 controls 指向 orthographicCamera 並限制旋轉；在 3D 模式下指向 perspectiveCamera。
    // 我們在切換模式時切換 controls.object。
    this.updateControlsForCurrentMode();

    // 監聽 mode 變化
    watch(() => state.activeMode, (newMode) => {
      this.switchMode(newMode);
    });

    // 監聽全域 settings 變化
    watch(() => state.settings.ambientColor, (newColor) => {
      this.ambientLight.color.set(newColor);
    });
    watch(() => state.settings.ambientIntensity, (newVal) => {
      this.ambientLight.intensity = newVal;
    });
    watch(() => state.settings.showGridHelper, (newVal) => {
      this.gridHelper.visible = newVal;
    });

    // 監聽尺寸改變
    this.resizeObserver = new ResizeObserver(() => {
      this.handleResize();
    });
    this.resizeObserver.observe(this.container);

    // 監聽鍵盤事件用於第一人稱移動
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private updateControlsForCurrentMode() {
    if (state.activeMode === '2D') {
      this.controls.object = this.orthographicCamera;
      this.controls.enableRotate = false; // 2D 停用旋轉
      this.controls.screenSpacePanning = true;
      this.controls.minDistance = 2;
      this.controls.maxDistance = 200;
      // 將正交相機的方向拉正，朝正下方
      this.orthographicCamera.position.set(this.controls.target.x, 500, this.controls.target.z);
      this.orthographicCamera.lookAt(this.controls.target);
    } else if (state.activeMode === '3D') {
      this.controls.object = this.perspectiveCamera;
      this.controls.enableRotate = true;  // 3D 啟用旋轉
      this.controls.screenSpacePanning = false;
      this.controls.minDistance = 2;
      this.controls.maxDistance = 200;
    } else if (state.activeMode === 'ROAM') {
      // 第一人稱漫遊
      this.controls.object = this.perspectiveCamera;
      this.controls.enableRotate = true;
      this.controls.screenSpacePanning = true;
      // 透過極小的縮放距離限制，模擬站在原地旋轉的視角
      this.controls.minDistance = 0.01;
      this.controls.maxDistance = 0.1;
    }
    this.controls.update();
  }

  private switchMode(mode: ActiveMode) {
    // 重置鍵盤狀態
    this.keysPressed = {};
    // 切換模式時清空當前選取物件
    selectObject(null, null);
    
    if (mode === '2D') {
      // 切換回 2D 正交
      // 將 orthographicCamera 的中心點移動到當前 controls 的 target
      const target = this.controls.target;
      this.orthographicCamera.position.set(target.x, 50, target.z); // 降低至 50m
      this.orthographicCamera.zoom = 1.0;
      this.orthographicCamera.updateProjectionMatrix();
      
      this.activeCamera = this.orthographicCamera;
      this.updateControlsForCurrentMode();
    } else if (mode === '3D') {
      // 從 2D 切換到 3D
      // 我們來做一個平滑過渡動畫！
      // 記錄 3D 相機應該到達的理想位置
      const target = this.controls.target;
      
      this.camStartPos.copy(this.perspectiveCamera.position);
      // 相機偏移量縮小，使 3D 下家具也顯得更大 (m 單位)
      const defaultOffset = new THREE.Vector3(12, 16, 20);
      this.camEndPos.copy(target).add(defaultOffset);
      
      this.targetStart.copy(target);
      this.targetEnd.copy(target);
      
      this.isTransitioning = true;
      this.transitionProgress = 0;
      this.transitionClock.getDelta(); // 重置 clock
      
      this.activeCamera = this.perspectiveCamera;
      this.updateControlsForCurrentMode();
    } else if (mode === 'ROAM') {
      // 漫遊模式：將相機降低至人眼高度 (約 1.6m)
      const target = this.controls.target.clone();
      this.perspectiveCamera.position.set(target.x - 0.05, 1.6, target.z - 0.05);
      this.controls.target.set(target.x, 1.6, target.z);
      this.activeCamera = this.perspectiveCamera;
      this.updateControlsForCurrentMode();
    }
  }

  private handleResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const aspect = width / height;

    this.renderer.setSize(width, height);

    // 更新透視相機
    this.perspectiveCamera.aspect = aspect;
    this.perspectiveCamera.updateProjectionMatrix();

    // 更新正交相機 - frustumSize 保持與初始的 30 一致，避免視角突然拉遠
    const frustumSize = 30;
    this.orthographicCamera.left = frustumSize * aspect / -2;
    this.orthographicCamera.right = frustumSize * aspect / 2;
    this.orthographicCamera.top = frustumSize / 2;
    this.orthographicCamera.bottom = frustumSize / -2;
    this.orthographicCamera.updateProjectionMatrix();
  }

  private startLoop() {
    const tick = () => {
      const delta = this.transitionClock.getDelta();
      
      // 處理相機切換過渡動畫
      if (this.isTransitioning && state.activeMode === '3D') {
        this.transitionProgress += delta / this.transitionDuration;
        if (this.transitionProgress >= 1) {
          this.transitionProgress = 1;
          this.isTransitioning = false;
        }
        
        // 使用 smoothstep 做插值
        const t = THREE.MathUtils.smoothstep(this.transitionProgress, 0, 1);
        
        this.perspectiveCamera.position.lerpVectors(this.camStartPos, this.camEndPos, t);
        this.controls.target.lerpVectors(this.targetStart, this.targetEnd, t);
      }
      
      // 處理 ROAM 模式下的鍵盤移動
      if (state.activeMode === 'ROAM') {
        this.updateRoamMovement(delta);
      }

      // 更新控制項
      this.controls.update();
      
      // 渲染
      this.renderer.render(this.scene, this.activeCamera);
      
      this.animationFrameId = requestAnimationFrame(tick);
    };
    
    tick();
  }

  private updateRoamMovement(delta: number) {
    const speed = 3.0; // 3.0 m/s
    const moveVector = new THREE.Vector3();

    const forward = new THREE.Vector3();
    this.perspectiveCamera.getWorldDirection(forward);
    forward.y = 0; // 限制在水平面上
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));
    right.normalize();

    if (this.keysPressed['w'] || this.keysPressed['arrowup']) {
      moveVector.add(forward);
    }
    if (this.keysPressed['s'] || this.keysPressed['arrowdown']) {
      moveVector.sub(forward);
    }
    if (this.keysPressed['a'] || this.keysPressed['arrowleft']) {
      moveVector.sub(right); // 往左
    }
    if (this.keysPressed['d'] || this.keysPressed['arrowright']) {
      moveVector.add(right); // 往右
    }

    if (moveVector.lengthSq() > 0) {
      moveVector.normalize();
      moveVector.multiplyScalar(speed * delta);

      this.perspectiveCamera.position.add(moveVector);
      this.controls.target.add(moveVector);
    }
  }

  public dispose() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.controls.dispose();
    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }
}
