# 99 微光成塔 · UI/UX Design Atlas v1

依 SDD v0.4 製作，38 頁可操作原型。開啟 `glimmerkeep-uiux.html` 即可離線瀏覽；它包含所有 CSS、JS 與原創 SVG。也可用 `index.html` 搭配同目錄檔案。

桌面左側為完整目錄，頂部可切畫面、情境和手機寬度。手機以頂部選單切畫面。點「重設展示資料」可回到初始範例。URL fragment（例如 `#today`、`#timer`）可直接指定畫面。

## 檔案

- `app.js`、`style.css`、`index.html`：可編輯來源，無框架／CDN／外部網路依賴。
- `glimmerkeep-uiux.html`：自包含單檔原型。
- `exports/`：38 份可獨立閱讀的靜態畫面 HTML；供交接重建，不是 Stitch 原始匯出，不保證平台直接匯入。
- `screenshots/`：逐頁 PNG、專屬例外情境、桌面預覽、精選與全頁總覽。
- `catalog.json`、`tokens.json`、`manifest.json`：畫面來源、設計數值、檔案雜湊。
- `assets/icons/`：32 個原創 SVG icon；`assets/harbor.svg` 為原創燈塔插圖。
- `tests/verify.cjs`：瀏覽器檢查；`tests/results.json` 為本版真實結果。

## 驗證／重建

需 Node.js、Python、Playwright 及 Chromium。這些是驗證工具；使用原型本身不需安裝套件。

```sh
python -m http.server 4173 --bind 127.0.0.1
# 在另一個 terminal，從 repository root 執行：
node design/uiux/tests/verify.cjs
node design/uiux/build.cjs
```

`CHROMIUM_PATH` 可指定已安裝 Chromium；`ATLAS_BASE_URL` 可指定驗證伺服器。此原型不做網路請求，只用 localStorage 儲存展示資料。開本機檔案時，若瀏覽器限制 localStorage，畫面仍可使用但重新開啟可能不保留。

## 邊界

這是設計提案與互動模擬，尚未接入產品後端、真正事件結算、通知權限、Web Push、IndexedDB 或登入。範例時鐘與戰報不是你的實際紀錄；不要在原型輸入真實敏感資料。

尚未同步到 Stitch 專案 15959356213688768490，也未推送 GitHub。既有七頁未被覆蓋。未使用 Figma 官方 MCP。長程 UI 已規劃，第 4–99 層完整敵人和卡圖仍依 SDD 留待試玩後設計。

視覺來源：依使用者截圖的深海藍／港燈金方向重新設計；icon 與 SVG 插圖由本次工作原創，沒有複製第三方 icon 套件或未授權圖片。
