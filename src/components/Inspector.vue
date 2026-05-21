<script setup lang="ts">
import { computed } from 'vue';
import { 
  state, 
  updateWall, 
  updateOpening, 
  updateFurniture, 
  updateFloor, 
  deleteWall, 
  deleteOpening, 
  deleteFurniture,
  saveHistory
} from '../store/editorState';
import { 
  Trash2, 
  Settings, 
  Move, 
  Sliders, 
  Paintbrush, 
  Info,
  Maximize2
} from 'lucide-vue-next';

// 預設配色清單 (溫柔奶油莫蘭迪糖果色系)
const morandiColors = [
  '#FFFDF9', // 燕麥奶油白
  '#FFE4E6', // 櫻花粉紅 (rose-100)
  '#FFEDD5', // 蜜桃甜杏 (orange-100)
  '#FEF9C3', // 鵝絨淡黃 (yellow-100)
  '#D1FAE5', // 薄荷蘇打 (emerald-100)
  '#DBEAFE', // 冰川霧藍 (blue-100)
  '#F3E8FF', // 薰衣草紫 (purple-100)
  '#E9D5C3', // 溫柔奶茶色
  '#94A3B8', // 霧霾灰藍
  '#475569', // 高雅深灰
  '#D97706', // 琥珀原木
  '#78350F', // 紅木可可
];

// 1. 當前選中家具
const selectedFurniture = computed(() => {
  if (state.selectedType === 'furniture' && state.selectedId) {
    return state.furnitures.find(f => f.id === state.selectedId) || null;
  }
  return null;
});

// 2. 當前選中牆壁
const selectedWall = computed(() => {
  if (state.selectedType === 'wall' && state.selectedId) {
    return state.walls.find(w => w.id === state.selectedId) || null;
  }
  return null;
});

// 3. 當前選中門窗開口
const selectedOpening = computed(() => {
  if (state.selectedType === 'opening' && state.selectedId) {
    return state.openings.find(o => o.id === state.selectedId) || null;
  }
  return null;
});

// 4. 當前選中地板
const selectedFloor = computed(() => {
  if (state.selectedType === 'floor' && state.selectedId) {
    return state.floors.find(f => f.id === state.selectedId) || null;
  }
  return null;
});

// 角度與弧度轉換 (Y軸旋轉用)
const furnitureRotationDeg = computed({
  get() {
    if (!selectedFurniture.value) return 0;
    return Math.round((selectedFurniture.value.rotation * 180) / Math.PI);
  },
  set(val: number) {
    if (!selectedFurniture.value) return;
    const rad = (val * Math.PI) / 180;
    updateFurniture(selectedFurniture.value.id, { rotation: rad });
  }
});



// -------------------------------------------------------------
// 資料修改與歷史快照 (在 change 事件觸發，確保不塞爆歷史棧)
// -------------------------------------------------------------
function commitChange() {
  saveHistory();
}
</script>

