import * as THREE from 'three';

export class TextureManager {
  private static textures: Map<string, THREE.Texture> = new Map();
  private static materials: Map<string, THREE.MeshStandardMaterial> = new Map();

  // -------------------------------------------------------------
  // 動態程序紋理生成器 (HTML5 Canvas)
  // -------------------------------------------------------------

  // 1. 生成木地板貼圖 (Wood Plank)
  private static createWoodTexture(): THREE.Texture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // 基底木色 - 溫柔奶油燕麥白木色
    ctx.fillStyle = '#f5ebe0';
    ctx.fillRect(0, 0, size, size);

    // 繪製4個長條木板
    const numPlanks = 4;
    const plankHeight = size / numPlanks;
    
    for (let i = 0; i < numPlanks; i++) {
      const y = i * plankHeight;
      // 微小的色差，讓木板更自然
      ctx.fillStyle = i % 2 === 0 ? '#f5ebe0' : '#e3d5ca';
      ctx.fillRect(0, y, size, plankHeight - 2); // 留2px縫隙

      // 繪製木紋線
      ctx.strokeStyle = 'rgba(180, 160, 150, 0.15)'; // 極柔細紋
      ctx.lineWidth = 1.5;
      
      // 繪製幾條波浪狀木紋
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        let currX = 0;
        let currY = y + Math.random() * plankHeight;
        ctx.moveTo(currX, currY);
        while (currX < size) {
          currX += 20 + Math.random() * 40;
          currY += (Math.random() - 0.5) * 8;
          ctx.lineTo(currX, currY);
        }
        ctx.stroke();
      }

