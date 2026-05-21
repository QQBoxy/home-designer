# Home Designer 實作計畫 (PLAN)

本專案旨在建立一個功能豐富、視覺精美的 **Home Designer (3D 房屋模擬系統)**。使用者可在 2D 俯視視角下繪製牆體、擺放門窗，並一鍵無縫切換至 3D 視角進行家具佈置、調整大小/旋轉、並自訂牆面與地板的材質及油漆顏色。

專案使用 **Vue 3 (TypeScript)** 搭配 **Three.js** 進行 3D 渲染與互動，並使用 **Tailwind CSS v4** 打造具有毛玻璃 (Glassmorphism) 特效的溫馨明亮北歐風格 (Light Nordic Theme) 介面。

---

## 使用者審查要求 (User Review Required)

> [!IMPORTANT]
> 1. **2D/3D 切換架構**：本計畫採用**單一 Three.js Canvas 與 Renderer**。2D 模式使用正交相機 (`OrthographicCamera`) 俯視，並停用旋轉；3D 模式使用透視相機 (`PerspectiveCamera`) 擺設。這樣做能讓 2D 與 3D 之間切換極為流暢，並且家具與牆壁在 2D 模式下可直接進行俯視投影。
> 2. **3D 牆體挖空 (門窗)**：我們不使用效能較差且容易出錯的 CSG (二進位空間分割) 庫，而是使用**多 Mesh 拼接法**。對於有門或窗的牆壁，我們將其拆解為左、右、上、下（僅窗戶有下部牆）多個 sub-meshes 拼接。此方法保證了高渲染效能、UV 貼圖完美，且能 100% 避免因複雜多邊形布林運算導致的崩潰或破面。
> 3. **家具幾何體拼裝**：因為不依賴大型外部 3D 模型載入（避免載入緩慢或斷網問題），我們會使用 Three.js 內建的 `BoxGeometry`、`CylinderGeometry` 等幾何體拼裝出簡約、高品質的 3D 家具（如現代沙發、北歐風桌椅、床鋪、極簡盆栽等），並應用精美的材質（如木紋、布料、皮革、金屬）。

---

## 待解決問題 (Open Questions)

> [!NOTE]
> 1. **導出格式**：除了導出/導入專案的 JSON 檔案外，是否需要支援導出為 glTF 格式供其他 3D 軟體使用？(本計畫目前僅實作 JSON 存取與 PNG 擷圖)
> 2. **牆體厚度與高度預設值**：目前預設牆厚為 `20cm`，牆高為 `280cm`。是否需要提供全域的房屋層高設定？

---

## 預定變更 (Proposed Changes)

我們將在 `/Users/qqboxy/project/home-designer` 下初始化整個 Vue 3 + Vite 專案。

### [Component: 專案基礎建設]

在當前目錄下使用 `create-vite` 初始化專案並安裝套件。

#### [NEW] [package.json](file:///Users/qqboxy/project/home-designer/package.json)
- 配置專案 dependencies：
  - `three`、`lucide-vue-next` (優質圖標庫)
  - devDependencies: `typescript`, `@types/three`, `@tailwindcss/vite`, `tailwindcss`, `vite`, `vue-tsc`

#### [NEW] [vite.config.ts](file:///Users/qqboxy/project/home-designer/vite.config.ts)
- 配置 Vite 以支援 `@tailwindcss/vite` 與 Vue。

#### [NEW] [tsconfig.json](file:///Users/qqboxy/project/home-designer/tsconfig.json)
- 配置 TypeScript 編譯選項，加入 path alias `~/` 指向 `src/`。

---

### [Component: 全域狀態與型別]

#### [NEW] [editor.ts](file:///Users/qqboxy/project/home-designer/src/types/editor.ts)
- 定義牆體 (`WallData`)、家具 (`FurnitureData`)、門窗開口 (`OpeningData`)、相機模式 (`'2D' | '3D' | 'ROAM'`)。
- 定義材質/顏色預設格式。

#### [NEW] [editorState.ts](file:///Users/qqboxy/project/home-designer/src/store/editorState.ts)
- 使用 Vue 3 reactive 儲存狀態：
  - `walls: WallData[]`
  - `furnitures: FurnitureData[]`
  - `openings: OpeningData[]`
  - `selectedId: string | null`
  - `activeMode: '2D' | '3D' | 'ROAM'`
  - `toolState: 'select' | 'wall' | 'door' | 'window'`
- 實作 `undoStack` 與 `redoStack`，記錄狀態歷史以支援 Undo/Redo。

---

### [Component: Three.js 3D 核心引擎]

#### [NEW] [SceneManager.ts](file:///Users/qqboxy/project/home-designer/src/core/SceneManager.ts)
- 初始化 Three.js WebGLRenderer（開啟陰影 ShadowMap）。
- 建立正交相機（2D 模式）與透視相機（3D 模式）。
- 設置光源：環境光 (`AmbientLight`) + 平行光 (`DirectionalLight`，開啟陰影) + 補光。
- 繪製 2D 輔助網格（GridHelper）與 3D 地板。
- 提供 `resize` 與 `tick` 循環。

