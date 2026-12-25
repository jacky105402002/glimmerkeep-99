# 99 微光成塔 · 九燈初航測試版

## 會員旅程

測試站先使用外層 tester 驗證。進入 /#member 後，以測試代號和一組專用密碼註冊，寫下範例目標。請勿填寫個人資料、在其他網站使用的密碼或敏感資訊。帳號與目標存於測試資料庫，限一段進行中的旅程，暫無自助刪除功能。換裝置可用相同會員帳號讀回。登入有效期七天，登出只撤銷本次登入。

### 帳號設定與目標

1. 登入後點「帳號設定」。選「修改密碼」須輸入目前密碼，並重複確認新密碼。變更成功會撤銷所有裝置的登入和舊復原碼。
2. 請在仍能登入時，選「建立復原碼」並驗證目前密碼。一次性復原碼只顯示一次，有效 365 天。自行保存到密碼管理器。重新產生會取代舊碼，勿貼到聊天或提供給他人。
3. 忘記密碼時在登入畫面選「忘記密碼？」，輸入代號、保留的復原碼和新密碼，再重新登入並產生新碼。未預先保存有效復原碼時無法自行重設。這個流程與網站外層 tester 無關。
4. 按「修改目標」可更改同一段旅程的目標文字，保留所有進度。若另一裝置先編輯，請比對草稿與最新版本再決定保留哪一個。台灣時間顯示為 UTC+8，顯示文字不改變原時區或日結。

會員使用伺服器計時，關閉網頁仍計時，休息請先暫停。專注結束後先確認，必要時返回接續。每個當地日期一張學習主卡，跨日未完成的計時沿用原場次。日結後當天可重看結果。所有遊戲數值限測試。/#nine 仍是可快轉、單一瀏覽器 IndexedDB 試玩，進度完全分開。

### 第一章 · 九燈初航

晚鐘守衛、霧港商人、灰燼騎士、潮汐鷺、航圖師、造船匠、長夜守卷人、逆風信使與九燈鹿王依序開放。每次通關當天保留日報，從旅程當地次日進入下一層。各層需要 1、2、3、4、4、4、4、4、4 個達標日。每天一張 25 分鐘學習主卡，部分完成不掉封印。相鄰當地日期達標可累積連擊，強力攻擊也無法跳過封印。

在「燈塔」查看九關、重讀故事。在「神器卡冊」配戴一件已取得的神器，從下一場開始生效。奇數層首通加 1 個攻擊百分點，偶數層首通生命上限加 2。晨鐘的準點支援尚未提供，第五至九件為結算裝飾。第九關首通後保留戰報、初航勳章與可留白的 180 字回信。測試站只填範例，不填個人資料。第十層與終章未開放。

GET /api/v1/journeys/:id/chapter 讀取本人收藏、戰績與回信，PATCH 使用 revision 和 equipped 或 reflection 更新一項。裝備 0 表示卸下，1 至 9 對應首通樓層。衝突請重讀再確認。回信僅在章王首通後可用。

升級保留舊場次、回條及首通，在同一交易將樓層和生命限制放寬至 9 與 32。已有第三層以上進度時不要直接回退到舊版結算器或縮小限制。跨日夾具只供本機 Docker 的新建測試帳號使用。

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

## Railway 部署設定

遊戲程式仍由 GitHub 的 `staging/glimmerkeep-99` 觸發建置。Railway CLI 另行套用 [遊戲服務設定](.railway/railway.ts)，單純推送不會套用 IaC。請保留具名 partial `gk99-web`、環境檢查及 `managed: false`。資料庫、磁碟、環境變數及 Doop 不在管理範圍。舊檔僅存於 `docs/railway-legacy.json` 供稽核。

修改部署設定時使用 Node 22 以上和支援 IaC 的 Railway CLI，在儲存庫根目錄操作。先用 `railway status` 確認連到 doop 的 gk99-staging 和 gk99-web。

1. 執行 `npm ci --prefix .railway --ignore-scripts`，再用 `railway config partials list` 確認只有遊戲服務由此 partial 管理。
2. 執行 `railway config plan --environment gk99-staging --verbose`。若出現非預期變更、刪除、其他服務、磁碟或變數，停止並查明。需要變更時，在已提交設定的乾淨工作目錄以 `railway config plan --environment gk99-staging --out ../gk99.plan` 產生計畫，複核後執行 `railway config apply --plan ../gk99.plan`。計畫留在庫外。過期請重做計畫。
3. 執行 `railway config plan --environment gk99-staging --detailed-exit-code`，無差異時結束碼為 0。確認部署成功、版本及門禁，並檢查 Dockerfile、健康檢查 100 秒和失敗最多重啟 3 次。
4. 若需回復設定，取回上一份已驗證的 IaC 定義，依序預覽和套用。若為程式退版，回復上一個正常部署，再核對版號與門禁。不要清除資料卷或把舊版設定放回根目錄。
