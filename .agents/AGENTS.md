# Home Designer (3D 房屋模擬系統) - Agent 開發指南

這是本專案的單一真理來源 (Single Source of Truth)，所有參與開發的 AI 助理均須遵循此文件。

## 1. 專案概述
本專案為一個功能豐富且視覺精美的 3D 房屋設計工具 (Home Designer)。使用者可以在 2D 俯視視角下繪製牆壁與門窗，系統會自動偵測閉合空間以生成地板。使用者亦可一鍵無縫切換到 3D 視角進行家具擺設、調整比例與旋轉，並更換牆面與地板的程序生成材質（無外部圖片依賴）。

## 2. 技術棧
- **前端框架**：Vue 3 (Composition API, TypeScript)
- **3D 引擎**：Three.js
- **樣式庫**：Tailwind CSS v4 (明亮北歐風格，毛玻璃 Glassmorphism 風格)
- **專案建置**：Vite

## 3. 核心模組架構
- **`src/types/editor.ts`**：定義專案的所有型別資料。
- **`src/store/editorState.ts`**：管理全域的響應式狀態、歷史紀錄快照 (Undo/Redo) 以及**自動計算封閉房間地板的 Planar Face Traversal 最小環搜尋演算法**。
- **`src/core/SceneManager.ts`**：初始化 Three.js 場景、燈光、地面、背景，並管理 2D 正交/3D 透視相機與其 smoothstep 視角轉場動畫。
- **`src/core/WallBuilder.ts`**：實現**水平多 Mesh 拼接挖空演算法 (Segmented Segment Assembly)**，在牆面上精準挖出門窗孔洞並建立框體，完全避開 CSG 庫的不穩定性與效能問題。
- **`src/core/TextureManager.ts`**：使用 HTML5 Canvas 於 runtime 動態渲染木紋、大理石紋、地磚、紅磚及乳膠漆凹凸貼圖，並提供高品質 `MeshStandardMaterial`。
- **`src/core/FurnitureManager.ts`**：使用 Three.js 原生幾何體拼裝精美 Low-Poly 家具（如北歐風沙發、餐桌、餐椅、雙人床、植栽及落地燈），並整合 `TransformControls`。
- **`src/components/CanvasContainer.vue`**：滑鼠事件處理中心（畫牆、開口吸附、TransformControls 互斥控制與 Canvas 擷圖導出）。
- **`src/components/Toolbar.vue`**、`Sidebar.vue`、`Inspector.vue`：UI 組件，用於呈現工具列、家具庫與屬性調整面板。

## 4. 關鍵演算法說明
- **牆體挖空**：將一面牆切分為數個垂直段，避開 CSG，將門窗區域分開為上中下或上下 sub-meshes 進行渲染。
- **封閉空間識別**：收集所有牆體端點，進行極角排序，追蹤有向弧並使用鞋帶公式計算面積以判斷內側房間，為每個內側多邊形產生一個 `Floor` 物件。

## 5. 開發與提交規範
- **繁體中文**：所有與使用者的互動、日誌以及說明文件必須使用繁體中文。
- **編譯檢查**：在每次修改代碼後，必須執行 `npm run build` 以確保專案沒有 TypeScript 編譯錯誤或 Vite 打包錯誤。
- **UI 美感**：維持溫馨明亮北歐風格 (Light Nordic Theme) 的高級毛玻璃視覺質感，避免 placeholder 與簡陋配色。
