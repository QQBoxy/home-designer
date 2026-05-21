import { reactive, watch, nextTick } from 'vue';
import { 
  WallData, 
  OpeningData, 
  FurnitureData, 
  FloorData, 
  ActiveMode, 
  ToolType, 
  EditorSettings,
  Vector2D
} from '../types/editor';

// 隨機 ID 產生器
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// 狀態結構
export interface EditorState {
  walls: WallData[];
  openings: OpeningData[];
  furnitures: FurnitureData[];
  floors: FloorData[];
  selectedId: string | null;
  selectedType: 'wall' | 'opening' | 'furniture' | 'floor' | null;
  activeMode: ActiveMode;
  toolType: ToolType;
  selectedFurnitureType: string | null;
  settings: EditorSettings;
}

const defaultSettings: EditorSettings = {
  gridSize: 10,
  gridSnap: true,
  ambientColor: '#ffffff',
  ambientIntensity: 0.6,
  showGridHelper: true,
  showRoof: false,
};

// 響應式 State
export const state = reactive<EditorState>({
  walls: [],
  openings: [],
  furnitures: [],
  floors: [],
  selectedId: null,
  selectedType: null,
  activeMode: '2D',
  toolType: 'select',
  selectedFurnitureType: null,
  settings: { ...defaultSettings },
});

// 歷史紀錄 Stack，用來支援 Undo/Redo
const undoStack: string[] = [];
const redoStack: string[] = [];
const MAX_HISTORY = 50;

function serializeState(): string {
  return JSON.stringify({
    walls: state.walls,
    openings: state.openings,
    furnitures: state.furnitures,
    floors: state.floors,
    settings: state.settings,
  });
}

function deserializeState(serialized: string) {
  try {
    const data = JSON.parse(serialized);
    state.walls = data.walls || [];
    state.openings = data.openings || [];
    state.furnitures = data.furnitures || [];
    state.floors = data.floors || [];
    state.settings = { ...defaultSettings, ...data.settings };
    
    // 清除失效的選取
    if (state.selectedId) {
      const exists = 
        state.walls.some(w => w.id === state.selectedId) ||
        state.openings.some(o => o.id === state.selectedId) ||
        state.furnitures.some(f => f.id === state.selectedId) ||
        state.floors.some(fl => fl.id === state.selectedId);
      if (!exists) {
        state.selectedId = null;
        state.selectedType = null;
      }
    }
    
    recalculateFloors();
  } catch (e) {
    console.error('Failed to deserialize state', e);
  }
}

export function saveHistory() {
  const snapshot = serializeState();
  // 避免重複 push 相同的 snapshot
  if (undoStack.length > 0 && undoStack[undoStack.length - 1] === snapshot) {
    return;
  }
  undoStack.push(snapshot);
  if (undoStack.length > MAX_HISTORY) {
    undoStack.shift();
  }
  redoStack.length = 0; // 清空 redo
}

export function undo() {
  if (undoStack.length <= 1) return; // 至少保留初始狀態
  const current = undoStack.pop();
  if (current) {
    redoStack.push(current);
  }
  const prev = undoStack[undoStack.length - 1];
  if (prev) {
    deserializeState(prev);
  }
}

export function redo() {
  const next = redoStack.pop();
  if (next) {
    undoStack.push(next);
    deserializeState(next);
  }
}

export function hasUndo(): boolean {
  return undoStack.length > 1;
}

export function hasRedo(): boolean {
  return redoStack.length > 0;
}

// 初始化歷史 (防呆)
undoStack.push(serializeState());

// 選擇物件
export function selectObject(id: string | null, type: 'wall' | 'opening' | 'furniture' | 'floor' | null) {
  state.selectedId = id;
  state.selectedType = type;
}

// 牆體操作
export function addWall(start: Vector2D, end: Vector2D): WallData {
  const wall: WallData = {
    id: generateId(),
    start,
    end,
    thickness: 20,
    height: 280,
    materialId: 'plaster',
    color: '#E2E8F0', // slate-200
  };
  state.walls.push(wall);
  recalculateFloors();
  saveHistory();
  return wall;
}

export function updateWall(id: string, updates: Partial<WallData>) {
  const idx = state.walls.findIndex(w => w.id === id);
  if (idx !== -1) {
    state.walls[idx] = { ...state.walls[idx], ...updates };
    recalculateFloors();
    saveHistory();
  }
}

export function deleteWall(id: string) {
  state.walls = state.walls.filter(w => w.id !== id);
  // 同步刪除該牆上的門窗
  state.openings = state.openings.filter(o => o.wallId !== id);
  if (state.selectedId === id) {
    state.selectedId = null;
    state.selectedType = null;
  }
  recalculateFloors();
  saveHistory();
}

