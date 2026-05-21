<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import Toolbar from './components/Toolbar.vue';
import Sidebar from './components/Sidebar.vue';
import CanvasContainer from './components/CanvasContainer.vue';
import Inspector from './components/Inspector.vue';
import { 
  state, 
  undo, 
  redo, 
  deleteWall, 
  deleteOpening, 
  deleteFurniture,
  selectObject
} from './store/editorState';

const canvasRef = ref<InstanceType<typeof CanvasContainer> | null>(null);

// 擷圖下載
function handleScreenshot() {
  if (!canvasRef.value) return;
  const dataUrl = canvasRef.value.takeScreenshot();
  
  if (dataUrl) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `home_design_capture_${Date.now()}.png`;
    a.click();
  }
}

// 註冊全域快捷鍵
function handleKeyDown(e: KeyboardEvent) {
  const isCtrl = e.ctrlKey || e.metaKey;
  
  // 1. ESC 取消當前工具與選取
  if (e.key === 'Escape') {
    state.toolType = 'select';
    state.selectedFurnitureType = null;
    selectObject(null, null);
  }

  // 2. Undo/Redo
  else if (isCtrl && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) {
      redo();
    } else {
      undo();
    }
  }
  else if (isCtrl && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  }

  // 3. 刪除選中物 (Delete 或 Backspace)
  else if (e.key === 'Delete' || e.key === 'Backspace') {
    // 避開正在輸入數值時觸發刪除
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT')) {
      return;
    }

    if (state.selectedId && state.selectedType) {
      e.preventDefault();
      if (state.selectedType === 'furniture') {
        deleteFurniture(state.selectedId);
      } else if (state.selectedType === 'wall') {
        if (confirm('確定要刪除選中的牆壁與牆上的門窗嗎？此操作可被復原。')) {
          deleteWall(state.selectedId);
        }
      } else if (state.selectedType === 'opening') {
        deleteOpening(state.selectedId);
      }
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <div class="h-screen w-screen overflow-hidden flex flex-col bg-[#fdfbf7] text-slate-800 antialiased font-sans">
    
    <!-- 頂部工具列 -->
    <Toolbar @screenshot="handleScreenshot" />

    <!-- 主工作區 -->
    <div class="flex flex-1 h-[calc(100vh-4rem)] overflow-hidden">
      <!-- 左側側邊欄 -->
      <Sidebar />

      <!-- 中央畫布區 -->
      <main class="flex-1 h-full overflow-hidden bg-[#faf6f0] relative">
        <CanvasContainer ref="canvasRef" />
      </main>

      <!-- 右側屬性面板 -->
      <Inspector />
    </div>

  </div>
</template>

<style>
/* 全域微調 */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(251, 113, 133, 0.3);
  border-radius: 99px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(244, 63, 94, 0.6);
}
</style>
