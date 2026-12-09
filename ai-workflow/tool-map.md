# Tool Map

命令必須從專案設定與實際環境查證，不能把下表工具舉例當成已安裝。

| 類型 | 用途 | 適用性 |
|---|---|---|
| git / rg / terminal | 讀取現況、差異、查證與執行 | 按可用性 |
| test runner | AC、負向與回歸驗證 | 每個 Node 必須有實際驗證 |
| lint / type / build | 專案品質檢查 | 依技術棧與變更判定，N/A 記原因 |
| browser / UI testing | UI 狀態、操作、可及性 | 有 UI 影響時 |
| migration / DB tools | 升級、資料驗證與恢復 | 有資料變更時 |

## 工作流來源庫與產品工作目錄

來源庫的完整檢查為 `node scripts/validate-workflow.mjs` 與 `node --test tests/*.test.mjs`，須在固定版本的工作流來源 checkout 執行。
本產品工作目錄使用 `node scripts/validate-workflow.mjs --state-only --require-active`；沒有複製上游歷史測試 fixtures，也沒有產品 UI、資料庫或部署服務測試可宣稱通過。

## 導入專案時替換

React 介面資源選型見 [React 精選資源](frontend-resource-map.md)：按需使用 shadcn/ui、ReUI、Magic UI、React Bits。它們是產品元件候選，不是本工作流 repository 的執行依賴。

記錄每類檢查的實際命令、工作目錄、runtime／lockfile、必要環境、成功條件與 N/A 原因。執行失敗或環境不可用記 blocked／fail，不能用預計命令代替執行結果。不要把 secrets 寫入檔案或 log。

## 可選繪圖工具

需要可編輯流程／架構圖時優先使用可用的 Draw.io MCP，讀 [圖表規範](diagram-policy.md)與 [操作指南](../docs/drawio.md)。本機 drawio-local 是可選檢查助手，不是本 repo 依賴；在產品記錄實際工具版本及操作結果，不複製機器專屬路徑。

## glimmerkeep-99 實際命令與邊界

產品僅導入狀態執行器，使用 `node scripts/validate-workflow.mjs --state-only --require-active`。
目前沒有產品 build/lint/type/E2E 測試指令；不可沿用來源庫的模板驗證當成 PWA 通過。
上游完整測試應在固定來源 commit 的獨立 checkout 執行。Stitch 設計資產尚待從具備權限的聊天匯出。
