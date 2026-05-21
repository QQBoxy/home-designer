<script setup lang="ts">
import { ref, computed } from 'vue';
import { 
  state, 
  undo, 
  redo, 
  hasUndo, 
  hasRedo, 
  clearScene, 
  exportJSON, 
  importJSON 
} from '../store/editorState';
import { 
  Box, 
  Square, 
  Eye, 
  Undo, 
  Redo, 
  Download, 
  Upload, 
  Trash2, 
  Camera,
  Layers
} from 'lucide-vue-next';

const emit = defineEmits(['screenshot']);
const fileInput = ref<HTMLInputElement | null>(null);

// 2D/3D/ROAM 切換
function setMode(mode: '2D' | '3D' | 'ROAM') {
  state.activeMode = mode;
  // 切換模式時取消選取，防止輔助器錯位
  state.selectedId = null;
  state.selectedType = null;
}

// 匯入 JSON
function triggerImport() {
  fileInput.value?.click();
}

function handleFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files[0];
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        const success = importJSON(content);
        if (success) {
          alert('匯入設計成功！');
        } else {
          alert('匯入設計失敗，請檢查檔案格式！');
        }
      }
    };
    reader.readAsText(file);
    // 重置 input 值以利連續匯入
    target.value = '';
  }
}

// 匯出 JSON
function handleExport() {
  const jsonStr = exportJSON();
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `home_design_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// 清空畫布
function handleClear() {
  if (confirm('確定要清空當前畫布上所有的牆壁、門窗和家具嗎？此操作可被復原。')) {
    clearScene();
  }
}

// 擷圖
function handleScreenshot() {
  emit('screenshot');
}

const canUndo = computed(() => hasUndo());
const canRedo = computed(() => hasRedo());
</script>

<template>
  <header class="w-full h-16 glass-panel border-b border-rose-100 px-6 flex items-center justify-between z-10">
    <!-- Logo & Title -->
    <div class="flex items-center gap-3">
      <div class="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-400/30">
        <Layers class="w-5 h-5 text-white animate-pulse" />
      </div>
      <div class="flex flex-col">
        <span class="text-sm font-bold tracking-wider bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">HOME DESIGNER</span>
        <span class="text-[10px] text-rose-400 font-bold tracking-widest">3D SIMULATOR</span>
      </div>
    </div>

    <!-- 2D / 3D / ROAM 相機切換 -->
    <div class="flex items-center glass-panel-light p-1 rounded-2xl border border-rose-100/80">
      <button 
        @click="setMode('2D')"
        class="flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer"
        :class="state.activeMode === '2D' 
          ? 'bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-md shadow-rose-300/30' 
          : 'text-slate-500 hover:text-rose-400'"
      >
        <Square class="w-3.5 h-3.5" />
        <span>2D 格局</span>
      </button>

      <button 
        @click="setMode('3D')"
        class="flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer"
        :class="state.activeMode === '3D' 
          ? 'bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-md shadow-rose-300/30' 
          : 'text-slate-500 hover:text-rose-400'"
      >
        <Box class="w-3.5 h-3.5" />
        <span>3D 佈置</span>
      </button>

      <button 
        @click="setMode('ROAM')"
        class="flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer"
        :class="state.activeMode === 'ROAM' 
          ? 'bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-md shadow-rose-300/30' 
          : 'text-slate-500 hover:text-rose-400'"
      >
        <Eye class="w-3.5 h-3.5" />
        <span>第一人稱漫遊</span>
      </button>
    </div>

    <!-- 右側功能：Undo、Redo、匯入匯出、清空、截圖 -->
    <div class="flex items-center gap-2.5">
      <!-- 撤銷與重做 -->
      <div class="flex items-center glass-panel-light p-0.5 rounded-xl border border-rose-100/80">
        <button 
          @click="undo"
          :disabled="!canUndo"
          class="p-2 rounded-lg transition-all text-slate-500 hover:text-rose-400 hover:bg-rose-50/50 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title="撤銷 (Ctrl+Z)"
        >
          <Undo class="w-4 h-4" />
        </button>
        <button 
          @click="redo"
          :disabled="!canRedo"
          class="p-2 rounded-lg transition-all text-slate-500 hover:text-rose-400 hover:bg-rose-50/50 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title="重做 (Ctrl+Y)"
        >
          <Redo class="w-4 h-4" />
        </button>
      </div>

      <div class="w-px h-6 bg-rose-100"></div>

      <!-- 讀取與存檔 -->
      <button 
        @click="triggerImport"
        class="p-2 rounded-xl border border-rose-100 hover:border-rose-200 bg-rose-50/30 text-slate-600 hover:text-rose-700 transition-all text-xs flex items-center gap-1.5 font-medium shadow-xs cursor-pointer"
        title="匯入配置 (JSON)"
      >
        <Upload class="w-4 h-4 text-rose-400" />
        <span>匯入</span>
      </button>
      <input 
        ref="fileInput"
        type="file"
        accept=".json"
        class="hidden"
        @change="handleFileChange"
      />

      <button 
        @click="handleExport"
        class="p-2 rounded-xl border border-rose-100 hover:border-rose-200 bg-rose-50/30 text-slate-600 hover:text-rose-700 transition-all text-xs flex items-center gap-1.5 font-medium shadow-xs cursor-pointer"
        title="匯出配置 (JSON)"
      >
        <Download class="w-4 h-4 text-rose-400" />
        <span>匯出</span>
      </button>

      <div class="w-px h-6 bg-rose-100"></div>

      <!-- 截圖與清空 -->
      <button 
        @click="handleScreenshot"
        class="p-2 rounded-xl border border-rose-200 hover:border-rose-300 bg-rose-50 text-rose-500 hover:text-rose-600 transition-all text-xs flex items-center gap-1.5 font-medium shadow-xs cursor-pointer"
        title="截圖下載 PNG"
      >
        <Camera class="w-4 h-4 text-rose-400" />
        <span>擷圖</span>
      </button>

      <button 
        @click="handleClear"
        class="p-2 rounded-xl border border-red-200 hover:border-red-300 bg-red-50 text-red-500 hover:text-red-600 transition-all text-xs flex items-center gap-1.5 font-medium shadow-xs cursor-pointer"
        title="清空畫布"
      >
        <Trash2 class="w-4 h-4 text-red-400" />
        <span>重置</span>
      </button>
    </div>
  </header>
</template>
