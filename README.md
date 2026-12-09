# 99微光成塔（glimmerkeep-99）

繁體中文、單人、手機優先 PWA。以生活行動卡推進港城燈塔；首輪試玩為 14 天、第 1–3 層。

## 從這裡接續

1. [專案位置與來源盤點](docs/project-storage.md)：GitHub、Cloud、Stitch 與聊天如何對應。
2. [產品 SDD v0.4](docs/99微光成塔_SDD_v0.4.md)：已保存的產品規則。
3. [UI/UX 交接](docs/uiux.md)：38 頁 v1 原型、設計規範、圖稿與 Stitch 待同步事項。
4. [後續開發計畫](docs/development-plan.md)：依賴、交付與驗收；全部為待執行計畫。
5. [唯一任務狀態](tasks/current/state.json)與[交接摘要](tasks/current/handoff.md)。
6. [MingMing 導入紀錄](docs/workflow-adoption.md)與[工作流入口](AGENTS.md)。

## 現況

已依 SDD 製作 [38 頁可操作 UI/UX 原型](design/uiux/glimmerkeep-uiux.html)，含七種卡、完整流程與例外狀態、32 個原創 icon、token、逐頁圖稿與驗證結果。來源在 design/uiux/，規格在 docs/uiux-specification.md。

### MVP UI/UX 與架構設計完成

設計里程碑包含 38 張主頁、21 張例外、一頁式設計規範、可操作原型、舊版七頁封存及 SDD v0.4。首輪產品限 14 天、第 1–3 層，長程畫面為完整設計提案。

- [Doop 畫布](https://doop-web-production.up.railway.app/c/R_-Vp3eBEY)與[逐頁讀回](design/doop/migration.json)
- [使用流程圖](design/doop/architecture/user-flow.png)與[系統邏輯架構圖](design/doop/architecture/system-architecture.png)，HTML 來源與 Frame ID 見[索引](design/doop/architecture/manifest.json)
- [Doop 截圖與驗收紀錄](design/doop/verified-previews.zip)及[逐像素比較](design/doop/renders.json)
- [Stitch 副本](https://stitch.google.com/projects/14577042583003197898)與[舊版七頁索引](design/stitch/legacy-backup/legacy-index.json)

此版本封存設計進度；工程資料模型、API、正式推播、同步及產品試玩依後續開發節點驗收。早期交接文件反映各自產出當時的狀態。

## 已可執行的檢查

```sh
node scripts/validate-workflow.mjs --state-only --require-active
```

這只驗證任務狀態與引用結構。設計原型的驗證及打包方式見 [原型說明](design/uiux/README.md)，不代表正式 PWA 或 API 已完成。
