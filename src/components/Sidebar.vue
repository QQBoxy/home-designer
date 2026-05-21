<script setup lang="ts">
import { ref } from 'vue';
import { state, selectObject } from '../store/editorState';
import { ToolType } from '../types/editor';
import { 
  Home, 
  Armchair, 
  Menu, 
  Construction, 
  Square,
  Sparkles,
  TreePine,
  Lightbulb,
  BedDouble,
  Table,
  Columns,
  Archive,
  Utensils,
  Bath,
  Droplets,
  Shirt,
  ShowerHead,
  Refrigerator,
  Coffee,
  Tv,
  Heart
} from 'lucide-vue-next';

const activeTab = ref<'layout' | 'furniture'>('layout');

// 設定工具類型
function selectTool(tool: ToolType, furnitureType: string | null = null) {
  // 如果是畫牆或擺門窗，且目前是 3D，提示並自動切換到 2D
  if ((tool === 'wall' || tool === 'door' || tool === 'window') && state.activeMode !== '2D') {
    state.activeMode = '2D';
    selectObject(null, null); // 清空選取
  }
  
  state.toolType = tool;
  state.selectedFurnitureType = furnitureType;
}

// 家具庫分類清單
const furnitureList = [
  { type: 'sofa', name: '現代布藝沙發', icon: Armchair, desc: '極簡北歐風三人座沙發' },
  { type: 'table', name: '原木餐桌', icon: Table, desc: '實木長方型六人餐桌' },
  { type: 'chair', name: '簡約靠背椅', icon: Columns, desc: '人體工學金屬椅腳靠背椅' },
  { type: 'bed', name: '豪華雙人床', icon: BedDouble, desc: '舒適透氣雙人獨立筒床鋪' },
  { type: 'cabinet', name: '奶油收納櫃', icon: Archive, desc: '溫柔極簡多功能收納矮櫃' },
  { type: 'kitchen-counter', name: '北歐流理台', icon: Utensils, desc: '廚房洗滌與料理多功能台' },
  { type: 'refrigerator', name: '復古雙門冰箱', icon: Refrigerator, desc: '美式復古圓角雙門冷藏/凍冰箱' },
  { type: 'tv-bench', name: '簡約木質電視櫃', icon: Tv, desc: '北歐實木矮腳電視收納櫃' },
  { type: 'coffee-table', name: '圓形木質茶几', icon: Coffee, desc: '極簡三矮腳客廳圓形茶几' },
  { type: 'vanity-table', name: '法式圓鏡化妝桌', icon: Heart, desc: '法式典雅弧形桌腳化妝桌' },
  { type: 'wardrobe', name: '三門木質大衣櫃', icon: Shirt, desc: '大容量頂天立地臥室衣物櫃' },
  { type: 'bathtub', name: '治癒風浴缸', icon: Bath, desc: '溫馨圓潤防滑獨立式浴缸' },
  { type: 'shower-set', name: '極簡淋浴花灑', icon: ShowerHead, desc: '鉻銀五金冷熱控溫淋浴噴頭' },
  { type: 'bathroom-vanity', name: '大理石紋洗手台', icon: Sparkles, desc: '自帶圓形掛鏡的大理石洗臉池' },
  { type: 'toilet', name: '靜音省水馬桶', icon: Droplets, desc: '陶瓷一體式靜音虹吸馬桶' },
  { type: 'plant', name: '北歐風盆栽', icon: TreePine, desc: '淨化空氣室內大型植物' },
  { type: 'light', name: '現代落地燈', icon: Lightbulb, desc: '簡約溫馨護眼落地燈' },
];
</script>

