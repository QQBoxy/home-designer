export interface Vector2D {
  x: number;
  y: number;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface WallData {
  id: string;
  start: Vector2D;      // 牆起點 (2D 平面，單位: cm 或 m，我們統一使用 cm 以免浮點誤差，但在 Three.js 中 1單位 = 1米，所以存檔用 cm，渲染時除以 100)
  end: Vector2D;        // 牆終點 (2D 平面)
  thickness: number;    // 牆厚度 (預設 20 cm)
  height: number;       // 牆高度 (預設 280 cm)
  materialId: string;   // 牆面材質 ID ('plaster', 'brick', 'wallpaper' 等)
  color: string;        // 牆面油漆顏色 (Hex code)
}

export interface OpeningData {
  id: string;
  type: 'door' | 'window';
  wallId: string;       // 所在的牆壁 ID
  positionRatio: number; // 牆壁上的水平比例位置 (0 ~ 1，從 start 到 end)
  width: number;        // 門窗寬度
  height: number;       // 門窗高度
  yOffset: number;      // 離地高度 (窗戶 > 0，門為 0)
}

export interface FurnitureData {
  id: string;
  type: string;         // 家具種類：'sofa' | 'bed' | 'table' | 'chair' | 'plant' | 'light' 等
  name: string;         // 家具名稱
  position: Vector3D;   // 3D 位置 (以 m 為單位)
  rotation: number;     // Y 軸旋轉角度 (弧度)
  scale: Vector3D;      // 3D 縮放比例 (預設 1, 1, 1)
  materialId: string;   // 材質 ID
  color: string;        // 主要顏色 (Hex code)
}

export interface FloorData {
  id: string;
  points: Vector2D[];   // 2D 閉合多邊形頂點
  materialId: string;   // 地板材質 ID ('wood', 'marble', 'tile')
  color: string;        // 地板主色
}

export type ActiveMode = '2D' | '3D' | 'ROAM';
export type ToolType = 'select' | 'wall' | 'door' | 'window' | 'furniture';

export interface EditorSettings {
  gridSize: number;      // 網格大小 (cm)，預設 10
  gridSnap: boolean;     // 是否吸附網格
  ambientColor: string;  // 環境光顏色
  ambientIntensity: number; // 環境光強度
  showGridHelper: boolean; // 是否顯示網格輔助
  showRoof: boolean;     // 3D 模式下是否顯示屋頂/天花板
}
