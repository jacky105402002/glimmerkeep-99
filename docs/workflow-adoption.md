# MingMing 導入紀錄

來源：https://github.com/jacky105402002/MingMing-AI-Product-Engineering-Loop
版本：1.1.4；來源 commit：3c2f41d9ef7c94831f1f527b0e559dc7754e8b61。

本次採精簡的專案內導入：ai-workflow、12 角色、兩個 .agents skills、scripts、tasks/templates 與必要指引。
未覆蓋既有 SDD、產品版本或既有任務；原產品僅一份 SDD、無 AGENTS 或 current state。
未把上游歷史發布證據或 template 通過結果冒充產品進度。上游的完整 docs/tests/examples 仍在來源庫；產品執行 --state-only 驗證。

這個聊天已明確讀取 MingMing Skill、自治／路由／狀態／證據／交接與相關角色；後續聊天仍需由產品根目錄的 AGENTS.md 進入，不能保證平台在已開啟的聊天即時重新載入技能。
本次補齊的是工作流入口與產品規劃基線；state 維持 active / draft，沒有宣稱產品 Design Ready、Implementation Ready 或 Done。
模型未另作驗證，因此記 unknown；本回合僅單一 agent 自行檢查，沒有獨立 reviewer。

產品狀態檢查：node scripts/validate-workflow.mjs --state-only --require-active。
上游檔案校驗清單見 workflow-source.json；AGENTS.md 與 tool-map.md 有產品層補充；未隨精簡導入附帶的上游文件引用已改為固定 commit 的 GitHub 連結，customized 欄位逐檔記錄。
