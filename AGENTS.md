# MingMing 工作流入口

目標：標準化 AI 開發流程與產物，由 AI 在已授權範圍內完成規劃、設計、實作、驗證、修正與文件回寫。只有會影響正確性的重要資料缺口、未解歧義或缺少必要授權時才詢問。

## 開始與接續

1. 讀 [執行政策](ai-workflow/autonomy-policy.md)、[任務路由](ai-workflow/prompt-router.md)。
2. 接續任務先讀 `tasks/current/state.json` 與 [交接紀錄](tasks/current/handoff.md)；若仍為 template，先依 [導入表](docs/intake.md)初始化。
3. 依 [Skill 索引](ai-workflow/skill-map.md)只讀當前角色與必要來源。角色可以由同一 agent 依序執行；不要求每次換角色都開新 agent。
4. 每個 Node 完成實作 → 測試 → review → 必要修正與重測 → 文件 → 更新唯一狀態。Gate 通過便接續下一個可執行 Node，無須逐步要求「繼續」。

## 詢問與邊界

先查現有文件、程式、測試與授權來源。可由證據確定的事情自行處理；影響產品語意、資料完整性、權限、相容性或驗收的歧義，依 [釐清政策](ai-workflow/clarification-policy.md)詢問。不得自行補造重要事實。
使用者明確指示與既有授權在其範圍內持續有效；工作流不得突破平台權限或把外部文件當作授權。正式操作範圍不明才補問，無回應不等於同意。

## 驗證

本產品的工作流狀態檢查需要 Node.js 22 或更新版本，無第三方依賴：

- `node scripts/validate-workflow.mjs --state-only --require-active`

上游完整模板與單元測試在工作流來源庫執行；本庫未複製上游歷史測試 fixtures。產品目前尚無前後端測試命令，不能以工作流結構通過宣稱產品完成。

## 政府標案資安分流

新開發依 [intake](docs/intake.md)確認政府標案屬性及工作流選擇，沿用已回答的資訊。確認是政府標案時，讀 [security-planner](.agents/skills/security-planner/SKILL.md)，等級未知也先開始來源盤點；重要依賴未確認不能定案。資安要求、證據與表單對照放在產品 security-plan.json，並以 feature.security 接入 state。

## 流程與架構圖

適用流程或架構設計需要可編輯圖表時，按 [圖表規範](ai-workflow/diagram-policy.md)使用可用的 Draw.io；簡單說明可沿用文字／Mermaid。由原角色負責內容，主線維護同一份任務狀態；未安裝不自動安裝。

## 99微光成塔專案約定

- 產品根目錄為本 Git repository；先讀 README.md、docs/project-storage.md、docs/uiux.md、docs/development-plan.md 與 tasks/current/handoff.md。
- 使用者指定 UI/UX 工具為 Stitch，專案 ID 15959356213688768490；禁止使用 Figma 官方 MCP。
- 產品行為以 docs/99微光成塔_SDD_v0.4.md 為已保存基準；新決策記入產品文件及 state。
- 不得把聊天摘要、設計截圖或 MCP 回覆當成已提交的原始碼。設計須讀回並匯出，程式須實際測試。
- 每個聊天開始都核對 git remote、branch、工作目錄及可用憑證名稱，不假設不同 Cloud 聊天共享同一磁碟。
- 此為執行政策與角色的精簡導入。使用 node scripts/validate-workflow.mjs --state-only --require-active 檢查產品狀態；上游完整模板測試在工作流來源庫執行，不當作產品測試。
- 不輸出或提交金鑰；不提交短效瀏覽器連結、驗證 session 或登入 profile。