// 門窗操作
export function addOpening(type: 'door' | 'window', wallId: string, positionRatio: number): OpeningData {
  const opening: OpeningData = {
    id: generateId(),
    type,
    wallId,
    positionRatio,
    width: type === 'door' ? 90 : 120,
    height: type === 'door' ? 210 : 140,
    yOffset: type === 'door' ? 0 : 90,
  };
  state.openings.push(opening);
  saveHistory();
  return opening;
}

export function updateOpening(id: string, updates: Partial<OpeningData>) {
  const idx = state.openings.findIndex(o => o.id === id);
  if (idx !== -1) {
    state.openings[idx] = { ...state.openings[idx], ...updates };
    saveHistory();
  }
}

export function deleteOpening(id: string) {
  state.openings = state.openings.filter(o => o.id !== id);
  if (state.selectedId === id) {
    state.selectedId = null;
    state.selectedType = null;
  }
  saveHistory();
}

// 家具操作
export function addFurniture(type: string, name: string, position = { x: 0, y: 0, z: 0 }): FurnitureData {
  const furniture: FurnitureData = {
    id: generateId(),
    type,
    name,
    position,
    rotation: 0,
    scale: { x: 1, y: 1, z: 1 },
    materialId: 'default',
    color: '#ffffff',
  };
  state.furnitures.push(furniture);
  saveHistory();
  return furniture;
}

export function updateFurniture(id: string, updates: Partial<FurnitureData>) {
  const idx = state.furnitures.findIndex(f => f.id === id);
  if (idx !== -1) {
    state.furnitures[idx] = { ...state.furnitures[idx], ...updates };
    // 這裡有些操作可能非常高頻(例如拖曳時)，我們在 FurnitureManager 中會在 dragEnd 再呼叫 saveHistory() 
    // 為了避免拖動過程中塞爆 undoStack，這裡不直接調用 saveHistory()，改由外部在互動結束時手動呼叫 saveHistory()。
  }
}

export function deleteFurniture(id: string) {
  state.furnitures = state.furnitures.filter(f => f.id !== id);
  if (state.selectedId === id) {
    state.selectedId = null;
    state.selectedType = null;
  }
  saveHistory();
}

// 地板材質更新
export function updateFloor(id: string, updates: Partial<FloorData>) {
  const idx = state.floors.findIndex(f => f.id === id);
  if (idx !== -1) {
    state.floors[idx] = { ...state.floors[idx], ...updates };
    saveHistory();
  }
}

// 清空場景
export function clearScene() {
  state.walls = [];
  state.openings = [];
  state.furnitures = [];
  state.floors = [];
  state.selectedId = null;
  state.selectedType = null;
  recalculateFloors();
  saveHistory();
}