#### [NEW] [WallBuilder.ts](file:///Users/qqboxy/project/home-designer/src/core/WallBuilder.ts)
- 將 2D 牆面起點與終點，依照厚度與高度，生成 3D Mesh（BoxGeometry）。
- 如果牆體上有門或窗，依比例計算出其位置，分割牆體為多個拼裝 Box，並預留開口。
- 在門窗開口處建立門框/窗框的 3D 表現模型。

#### [NEW] [FurnitureManager.ts](file:///Users/qqboxy/project/home-designer/src/core/FurnitureManager.ts)
- 使用幾何體拼裝，提供不同家具的 Mesh 產生器：
  - `sofa`：主座墊、靠背、雙側扶手、金屬或木質底座。
  - `table`：桌面（圓形或矩形）與四支桌腳。
  - `chair`：坐墊、靠背、椅腳。
  - `bed`：床墊、床頭板、枕頭與棉被。
  - `plant`：花盆與多層葉片幾何體。
  - `light`：吸頂燈或落地燈。
- 整合 Three.js `TransformControls`，支援在選中家具時，在 3D 場景中透過控制軸進行移動與 Y 軸旋轉。

#### [NEW] [TextureManager.ts](file:///Users/qqboxy/project/home-designer/src/core/TextureManager.ts)
- 定義高品質的 `MeshStandardMaterial` 預設：
  - 地板：橡木木地板、灰色大理石、白色磁磚。
  - 牆面：霧面乳膠漆（支援調色）、復古紅磚貼圖、簡約壁紙。
  - 家具：皮革、亞麻布料、拋光金屬、橡木木質。
- 採用 procedural shader 或 canvas 動態生成精美貼圖，確保不需要外部圖檔亦可呈現極佳質感。

---

### [Component: Vue 介面組件]

我們將採用 Tailwind CSS v4 打造溫馨明亮北歐風格的毛玻璃 (Glassmorphism) 介面。

#### [NEW] [App.vue](file:///Users/qqboxy/project/home-designer/src/App.vue)
- 整體版面佈局，整合 Sidebar（左）、Toolbar（頂）、Inspector（右）以及 CanvasContainer（中央）。

#### [NEW] [style.css](file:///Users/qqboxy/project/home-designer/src/style.css)
- 載入 Tailwind v4 並自訂毛玻璃 CSS classes（`.glass-panel`）與流光漸層按鈕樣式。

#### [NEW] [CanvasContainer.vue](file:///Users/qqboxy/project/home-designer/src/components/CanvasContainer.vue)
- 綁定 Three.js Canvas。
- 監聽滑鼠事件：
  - **牆體繪製**：滑鼠點擊開始繪製，拖曳時顯示動態長度標註，再次點擊結束，支援 Snap 對齊。
  - **門窗放置**：在牆體上移動時自動吸附並預覽，點擊確定放置。
  - **選取物件**：點擊家具時選中，並啟用 TransformControls；點擊牆壁或地板時選中，在屬性面板顯示材質與油漆設定。

#### [NEW] [Toolbar.vue](file:///Users/qqboxy/project/home-designer/src/components/Toolbar.vue)
- 提供 2D/3D 切換（帶有精緻的過渡動畫）。
- 撤銷/重做 (Undo/Redo) 按鈕。
- 匯出/匯入 JSON 專案檔。
- 清空畫布按鈕。
- 3D 截圖導出按鈕。

#### [NEW] [Sidebar.vue](file:///Users/qqboxy/project/home-designer/src/components/Sidebar.vue)
- 分類標籤頁切換：
  - **格局規劃**：牆壁繪製工具、門、窗戶。
  - **家具庫**：分類展示沙發、床、桌椅、植物、燈具等，點擊可直接放置到場景中。

#### [NEW] [Inspector.vue](file:///Users/qqboxy/project/home-designer/src/components/Inspector.vue)
- 當選中家具時：調整位置 (X, Z)、旋轉 (Y)、縮放比例、變更材質、變更顏色。
- 當選中牆壁時：調整牆體厚度、高度、材質貼圖、油漆顏色。
- 當選中地板時：變更地板貼圖（木紋、大理石、瓷磚）與縮放比例。
- 未選中任何物件時：顯示場景全域設定（例如：環境光亮度、場景背景配色、地表顏色）。

---

## 驗證計畫 (Verification Plan)

### 自動化測試與檢查
- 執行 `npm run build` 以確保 TypeScript 沒有編譯錯誤，且 Vite 能正確打包。

### 手動測試與操作流程
1. **2D 牆壁繪製測試**：有輔助線和即時長度標記，並支援頂點自動吸附。
2. **門窗放置測試**：移到牆壁上時自動吸附並開洞。
3. **2D/3D 切換測試**：相機平滑過渡，自動切換正交/透視投影。
4. **家具互動測試**：TransformControls 可拖曳與旋轉，並在開啟 Snap 時自動對齊網格。
5. **軟裝與材質測試**：牆壁乳膠漆調色與地板材質即時更新。
6. **存檔與讀檔測試**：JSON 檔案匯出與還原。
7. **擷圖測試**：隱藏輔助網格後的 PNG 擷圖。
