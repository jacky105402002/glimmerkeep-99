# 99 微光成塔 · 九燈初航測試版

第一關可以試玩。進度存在瀏覽器 IndexedDB，尚無會員、伺服器結算與跨裝置同步。請勿填寫敏感資訊。版本以 Git commit 為準。

## 開發與測試

- 需要 Docker Compose。執行 `docker compose up --build -d --wait`，進入 http://127.0.0.1:3099/#nine 。本機預設密碼只供隔離的開發網路，環境變數 GK99_LOCAL_PASSWORD 可在首次建庫前覆寫。不要把本機 Compose 用於公開環境。
- 本機 Postgres 18 使用私有網路及命名磁碟。停止服務執行 `docker compose stop`，磁碟保留。
- 建置時使用 Node 24、React 19、TypeScript、esbuild 與 NestJS。Docker 先驗證前端型別、規則測試和 API 測試，再只封裝執行檔和後端正式依賴。
- 本機回歸測試設定 FRONTEND_BASE_URL=http://127.0.0.1:3099 、CHROMIUM_PATH，使用 Python Playwright 依序執行 frontend/tests/verify_first_light.py 與 frontend/scripts/verify.py。
- 連線 GET /api/health 驗證第一關文案是否可讀，回傳版本和狀態。GET /api/v1/trial/first-light 讀取專屬測試庫 trial_floors。重啟僅建立缺少的表與預設列。未提供玩家寫入介面。

## 測試站

Railway 從 staging/glimmerkeep-99 建置根目錄 Dockerfile。測試站設定 PORT、PGHOST、PGUSER、PGPASSWORD、PGDATABASE=gk99_staging 和 PREVIEW_PASSWORD。僅以內部網路連線獨立 PostgreSQL。測試使用 HTTPS 與瀏覽器 Basic 認證，帳號 tester。密碼透過管理平台提供。禁止放入 Git 或網址。除了健康檢查外均需驗證。請勿同步到正式環境。

部署後以健康檢查回傳版本比對分支提交，確認匿名存取 401、登入後關卡載入、試玩及重新整理可用。失敗時在 Railway 回復上一個正常網站部署，保留遊戲資料庫。舊版 GitHub Pages 獨立運作。