<template>
  <aside class="w-80 h-[calc(100vh-4rem)] glass-panel border-r border-rose-100 flex flex-col z-10 shrink-0">
    <!-- Tabs 切換 -->
    <div class="flex border-b border-rose-100 p-2 gap-1.5 bg-rose-50/20">
      <button 
        @click="activeTab = 'layout'"
        class="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer"
        :class="activeTab === 'layout' 
          ? 'bg-white border border-rose-100 text-rose-500 shadow-xs' 
          : 'text-slate-500 hover:text-rose-400 hover:bg-rose-50/30'"
      >
        <Construction class="w-4 h-4 text-rose-400" />
        <span>格局規劃</span>
      </button>
      
      <button 
        @click="activeTab = 'furniture'"
        class="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer"
        :class="activeTab === 'furniture' 
          ? 'bg-white border border-rose-100 text-rose-500 shadow-xs' 
          : 'text-slate-500 hover:text-rose-400 hover:bg-rose-50/30'"
      >
        <Sparkles class="w-4 h-4 text-rose-400" />
        <span>家具庫</span>
      </button>
    </div>

    <!-- 內容區域 -->
    <div class="flex-1 overflow-y-auto p-4 custom-scrollbar">
      
      <!-- 1. 格局規劃工具面版 -->
      <div v-if="activeTab === 'layout'" class="flex flex-col gap-4">
        <div>
          <h3 class="text-xs font-bold text-rose-500 uppercase tracking-widest mb-2.5">格局工具 (2D 模式)</h3>
          
          <div class="flex flex-col gap-2">
            <!-- 繪製牆壁 -->
            <button 
              @click="selectTool('wall')"
              class="w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all duration-300 group shadow-xs cursor-pointer"
              :class="state.toolType === 'wall'
                ? 'border-rose-400/60 bg-rose-50/80 text-rose-500 font-bold glow-active' 
                : 'border-rose-100/50 hover:border-rose-200 bg-white/50 text-slate-600 hover:text-rose-500 hover:bg-rose-50/30'"
            >
              <div class="flex items-center gap-3">
                <div class="p-2 rounded-xl bg-rose-50 text-rose-400 group-hover:scale-110 transition-transform">
                  <Square class="w-4 h-4" />
                </div>
                <div class="flex flex-col">
                  <span class="text-xs font-semibold">繪製牆體</span>
                  <span class="text-[10px] text-slate-500 mt-0.5">點擊拖動繪製，自動正交吸附</span>
                </div>
              </div>
              <span v-if="state.toolType === 'wall'" class="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>
            </button>
          </div>
        </div>

        <div class="h-px bg-rose-100 my-1"></div>

        <div>
          <h3 class="text-xs font-bold text-rose-500 uppercase tracking-widest mb-2.5">牆體開口</h3>
          <div class="grid grid-cols-2 gap-2.5">
            <!-- 放置門 -->
            <button 
              @click="selectTool('door')"
              class="flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all duration-300 group cursor-pointer"
              :class="state.toolType === 'door'
                ? 'border-rose-400/60 bg-rose-50/80 text-rose-500 font-bold glow-active' 
                : 'border-rose-100/50 hover:border-rose-200 bg-white/50 text-slate-600 hover:text-rose-500 hover:bg-rose-50/30'"
            >
              <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <!-- 簡易的門圖示 -->
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <span class="text-xs font-semibold">單開門</span>
              <span class="text-[9px] text-slate-500 mt-0.5">自動挖空吸附</span>
            </button>

            <!-- 放置窗 -->
            <button 
              @click="selectTool('window')"
              class="flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all duration-300 group cursor-pointer"
              :class="state.toolType === 'window'
                ? 'border-rose-400/60 bg-rose-50/80 text-rose-500 font-bold glow-active' 
                : 'border-rose-100/50 hover:border-rose-200 bg-white/50 text-slate-600 hover:text-rose-500 hover:bg-rose-50/30'"
            >
              <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <!-- 簡易的窗圖示 -->
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 12h16M12 4v16" />
                </svg>
              </div>
              <span class="text-xs font-semibold">推拉窗</span>
              <span class="text-[9px] text-slate-500 mt-0.5">自動挖空吸附</span>
            </button>
          </div>
        </div>

        <div class="mt-4 p-3 rounded-xl bg-rose-50/30 border border-rose-100/60 text-[10px] text-slate-500 leading-relaxed">
          <span class="text-rose-500 font-bold">提示：</span>
          繪製牆體與放置門窗必須在 <strong>2D格局</strong> 模式下進行。點選工具後，點擊畫布以繪製起點/終點，按 <strong>滑鼠右鍵</strong> 即可退出編輯模式。
        </div>
      </div>

      <!-- 2. 家具庫面版 -->
      <div v-if="activeTab === 'furniture'" class="flex flex-col gap-3">
        <h3 class="text-xs font-bold text-rose-500 uppercase tracking-widest mb-1.5">點選家具以放置</h3>
        
        <div class="flex flex-col gap-2.5">
          <button 
            v-for="item in furnitureList" 
            :key="item.type"
            @click="selectTool('furniture', item.type)"
            class="flex items-center justify-between p-3 rounded-xl border text-left transition-all duration-300 group cursor-pointer"
            :class="(state.toolType === 'furniture' && state.selectedFurnitureType === item.type)
              ? 'border-rose-400/60 bg-rose-50/80 text-rose-500 font-bold glow-active' 
              : 'border-rose-100/50 hover:border-rose-200 bg-white/50 text-slate-600 hover:text-rose-500 hover:bg-rose-50/30'"
          >
            <div class="flex items-center gap-3">
              <div 
                class="w-10 h-10 rounded-lg flex items-center justify-center transition-all group-hover:scale-105"
                :class="(state.toolType === 'furniture' && state.selectedFurnitureType === item.type)
                  ? 'bg-gradient-to-br from-rose-400 to-pink-400 text-white shadow-md shadow-rose-300/30' 
                  : 'bg-rose-50 text-rose-400'"
              >
                <component :is="item.icon" class="w-5 h-5" />
              </div>
              <div class="flex flex-col">
                <span class="text-xs font-semibold">{{ item.name }}</span>
                <span class="text-[10px] text-slate-500 mt-0.5">{{ item.desc }}</span>
              </div>
            </div>
            <span v-if="state.toolType === 'furniture' && state.selectedFurnitureType === item.type" class="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>
          </button>
        </div>

        <div class="mt-4 p-3 rounded-xl bg-rose-50/30 border border-rose-100/60 text-[10px] text-slate-500 leading-relaxed">
          <span class="text-rose-500 font-bold">提示：</span>
          點選上述家具後，移至畫布中任意地板或地面處點擊，即可成功放置該家具。隨後可點擊選取該家具，並在 2D/3D 下直接用滑鼠拖動，或者點選控制軸調整旋轉。
        </div>
      </div>

    </div>
  </aside>
</template>