      // 繪製一些木眼 (Knot)
      if (Math.random() > 0.4) {
        ctx.fillStyle = 'rgba(180, 160, 150, 0.18)';
        ctx.beginPath();
        ctx.arc(
          50 + Math.random() * (size - 100),
          y + plankHeight / 2,
          5 + Math.random() * 10,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // 2. 生成大理石貼圖 (Marble Veins)
  private static createMarbleTexture(): THREE.Texture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // 基底大理石白色
    ctx.fillStyle = '#fafaf6'; // 溫潤暖白
    ctx.fillRect(0, 0, size, size);

    // 隨機渲染一些淡雅暖色噪點/雲霧
    for (let i = 0; i < 15; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 50 + Math.random() * 100;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, 'rgba(235, 225, 215, 0.25)'); // 淡粉米雲霧
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 繪製溫馨暖金裂紋
    ctx.strokeStyle = 'rgba(220, 200, 180, 0.3)'; // 柔和暖金
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      let cx = Math.random() * size;
      let cy = 0;
      ctx.moveTo(cx, cy);
      while (cy < size) {
        cx += (Math.random() - 0.5) * 40;
        cy += 15 + Math.random() * 25;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // 3. 生成瓷磚貼圖 (Tile Grid)
  private static createTileTexture(): THREE.Texture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // 縫隙顏色 - 溫柔奶茶色
    ctx.fillStyle = '#f5ebe0';
    ctx.fillRect(0, 0, size, size);

    // 瓷磚面顏色 (純白)
    ctx.fillStyle = '#ffffff';
    const padding = 4;
    ctx.fillRect(padding, padding, size - padding * 2, size - padding * 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // 4. 生成紅磚牆貼圖 (Brick Wall)
  private static createBrickTexture(): THREE.Texture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // 水泥勾縫顏色
    ctx.fillStyle = '#d1d5db'; // gray-300
    ctx.fillRect(0, 0, size, size);

    // 繪製紅磚
    const rows = 16;
    const cols = 8;
    const brickHeight = size / rows;
    const brickWidth = size / cols;

    ctx.fillStyle = '#b91c1c'; // 紅磚色
    
    for (let r = 0; r < rows; r++) {
      const y = r * brickHeight;
      const isShifted = r % 2 === 0;
      const xOffset = isShifted ? -brickWidth / 2 : 0;
      
      for (let c = 0; c <= cols + 1; c++) {
        const x = c * brickWidth + xOffset;
        
        // 隨機微調紅磚顏色以增加層次感
        const colorOffset = Math.floor(Math.random() * 40) - 20;
        const red = 185 + colorOffset;
        const green = 28 + Math.floor(colorOffset / 2);
        const blue = 28 + Math.floor(colorOffset / 2);
        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        
        ctx.fillRect(x + 2, y + 2, brickWidth - 4, brickHeight - 4);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // 5. 生成霧面微顆粒雜點 (用於牆壁 Plaster 凹凸感)
  private static createPlasterTexture(): THREE.Texture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    // 隨機極微弱細點
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillRect(x, y, 1, 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // -------------------------------------------------------------
  // 材質實例快取與獲取
  // -------------------------------------------------------------

  public static getMaterial(materialId: string, colorHex?: string): THREE.MeshStandardMaterial {
    const cacheKey = `${materialId}_${colorHex || 'default'}`;
    
    // 如果有快取直接返回
    if (this.materials.has(cacheKey)) {
      return this.materials.get(cacheKey)!;
    }

    let material: THREE.MeshStandardMaterial;

    switch (materialId) {
      case 'wood': {
        if (!this.textures.has('wood')) {
          this.textures.set('wood', this.createWoodTexture());
        }
        const tex = this.textures.get('wood')!.clone();
        tex.needsUpdate = true;
        // 地板平鋪尺寸 - 改為以公尺 m 為平鋪基準，每 1.66m 重複一次
        tex.repeat.set(0.6, 0.6);

        material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.4,
          metalness: 0.1,
        });
        break;
      }
      case 'marble': {
        if (!this.textures.has('marble')) {
          this.textures.set('marble', this.createMarbleTexture());
        }
        const tex = this.textures.get('marble')!.clone();
        tex.needsUpdate = true;
        // 地板平鋪尺寸 - 每 2m 重複一次
        tex.repeat.set(0.5, 0.5);

        material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.15,
          metalness: 0.05,
        });
        break;
      }
      case 'tile': {
        if (!this.textures.has('tile')) {
          this.textures.set('tile', this.createTileTexture());
        }
        const tex = this.textures.get('tile')!.clone();
        tex.needsUpdate = true;
        // 地板平鋪尺寸 - 每個瓷磚約 0.66m (1.5次重複)
        tex.repeat.set(1.5, 1.5);

        material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.2,
          metalness: 0.1,
        });
        break;
      }
      case 'brick': {
        if (!this.textures.has('brick')) {
          this.textures.set('brick', this.createBrickTexture());
        }
        const tex = this.textures.get('brick')!.clone();
        tex.needsUpdate = true;
        // 牆體平鋪尺寸 - 每 1m 重複一次
        tex.repeat.set(1.0, 1.0);

        material = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.8,
          metalness: 0.0,
        });
        break;
      }
      case 'plaster': {
        // 乳膠漆牆面：有微弱的凹凸感和主色
        if (!this.textures.has('plaster')) {
          this.textures.set('plaster', this.createPlasterTexture());
        }
        const bump = this.textures.get('plaster')!;
        // 凹凸貼圖微粒緊密化
        bump.repeat.set(10.0, 10.0);

        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#E2E8F0',
          bumpMap: bump,
          bumpScale: 0.05,
          roughness: 0.85,
          metalness: 0.05,
        });
        break;
      }
      case 'leather': {
        // 沙發皮革
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#475569',
          roughness: 0.5,
          metalness: 0.1,
        });
        break;
      }
      case 'fabric': {
        // 沙發布料
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#94a3b8',
          roughness: 0.95,
          metalness: 0.0,
        });
        break;
      }
      case 'metal': {
        // 桌腳金屬
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#94a3b8',
          roughness: 0.25,
          metalness: 0.9,
        });
        break;
      }
      case 'glass': {
        // 門窗玻璃
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#e2e8f0',
          transparent: true,
          opacity: 0.4,
          roughness: 0.1,
          metalness: 0.9,
        });
        break;
      }
      case 'wood-furniture': {
        // 木家具
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#d97706',
          roughness: 0.65,
          metalness: 0.1,
        });
        break;
      }
      case 'leaves': {
        // 植物葉片
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#15803d',
          roughness: 0.6,
          metalness: 0.0,
        });
        break;
      }
      default: {
        // 預設純色
        material = new THREE.MeshStandardMaterial({
          color: colorHex || '#ffffff',
          roughness: 0.6,
          metalness: 0.1,
        });
        break;
      }
    }

    this.materials.set(cacheKey, material);
    return material;
  }
}