<template>
  <aside class="w-80 h-[calc(100vh-4rem)] glass-panel border-l border-rose-100 flex flex-col z-10 shrink-0">
    <!-- 標題 -->
    <div class="border-b border-rose-100 p-4 flex items-center justify-between bg-rose-50/20">
      <div class="flex items-center gap-2 text-rose-500">
        <Sliders class="w-4 h-4" />
        <span class="text-xs font-semibold uppercase tracking-widest">屬性面板</span>
      </div>
      <span v-if="state.selectedId" class="text-[9px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-500 border border-rose-100/50">
        已選中
      </span>
    </div>

    <!-- 內容滾動區 -->
    <div class="flex-1 overflow-y-auto p-4 custom-scrollbar text-xs">

      <!-- ================= 情況 A: 選取家具 ================= -->
      <div v-if="selectedFurniture" class="flex flex-col gap-4">
        <div class="flex items-center justify-between bg-rose-50/30 p-3 rounded-xl border border-rose-100/60">
          <div>
            <h4 class="font-bold text-slate-800">{{ selectedFurniture.name }}</h4>
            <span class="text-[9px] text-slate-400 font-mono mt-0.5 block">ID: {{ selectedFurniture.id }}</span>
          </div>
          <button 
            @click="deleteFurniture(selectedFurniture.id)"
            class="p-2 rounded-xl bg-red-50 text-red-500 transition-all border border-red-100 hover:bg-red-100/50 cursor-pointer"
            title="刪除家具"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>



        <!-- 位置與旋轉 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Move class="w-3.5 h-3.5" />
            <span>空間座標</span>
          </span>
          
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">X 軸位置 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedFurniture.position.x" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">Z 軸位置 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedFurniture.position.z" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <div class="flex justify-between items-center mb-1">
              <label class="text-[10px] text-slate-500">Y 軸旋轉 (度)</label>
              <span class="text-[10px] font-semibold text-slate-600">{{ furnitureRotationDeg }}°</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="360" 
              v-model.number="furnitureRotationDeg" 
              @change="commitChange"
              class="w-full accent-rose-400 h-1 bg-rose-100 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>

        <!-- 縮放比例 (寬度、高度、長度) -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Maximize2 class="w-3.5 h-3.5" />
            <span>家具比例</span>
          </span>
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="text-[9px] text-slate-500 block mb-1 text-center">寬度 (X)</label>
              <input 
                type="number" 
                step="0.1"
                min="0.1"
                v-model.number="selectedFurniture.scale.x" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2 py-1.5 text-center text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
            <div>
              <label class="text-[9px] text-slate-500 block mb-1 text-center">高度 (Y)</label>
              <input 
                type="number" 
                step="0.1"
                min="0.1"
                v-model.number="selectedFurniture.scale.y" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2 py-1.5 text-center text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
            <div>
              <label class="text-[9px] text-slate-500 block mb-1 text-center">長度 (Z)</label>
              <input 
                type="number" 
                step="0.1"
                min="0.1"
                v-model.number="selectedFurniture.scale.z" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2 py-1.5 text-center text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        <!-- 材質與顏色 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Paintbrush class="w-3.5 h-3.5" />
            <span>外觀與軟裝</span>
          </span>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1">家具材質</label>
            <select 
              v-model="selectedFurniture.materialId" 
              @change="commitChange"
              class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold cursor-pointer"
            >
              <option value="default">純色漆面 (Matte)</option>
              <option value="fabric">亞麻織物 (Fabric)</option>
              <option value="leather">人造皮革 (Leather)</option>
              <option value="wood-furniture">原木質感 (Wood)</option>
              <option value="metal">拋光金屬 (Metal)</option>
            </select>
          </div>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1.5">主要配色</label>
            <div class="grid grid-cols-6 gap-2">
              <button 
                v-for="color in morandiColors" 
                :key="color"
                @click="selectedFurniture.color = color; commitChange()"
                class="w-7 h-7 rounded-xl border transition-all cursor-pointer hover:scale-110 flex items-center justify-center"
                :style="{ backgroundColor: color }"
                :class="selectedFurniture.color === color ? 'border-rose-400 scale-105 shadow shadow-rose-300/30' : 'border-rose-100'"
              >
                <!-- 當選中時顯示一個微小紅點 -->
                <span v-if="selectedFurniture.color === color" class="w-1.5 h-1.5 rounded-full" :class="color === '#FFFDF9' || color === '#FFE4E6' || color === '#FFE4E6' ? 'bg-rose-400' : 'bg-white'"></span>
              </button>
              
              <!-- 自訂調色盤 -->
              <div class="relative w-7 h-7 rounded-xl border border-rose-100 overflow-hidden hover:scale-110 transition-transform">
                <input 
                  type="color" 
                  v-model="selectedFurniture.color"
                  @change="commitChange"
                  class="absolute inset-0 w-10 h-10 -translate-x-1 -translate-y-1 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= 情況 B: 選取牆壁 ================= -->
      <div v-else-if="selectedWall" class="flex flex-col gap-4">
        <div class="flex items-center justify-between bg-rose-50/30 p-3 rounded-xl border border-rose-100/60">
          <div>
            <h4 class="font-bold text-slate-800">實體牆壁</h4>
            <span class="text-[9px] text-slate-400 font-mono mt-0.5 block">ID: {{ selectedWall.id }}</span>
          </div>
          <button 
            @click="deleteWall(selectedWall.id)"
            class="p-2 rounded-xl bg-red-50 text-red-500 transition-all border border-red-100 hover:bg-red-100/50 cursor-pointer"
            title="刪除牆壁"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>

        <!-- 尺寸調整 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Maximize2 class="w-3.5 h-3.5" />
            <span>牆體尺寸</span>
          </span>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">高度 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedWall.height" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">厚度 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedWall.thickness" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        <!-- 外觀材质與配色 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Paintbrush class="w-3.5 h-3.5" />
            <span>牆面外觀</span>
          </span>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1">壁面材質</label>
            <select 
              v-model="selectedWall.materialId" 
              @change="commitChange"
              class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold cursor-pointer"
            >
              <option value="plaster">霧面乳膠漆 (Plaster)</option>
              <option value="brick">復古紅磚牆 (Brick)</option>
              <option value="wood">木紋壁板 (Wood)</option>
            </select>
          </div>

          <!-- 配色（當為 plaster 漆面時才有效，或者套用純色疊加） -->
          <div>
            <label class="text-[10px] text-slate-500 block mb-1.5">油漆配色</label>
            <div class="grid grid-cols-6 gap-2">
              <button 
                v-for="color in morandiColors" 
                :key="color"
                @click="selectedWall.color = color; commitChange()"
                class="w-7 h-7 rounded-xl border transition-all cursor-pointer hover:scale-110 flex items-center justify-center"
                :style="{ backgroundColor: color }"
                :class="selectedWall.color === color ? 'border-rose-400 scale-105 shadow shadow-rose-300/30' : 'border-rose-100'"
              >
                <span v-if="selectedWall.color === color" class="w-1.5 h-1.5 rounded-full" :class="color === '#FFFDF9' || color === '#FFE4E6' ? 'bg-rose-400' : 'bg-white'"></span>
              </button>

              <!-- 自訂調色盤 -->
              <div class="relative w-7 h-7 rounded-xl border border-rose-100 overflow-hidden hover:scale-110 transition-transform">
                <input 
                  type="color" 
                  v-model="selectedWall.color"
                  @change="commitChange"
                  class="absolute inset-0 w-10 h-10 -translate-x-1 -translate-y-1 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= 情況 C: 選取門窗開口 ================= -->
      <div v-else-if="selectedOpening" class="flex flex-col gap-4">
        <div class="flex items-center justify-between bg-rose-50/30 p-3 rounded-xl border border-rose-100/60">
          <div>
            <h4 class="font-bold text-slate-800">
              {{ selectedOpening.type === 'door' ? '單開門戶' : '推拉窗戶' }}
            </h4>
            <span class="text-[9px] text-slate-400 font-mono mt-0.5 block">ID: {{ selectedOpening.id }}</span>
          </div>
          <button 
            @click="deleteOpening(selectedOpening.id)"
            class="p-2 rounded-xl bg-red-50 text-red-500 transition-all border border-red-100 hover:bg-red-100/50 cursor-pointer"
            title="刪除"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>

        <!-- 尺寸屬性 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Maximize2 class="w-3.5 h-3.5" />
            <span>開口尺寸</span>
          </span>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">寬度 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedOpening.width" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
            <div>
              <label class="text-[10px] text-slate-500 block mb-1">高度 (cm)</label>
              <input 
                type="number" 
                v-model.number="selectedOpening.height" 
                @change="commitChange"
                class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1">離地高度 (cm)</label>
            <input 
              type="number" 
              :disabled="selectedOpening.type === 'door'"
              v-model.number="selectedOpening.yOffset" 
              @change="commitChange"
              class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 disabled:opacity-30 disabled:bg-slate-100/50 text-xs font-semibold"
            />
          </div>
        </div>

        <!-- 水平比例 -->
        <div class="flex flex-col gap-2">
          <div class="flex justify-between items-center">
            <label class="text-[10px] text-slate-500">牆面水平位置</label>
            <span class="text-[10px] font-semibold text-slate-600">{{ Math.round(selectedOpening.positionRatio * 100) }}%</span>
          </div>
          <input 
            type="range" 
            min="0.1" 
            max="0.9" 
            step="0.01"
            v-model.number="selectedOpening.positionRatio" 
            @change="commitChange"
            class="w-full accent-rose-400 h-1 bg-rose-100 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      <!-- ================= 情況 D: 選取地板 ================= -->
      <div v-else-if="selectedFloor" class="flex flex-col gap-4">
        <div class="bg-rose-50/30 p-3 rounded-xl border border-rose-100/60">
          <h4 class="font-bold text-slate-800">房間地板</h4>
          <span class="text-[9px] text-slate-400 font-mono mt-0.5 block">ID: {{ selectedFloor.id }}</span>
        </div>

        <!-- 地板材質與配色 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider flex items-center gap-1.5">
            <Paintbrush class="w-3.5 h-3.5" />
            <span>地板鋪面</span>
          </span>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1">地板材質</label>
            <select 
              v-model="selectedFloor.materialId" 
              @change="commitChange"
              class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold cursor-pointer"
            >
              <option value="wood">橡木木地板 (Oak Wood)</option>
              <option value="marble">爵士白大理石 (Marble)</option>
              <option value="tile">白色拋光地磚 (Tile)</option>
            </select>
          </div>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1.5">表面調色</label>
            <div class="grid grid-cols-6 gap-2">
              <button 
                v-for="color in morandiColors" 
                :key="color"
                @click="selectedFloor.color = color; commitChange()"
                class="w-7 h-7 rounded-xl border transition-all cursor-pointer hover:scale-110 flex items-center justify-center"
                :style="{ backgroundColor: color }"
                :class="selectedFloor.color === color ? 'border-rose-400 scale-105 shadow shadow-rose-300/30' : 'border-rose-100'"
              >
                <span v-if="selectedFloor.color === color" class="w-1.5 h-1.5 rounded-full" :class="color === '#FFFDF9' || color === '#FFE4E6' ? 'bg-rose-400' : 'bg-white'"></span>
              </button>

              <div class="relative w-7 h-7 rounded-xl border border-rose-100 overflow-hidden hover:scale-110 transition-transform">
                <input 
                  type="color" 
                  v-model="selectedFloor.color"
                  @change="commitChange"
                  class="absolute inset-0 w-10 h-10 -translate-x-1 -translate-y-1 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= 情況 E: 未選中任何物件 (全域設定) ================= -->
      <div v-else class="flex flex-col gap-4">
        <div class="flex items-center gap-2 bg-rose-50/30 p-3.5 rounded-xl border border-rose-100/60">
          <Settings class="w-4 h-4 text-rose-500" />
          <h4 class="font-bold text-slate-800">房屋全域設定</h4>
        </div>

        <!-- 網格相關 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider">網格與吸附</span>
          
          <div class="flex items-center justify-between py-1">
            <span class="text-slate-600">顯示 2D/3D 網格</span>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" v-model="state.settings.showGridHelper" class="sr-only peer" />
              <div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-400"></div>
            </label>
          </div>

          <div class="flex items-center justify-between py-1">
            <span class="text-slate-600">吸附網格 (Snapping)</span>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" v-model="state.settings.gridSnap" class="sr-only peer" />
              <div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-400"></div>
            </label>
          </div>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1">網格吸附尺寸 (cm)</label>
            <select 
              v-model.number="state.settings.gridSize" 
              class="w-full bg-white border border-rose-100 rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-rose-400 text-xs font-semibold cursor-pointer"
            >
              <option :value="5">5 cm</option>
              <option :value="10">10 cm (標準)</option>
              <option :value="20">20 cm</option>
              <option :value="50">50 cm</option>
            </select>
          </div>
        </div>

        <div class="h-px bg-rose-100 my-1"></div>

        <!-- 場景光源 -->
        <div class="flex flex-col gap-3">
          <span class="text-[10px] text-rose-500 uppercase font-semibold tracking-wider">光影設定</span>
          
          <div>
            <div class="flex justify-between items-center mb-1">
              <label class="text-slate-600">環境光強度</label>
              <span class="font-mono text-slate-700 font-bold">{{ state.settings.ambientIntensity }}</span>
            </div>
            <input 
              type="range" 
              min="0.1" 
              max="1.5" 
              step="0.05"
              v-model.number="state.settings.ambientIntensity" 
              class="w-full accent-rose-400 h-1 bg-rose-100 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div>
            <label class="text-[10px] text-slate-500 block mb-1.5">環境光配色</label>
            <div class="grid grid-cols-6 gap-2">
              <button 
                v-for="color in ['#ffffff', '#fef08a', '#fed7aa', '#bfdbfe', '#e2e8f0']" 
                :key="color"
                @click="state.settings.ambientColor = color"
                class="w-7 h-7 rounded-xl border transition-all cursor-pointer hover:scale-110 flex items-center justify-center"
                :style="{ backgroundColor: color }"
                :class="state.settings.ambientColor === color ? 'border-rose-400 scale-105 shadow shadow-rose-300/30' : 'border-rose-100'"
              >
                <span v-if="state.settings.ambientColor === color" class="w-1 h-1 rounded-full bg-slate-900"></span>
              </button>
            </div>
          </div>
        </div>

        <div class="h-px bg-rose-100 my-1"></div>

        <!-- 設計說明 -->
        <div class="bg-rose-50/20 border border-rose-100/60 p-3.5 rounded-xl flex items-start gap-2.5 leading-relaxed text-slate-500">
          <Info class="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div class="flex flex-col gap-1">
            <span class="font-semibold text-slate-700 text-[10px]">環境配置說明</span>
            <span>點擊 2D 畫布中的任何牆壁、門窗、家具或閉合地板以編輯其屬性。雙相機已啟用 ACES 顏色映射與 PCF 軟陰影，提供溫柔治癒的光影環境。</span>
          </div>
        </div>
      </div>

    </div>
  </aside>
</template>
