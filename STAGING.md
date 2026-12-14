# 99 微光成塔 · 九燈初航測試版

## 會員旅程

測試站先使用外層 tester 驗證。進入 /#member 後，以測試代號和一組專用密碼註冊，寫下範例目標。請勿填寫個人資料、在其他網站使用的密碼或敏感資訊。帳號與目標存於測試資料庫，限一段進行中的旅程，暫無自助刪除功能。換裝置可用相同會員帳號讀回。登入有效期七天，登出只撤銷本次登入。

### 帳號設定與目標

1. 登入後點「帳號設定」。選「修改密碼」須輸入目前密碼，並重複確認新密碼。變更成功會撤銷所有裝置的登入和舊復原碼。
2. 請在仍能登入時，選「建立復原碼」並驗證目前密碼。一次性復原碼只顯示一次，有效 365 天。自行保存到密碼管理器。重新產生會取代舊碼，勿貼到聊天或提供給他人。
3. 忘記密碼時在登入畫面選「忘記密碼？」，輸入代號、保留的復原碼和新密碼，再重新登入並產生新碼。未預先保存有效復原碼時無法自行重設。這個流程與網站外層 tester 無關。
4. 按「修改目標」可更改同一段旅程的目標文字，保留所有進度。若另一裝置先編輯，請比對草稿與最新版本再決定保留哪一個。台灣時間顯示為 UTC+8，顯示文字不改變原時區或日結。

會員使用伺服器計時，關閉網頁仍計時，休息請先暫停。專注結束後先確認，必要時返回接續。每個當地日期一張學習主卡，跨日未完成的計時沿用原場次。日結後當天可重看結果。所有遊戲數值限測試。/#nine 仍是可快轉、單一瀏覽器 IndexedDB 試玩，進度完全分開。

### 第二層 · 霧港商人

晚鐘守衛首通後，旅程時區的下一天進入第二層。可以先把手機放遠或清空桌面，再開始專注。分兩天各完成 25 分鐘即可獲得守夜燈芯，生命上限從 24 升為 26。漏登、部分完成與未確認均保留已解開的封印。第二層首通後保留戰報，第三層和神器配戴尚未開放。

升級將舊場次標為第一層，保留既有時間、回條及首通資料。更新時在同一交易把旅程生命限制從 24 放寬到 26，回退時不要縮回上限或移除樓層，避免影響已有的二層進度。跨日夾具只供本機 Docker 的新建測試帳號使用。

## 開發與測試

- 需要 Docker Compose。執行 `docker compose up --build -d --wait`，進入 http://127.0.0.1:3099/#member 。本機預設密碼只供隔離的開發網路，環境變數 GK99_LOCAL_PASSWORD 可在首次建庫前覆寫。不要把本機 Compose 用於公開環境。
- 本機 Postgres 18 使用私有網路及命名磁碟。停止服務執行 `docker compose stop`，磁碟保留。
- 建置時使用 Node 24、React 19、TypeScript、esbuild 與 NestJS。Docker 先驗證前端型別、規則測試和 API 測試，再只封裝執行檔和後端正式依賴。
- 本機回歸測試設定 FRONTEND_BASE_URL=http://127.0.0.1:3099 、CHROMIUM_PATH，使用 Python Playwright 依序執行 frontend/tests/verify_first_light.py 與 frontend/scripts/verify.py。
- 連線 GET /api/health 驗證第一關文案是否可讀，回傳版本和狀態。GET /api/v1/trial/first-light 讀取專屬測試庫 trial_floors。啟動會新增缺少的會員、旅程、每日場次、事件和首通表。首次更新前請確認資料庫為獨立測試庫。
- /api/v1 下 POST auth/register、auth/login、auth/logout，GET me，POST journeys，GET journeys/:id/today，POST journeys/:id/events。會員寫入使用同源 JSON 與 X-Glimmerkeep: member，登入憑證為 HttpOnly cookie。日報由伺服器依場次與事件版號交易產生，沒有直接提交秒數或上傳快轉存檔的介面。
- 執行 node backend/test/member.integration.mjs 僅連本機 Compose，產生隨機測試帳號並對該批測試場次設定邊界時間。frontend/tests/verify_member.py 使用 Playwright 開啟兩個獨立瀏覽器環境，會建立測試資料。請勿用於正式環境。
- 會員設定 API 包括 POST auth/change-password、auth/recovery-code、auth/reset-password 和 PATCH journeys/:id/goal。目標提交需附目前 goal_revision，多裝置衝突回傳 409。啟動增加 recovery_codes 表、journeys.goal_revision 與 original_goal_hash，不刪除舊資料。只有復原碼摘要與期限寫入資料庫。
- 本機執行 node backend/test/settings.integration.mjs 驗證復原碼輪替、到期、並行及權限。使用 Python Playwright 執行 frontend/tests/verify_settings.py 進行 Chromium 與 WebKit 觸控模擬，需安裝 WebKit。frontend/tests/verify_duration.py 需要約 25 分鐘，關頁後重新登入核對伺服器計時。測試均使用獨立測試帳號，無需提供個人密碼。

## 測試站

Railway 從 staging/glimmerkeep-99 建置根目錄 Dockerfile。測試站設定 PORT、PGHOST、PGUSER、PGPASSWORD、PGDATABASE=gk99_staging 和 PREVIEW_PASSWORD。僅以內部網路連線獨立 PostgreSQL。測試使用 HTTPS 與瀏覽器 Basic 認證，帳號 tester。密碼透過管理平台提供。禁止放入 Git 或網址。除了健康檢查外均需驗證。請勿同步到正式環境。

部署後以健康檢查回傳版本比對分支提交，確認匿名存取 401、登入後關卡載入、試玩及重新整理可用。失敗時在 Railway 回復上一個正常網站部署，保留遊戲資料庫。舊版 GitHub Pages 獨立運作。
