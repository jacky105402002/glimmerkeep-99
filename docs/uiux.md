# UI/UX 交接

2026-12-07：已依 [SDD v0.4](99微光成塔_SDD_v0.4.md) 製作 **38 頁完整流程 UI/UX v1 提案**，含七種卡、起點與成果、排程與配置、戰報與塔層、神器、紀錄更正、週回顧、通知／離線／長程結局。

## 開啟與接續

- [單檔可操作原型](../design/uiux/glimmerkeep-uiux.html)：下載後可用瀏覽器開啟，無外部網路依賴。
- [完整設計規格](uiux-specification.md)：流程、例外、SDD 判定、資料草圖、可及性與未定案條目。
- [38 頁圖稿與來源索引](uiux-screens.md)。
- [精選畫面總覽](../design/uiux/screenshots/overview.png)／[全畫面總覽](../design/uiux/screenshots/all-screens.png)。
- [設計 token](../design/uiux/tokens.json)／[原創 icon](../design/uiux/assets/icons/)／[資產 manifest](../design/uiux/manifest.json)。
- [測試結果](../design/uiux/tests/results.json)／[本次交接報告](../tasks/current/reports/uiux-v1/completion.md)。

可操作原型、逐頁 PNG／HTML、原創 SVG 和文件都保存於產品 Git 工作區。操作使用本機範例資料，並非正式產品或已上線功能。

## 與 Stitch 的關係

指定專案：[99微光成塔 PWA 介面](https://stitch.google.com/projects/15959356213688768490)。原七頁存在的證據為使用者截圖與另一聊天的讀回紀錄，見 [儲存盤點](project-storage.md)。

**本次未讀回原始七頁、未寫入 Stitch、未建立新 Stitch 專案。** 本聊天的執行環境缺少 Stitch 憑證及對應網域權限，因此先完成獨立可交接設計包。這不是舊七頁的匯出，也不能宣稱已同步或發布。

恢復可用連線後：先匯出原七頁，保存真實 project／screen ID、HTML、PNG 與雜湊；核對後於同專案新增 v1 畫面；逐頁讀回比對再更新 manifest。未核對前不覆蓋舊七頁。始終不使用 Figma 官方 MCP。

## 完成與未完成

本次完成完整操作流程的設計提案、可操作原型、狀態規格與視覺資產；已跑手機寬度與互動驗證。這不表示 React／Laravel／資料庫／推播／離線事件結算已實作。

依 SDD 保留待試玩決策：回歸反制回復量、護甲與動畫、前三件神器平衡、AI 採樣區間、週批次演出，以及第 4–99 層敵人／卡圖。長程入口與資訊結構已規劃，未假稱 99 張最終美術完成。

尚未推送 GitHub 或發布服務。工作流整體仍在設計準備階段；唯一狀態為 [state.json](../tasks/current/state.json)。
