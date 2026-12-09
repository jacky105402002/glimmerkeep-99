# 專案儲存位置與查證紀錄

盤點日期：2026-12-07（Asia/Taipei）。範圍為目前聊天環境、GitHub main 與指定 Stitch 聊天紀錄。

| 層級 | 位置 | 已確認內容／限制 |
|---|---|---|
| 產品 GitHub 庫 | https://github.com/jacky105402002/glimmerkeep-99 | 盤點時 main 為 b9601acbeecaaeb7a82ddd8eecd62621fa41dcb9，唯一檔案為 SDD v0.4 |
| 本聊天 Cloud 工作副本 | /workspace/glimmerkeep-99 | origin 指向上述產品庫；原 work 分支同為 b9601ac；本次整理在 codex/mingming-project-handoff |
| 本聊天測試工具 | /workspace/browserless-check、/workspace/stitch-check | 連線測試，不是產品原始碼，未納入產品庫 |
| Stitch 設計專案 | https://stitch.google.com/projects/15959356213688768490 | 使用者截圖可見七個畫面；另一聊天報告已讀回保存，並非本聊天重新讀取 API 的結果 |
| Stitch 聊天工作副本 | 該聊天的 /workspace/work/stitch/repair | 紀錄包含七頁 HTML、PNG 與 qa.jpg；本聊天沒有此目錄，尚未直接取得檔案 |
| MingMing 工作流來源 | https://github.com/jacky105402002/MingMing-AI-Product-Engineering-Loop | 方法、角色、驗證器；不存本產品的設計成果 |

## 為什麼看不到後續規劃

目前聊天在 Codex 中 projectId 為 null，cwd 為 /workspace；它不是使用者 Windows 本機某個專案資料夾的同步視窗。
GitHub main 的實際檔案樹也只有 SDD，並非介面隱藏了既有 UI/UX 或程式碼。
設計畫面保存在 Stitch，製作暫存檔記錄於另一個 Cloud 聊天；它們沒有自動回寫 glimmerkeep-99。
雲端環境的「發布」是環境配置版本更新；不能視為產品 git commit/push 或 Stitch 資產匯出。
不同 Cloud 聊天即使都顯示 /workspace，也不能只靠相同路徑判定共用同一磁碟。

## 可追溯來源

- 原產品提交：b9601acbeecaaeb7a82ddd8eecd62621fa41dcb9。
- 本聊天：6b1527cf-92a0-83ec-8f02-3a3c37d7308d，標題「驗證 Browserless 並建立 Figma 規範」。
- Stitch 聊天：6b162fe6-8be4-83ec-ae16-b152792890be，工具顯示標題「驗證 Stitch MCP，勿輸出金鑰。讀取專案 https://stitch.google.com/projects…」。
- Stitch 最後修復回合：01a24fde-292c-75c9-9ff3-0debd264a5ad；紀錄顯示 get_project、list_screens、get_screen 與 HTML 比對，最後回覆七頁已保存。
- 使用者後續截圖顯示七頁。未據此推論登入、離線、資料儲存或產品功能已驗收。

## 後續保存規則

產品規格、UI 規格、開發計畫及程式統一回寫此庫；Stitch 保留可編輯畫布，核對後將設計匯出放在 design/stitch/。
每次交接更新 tasks/current/state.json 與 handoff.md，記錄 commit、分支、驗證與尚未推送內容。
GitHub 可提供跨聊天可取得的版本基準；只存在 Cloud 工作目錄的變更不能宣稱已備份到 GitHub，也不在此保證 Cloud 保留期限。