// 匯入 JSON
export function importJSON(jsonStr: string): boolean {
  try {
    deserializeState(jsonStr);
    undoStack.length = 0;
    undoStack.push(serializeState());
    redoStack.length = 0;
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

// 匯出 JSON
export function exportJSON(): string {
  return serializeState();
}

// -------------------------------------------------------------
// 平面圖最小環搜尋演算法 (Planar Face Traversal) 用於自動計算封閉房間地板
// -------------------------------------------------------------
function key(x: number, y: number): string {
  return `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
}

export function recalculateFloors() {
  if (state.walls.length === 0) {
    state.floors = [];
    return;
  }

  // 1. 建立頂點 (Node) 對應表與合併鄰近頂點
  const tolerance = 15; // 15cm 內視為同點
  const originalPoints: Vector2D[] = [];
  state.walls.forEach(w => {
    originalPoints.push(w.start);
    originalPoints.push(w.end);
  });

  // 頂點分組合併
  const uniquePoints: Vector2D[] = [];
  originalPoints.forEach(p => {
    let found = uniquePoints.find(up => Math.hypot(up.x - p.x, up.y - p.y) < tolerance);
    if (!found) {
      uniquePoints.push({ x: p.x, y: p.y });
    }
  });

  // 對應函數，將任意座標對應到合併後的 unique point index
  const getPointIdx = (p: Vector2D) => {
    return uniquePoints.findIndex(up => Math.hypot(up.x - p.x, up.y - p.y) < tolerance);
  };

  // 2. 建立鄰接表 (Adjacency List)
  const adj: Map<number, number[]> = new Map();
  uniquePoints.forEach((_, idx) => adj.set(idx, []));

  state.walls.forEach(w => {
    const i1 = getPointIdx(w.start);
    const i2 = getPointIdx(w.end);
    if (i1 !== -1 && i2 !== -1 && i1 !== i2) {
      const list1 = adj.get(i1)!;
      if (!list1.includes(i2)) list1.push(i2);
      const list2 = adj.get(i2)!;
      if (!list2.includes(i1)) list2.push(i1);
    }
  });

  // 3. 極角排序鄰接表
  // 對於每個頂點 i，與其相連的鄰居 j，依據向量 i -> j 的 atan2 角度進行排序
  const sortedAdj: Map<number, number[]> = new Map();
  uniquePoints.forEach((p, i) => {
    const neighbors = adj.get(i) || [];
    const sorted = [...neighbors].sort((a, b) => {
      const pa = uniquePoints[a];
      const pb = uniquePoints[b];
      const angleA = Math.atan2(pa.y - p.y, pa.x - p.x);
      const angleB = Math.atan2(pb.y - p.y, pb.x - p.x);
      return angleA - angleB;
    });
    sortedAdj.set(i, sorted);
  });

  // 4. 建立所有有向弧的訪問標記
  // 有向弧為 "u->v" 字串
  const visitedArcs = new Set<string>();
  const faces: Vector2D[][] = [];

  // 遍歷所有頂點和鄰居，尋找未被訪問的有向弧
  uniquePoints.forEach((_, u) => {
    const neighbors = sortedAdj.get(u) || [];
    neighbors.forEach(v => {
      const arcKey = `${u}->${v}`;
      if (!visitedArcs.has(arcKey)) {
        // 開始追蹤一個面 (Face)
        const facePoints: number[] = [];
        let curr = u;
        let next = v;
        
        while (true) {
          const currentArc = `${curr}->${next}`;
          if (visitedArcs.has(currentArc)) {
            break; // 預防死循環，通常會在回到起點時或相遇時結束
          }
          visitedArcs.add(currentArc);
          facePoints.push(curr);

          // 尋找下一個頂點：在 next 的極角排序中，排在 "next -> curr" 反向弧「順時針的下一個」
          const nextNeighbors = sortedAdj.get(next) || [];
          const incomingIdx = nextNeighbors.indexOf(curr);
          if (incomingIdx === -1 || nextNeighbors.length <= 1) {
            // 死路，退回
            break;
          }
          // 順時針下一個邊在 sortedNeighbors 中的索引為 (incomingIdx + 1) % len
          const outgoingIdx = (incomingIdx + 1) % nextNeighbors.length;
          curr = next;
          next = nextNeighbors[outgoingIdx];

          if (curr === u && next === v) {
            // 回到起點，形成面
            break;
          }
        }

        if (facePoints.length >= 3) {
          // 計算鞋帶公式 (Shoelace formula) 面積
          let area = 0;
          const len = facePoints.length;
          for (let i = 0; i < len; i++) {
            const p1 = uniquePoints[facePoints[i]];
            const p2 = uniquePoints[facePoints[(i + 1) % len]];
            area += p1.x * p2.y - p2.x * p1.y;
          }
          area /= 2;

          // 在 y 朝下的 2D 畫布座標中：
          // 逆時針方向 (area < 0 或是 area > 0，視乎座標定義) 代表內側多邊形 (房間)
          // 順時針/極大方向代表外部包圍多邊形 (無限面)
          // 通常，如果是內側的面，其走向是逆時針；外側的是順時針。
          // 我們只保留面積為正的面 (內側房間面) 或是面積為負 (視乎 atan2 和極點定義，此處經極角排序 left-turn 後，
          // 正面積代表逆時針閉合，通常是內側房間)
          if (area > 0) {
            const polygon = facePoints.map(idx => uniquePoints[idx]);
            faces.push(polygon);
          }
        }
      }
    });
  });

  // 5. 更新 state.floors，保留已存在地板的材質設定
  // 透過多邊形重心 (Centroid) 的距離來匹配舊地板與新地板，從而保留使用者自訂的材質與顏色。
  const getCentroid = (points: Vector2D[]): Vector2D => {
    let sx = 0, sy = 0;
    points.forEach(p => { sx += p.x; sy += p.y; });
    return { x: sx / points.length, y: sy / points.length };
  };

  const oldFloors = [...state.floors];
  const newFloors = faces.map((points, index) => {
    const centroid = getCentroid(points);
    // 尋找舊地板中重心最接近的
    let bestMatch: FloorData | null = null;
    let minDist = 100; // 100cm 內視為同一房間
    
    oldFloors.forEach(of => {
      const oc = getCentroid(of.points);
      const dist = Math.hypot(centroid.x - oc.x, centroid.y - oc.y);
      if (dist < minDist) {
        minDist = dist;
        bestMatch = of;
      }
    });

    return {
      id: bestMatch ? (bestMatch as FloorData).id : `floor_${generateId()}`,
      points,
      materialId: bestMatch ? (bestMatch as FloorData).materialId : 'wood',
      color: bestMatch ? (bestMatch as FloorData).color : '#ffffff',
    };
  });

  state.floors = newFloors;
}
