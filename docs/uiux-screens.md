# UI/UX v1 逐頁交接

38 頁均為本次依 SDD 製作的新提案；不是 Stitch 原始匯出。共同狀態見 [完整規格](uiux-specification.md)，專屬情境列於各頁。靜態 HTML 供畫面交接；可操作版本請開 [單檔原型](../design/uiux/glimmerkeep-uiux.html)。

## 01 開始旅程

### 01 · 旅程入口 — welcome

以一件在意的事開始；完整旅程與 14 天試玩範圍分開呈現。

SDD：第 1、8、10 節。入口：原型目錄或 `#welcome`。

[圖稿](../design/uiux/screenshots/welcome.png) · [靜態 HTML](../design/uiux/exports/welcome.html)

### 02 · 主修與成果 — goal

先定義可驗證成果，再安排支持它的行動。

SDD：第 1、7、8 節。入口：原型目錄或 `#goal`。

[圖稿](../design/uiux/screenshots/goal.png) · [靜態 HTML](../design/uiux/exports/goal.html)

### 03 · 記下起點 — baseline

保存已有能力、目前數值與希望的改變，避免把塔層當成事業成果。

SDD：第 7、8 節。入口：原型目錄或 `#baseline`。

[圖稿](../design/uiux/screenshots/baseline.png) · [靜態 HTML](../design/uiux/exports/baseline.html)

## 02 行動與安排

### 04 · 行動卡庫 — cards

七種判定使用獨立操作；日誌卡也能持續記錄。

SDD：第 1、2 節。入口：原型目錄或 `#cards`。

[圖稿](../design/uiux/screenshots/cards.png) · [靜態 HTML](../design/uiux/exports/cards.html)

### 05 · 建立行動卡 — card-create

選擇判定方式後顯示對應設定，不混用準點與實際行為時間。

SDD：第 1、2 節。入口：原型目錄或 `#card-create`。

[圖稿](../design/uiux/screenshots/card-create.png) · [靜態 HTML](../design/uiux/exports/card-create.html)

### 06 · 每週排程 — schedule

時區、固定日、休息與提醒一起設定；修改只影響未來場次。

SDD：第 1、2、9 節。入口：原型目錄或 `#schedule`。

[圖稿](../design/uiux/screenshots/schedule.png) · [靜態 HTML](../design/uiux/exports/schedule.html)

### 07 · 主卡與支援 — loadout

每天一主卡、最多二戰鬥支援，首個排程開始即凍結。

SDD：第 1、3 節。入口：原型目錄或 `#loadout`。

[圖稿](../design/uiux/screenshots/loadout.png) · [靜態 HTML](../design/uiux/exports/loadout.html)

專屬狀態：[當日已凍結](../design/uiux/screenshots/loadout--locked.png)。

## 03 每日實踐

### 08 · 今天 — today

主約定優先，支援與日誌分層。未知不代判失敗。

SDD：第 1、3、9 節。入口：原型目錄或 `#today`。

[圖稿](../design/uiux/screenshots/today.png) · [靜態 HTML](../design/uiux/exports/today.html)

### 09 · 專注計時 — timer

顯示有效累積時間；暫停、保留進度與達標結算是不同動作。

SDD：第 2、3 節。入口：原型目錄或 `#timer`。

[圖稿](../design/uiux/screenshots/timer.png) · [靜態 HTML](../design/uiux/exports/timer.html)

專屬狀態：[上次做到這裡](../design/uiux/screenshots/timer--returning.png)。

### 10 · 回報這次行動 — result

如實回報；部分完成／明確未做／待確認不可混同。

SDD：第 2、3 節。入口：原型目錄或 `#result`。

[圖稿](../design/uiux/screenshots/result.png) · [靜態 HTML](../design/uiux/exports/result.html)

### 11 · 準點打卡 — checkin

目標至 +5 分鐘含首尾；手填時間只補日誌。

SDD：第 2、9、10 節。入口：原型目錄或 `#checkin`。

[圖稿](../design/uiux/screenshots/checkin.png) · [靜態 HTML](../design/uiux/exports/checkin.html)

專屬狀態：[尚未到時](../design/uiux/screenshots/checkin--early.png)、[遲到回報](../design/uiux/screenshots/checkin--late.png)、[準時做／晚按](../design/uiux/screenshots/checkin--backfill.png)、[跨午夜窗口](../design/uiux/screenshots/checkin--midnight.png)。

### 12 · 額度事件 — quota

每次事件出手；額度內 MISS 沒有攻擊或連擊獎勵。

SDD：第 2、10 節。入口：原型目錄或 `#quota`。

[圖稿](../design/uiux/screenshots/quota.png) · [靜態 HTML](../design/uiux/exports/quota.html)

專屬狀態：[正好 2 杯](../design/uiux/screenshots/quota--at-limit.png)、[已越界](../design/uiux/screenshots/quota--breached.png)。

### 13 · 額度期末確認 — quota-close

明確確認總數，包括零；未確認不自動成功。

SDD：第 2、9、10 節。入口：原型目錄或 `#quota-close`。

[圖稿](../design/uiux/screenshots/quota-close.png) · [靜態 HTML](../design/uiux/exports/quota-close.html)

### 14 · 週主卡結算 — weekly

逐日確認且預排的主卡日才可結算；依歸屬日排序且不重領。

SDD：第 2、3、9 節。入口：原型目錄或 `#weekly`。

[圖稿](../design/uiux/screenshots/weekly.png) · [靜態 HTML](../design/uiux/exports/weekly.html)

### 15 · 累積份量 — portion

分次累加，第一次達標結算；後續只進紀錄。

SDD：第 2 節。入口：原型目錄或 `#portion`。

[圖稿](../design/uiux/screenshots/portion.png) · [靜態 HTML](../design/uiux/exports/portion.html)

### 16 · 交付成果 — delivery

以可驗收的具體結果回報，同場一次結算。

SDD：第 2、8 節。入口：原型目錄或 `#delivery`。

[圖稿](../design/uiux/screenshots/delivery.png) · [靜態 HTML](../design/uiux/exports/delivery.html)

### 17 · 情境替代 — substitute

衝動 → 替代 → 回報；未遇觸發略過攻防及連擊。

SDD：第 2、3 節。入口：原型目錄或 `#substitute`。

[圖稿](../design/uiux/screenshots/substitute.png) · [靜態 HTML](../design/uiux/exports/substitute.html)

### 18 · 步驟清單 — checklist

必做步驟全完成才達標，一份清單只算一場。

SDD：第 2 節。入口：原型目錄或 `#checklist`。

[圖稿](../design/uiux/screenshots/checklist.png) · [靜態 HTML](../design/uiux/exports/checklist.html)

## 04 紀錄與修正

### 19 · 生活紀錄 — log

行為時間與操作時間分列，可查離線來源與當場規則。

SDD：第 2、7、9 節。入口：原型目錄或 `#log`。

[圖稿](../design/uiux/screenshots/log.png) · [靜態 HTML](../design/uiux/exports/log.html)

### 20 · 更正紀錄 — correction

先預覽對戰報的影響，再確認更正；不抹去原始事件。

SDD：第 2、5、9 節。入口：原型目錄或 `#correction`。

[圖稿](../design/uiux/screenshots/correction.png) · [靜態 HTML](../design/uiux/exports/correction.html)

### 21 · 更正影響預覽 — correction-review

受影響進度重算，已取得的神器、日期與收藏屬性保留。

SDD：第 3、5、9、10 節。入口：原型目錄或 `#correction-review`。

[圖稿](../design/uiux/screenshots/correction-review.png) · [靜態 HTML](../design/uiux/exports/correction-review.html)

## 05 港城與收藏

### 22 · 本次戰報 — battle

主卡日、傷害、生命與攻擊來源逐項可理解。

SDD：第 3、4 節。入口：原型目錄或 `#battle`。

[圖稿](../design/uiux/screenshots/battle.png) · [靜態 HTML](../design/uiux/exports/battle.html)

專屬狀態：[核心已暴露](../design/uiux/screenshots/battle--exposed.png)、[封印已解](../design/uiux/screenshots/battle--seal-open.png)、[零生命後回歸](../design/uiux/screenshots/battle--zero-hp.png)、[部分完成](../design/uiux/screenshots/battle--partial.png)。

### 23 · 港城燈塔 — tower

首輪第 1–3 層可玩；長程旅程展示，不假稱已解鎖。

SDD：第 3、6、10 節。入口：原型目錄或 `#tower`。

[圖稿](../design/uiux/screenshots/tower.png) · [靜態 HTML](../design/uiux/exports/tower.html)

專屬狀態：[完整 99 層規劃](../design/uiux/screenshots/tower--long-term.png)。

### 24 · 樓層詳情 — floor

Boss 出招與所有主修可行路徑；封印和 HP 各自顯示。

SDD：第 3、4、6 節。入口：原型目錄或 `#floor`。

[圖稿](../design/uiux/screenshots/floor.png) · [靜態 HTML](../design/uiux/exports/floor.html)

專屬狀態：[核心已暴露](../design/uiux/screenshots/floor--exposed.png)、[封印已解](../design/uiux/screenshots/floor--seal-open.png)。

### 25 · 取得神器 — reward

收藏立即生效；整數門檻可見；同層首通只領一次。

SDD：第 5、10 節。入口：原型目錄或 `#reward`。

[圖稿](../design/uiux/screenshots/reward.png) · [靜態 HTML](../design/uiux/exports/reward.html)

### 26 · 神器卡冊 — album

收藏屬性累積，裝備特效僅一張；未知卡不假造完整美術。

SDD：第 5 節。入口：原型目錄或 `#album`。

[圖稿](../design/uiux/screenshots/album.png) · [靜態 HTML](../design/uiux/exports/album.html)

### 27 · 神器卡背與裝備 — artifact

取得故事、固定收藏、配戴特效與下一次傷害預覽。

SDD：第 4、5 節。入口：原型目錄或 `#artifact`。

[圖稿](../design/uiux/screenshots/artifact.png) · [靜態 HTML](../design/uiux/exports/artifact.html)

## 06 真實成長

### 28 · 每週回顧 — review

只問一次重要問題，可選行動或略過，不強迫反思。

SDD：第 7、8、10 節。入口：原型目錄或 `#review`。

[圖稿](../design/uiux/screenshots/review.png) · [靜態 HTML](../design/uiux/exports/review.html)

### 29 · 習慣與成果趨勢 — trends

並列預定、完成、未知與成果原始數據；不保證職涯成果。

SDD：第 4、7 節。入口：原型目錄或 `#trends`。

[圖稿](../design/uiux/screenshots/trends.png) · [靜態 HTML](../design/uiux/exports/trends.html)

### 30 · 成果卡 — outcome

任何一天保存作品、外部回饋與下一個實驗。

SDD：第 7、8 節。入口：原型目錄或 `#outcome`。

[圖稿](../design/uiux/screenshots/outcome.png) · [靜態 HTML](../design/uiux/exports/outcome.html)

專屬狀態：[誠實留白](../design/uiux/screenshots/outcome--no-outcome.png)。

### 31 · 攻略估時 — estimate

預估受完成率影響；單次傷害維持固定配置公式。

SDD：第 4、6 節。入口：原型目錄或 `#estimate`。

[圖稿](../design/uiux/screenshots/estimate.png) · [靜態 HTML](../design/uiux/exports/estimate.html)

專屬狀態：[零排程](../design/uiux/screenshots/estimate--no-schedule.png)、[資料不足](../design/uiux/screenshots/estimate--initial.png)。

### 32 · 季度交接 — season

換方向仍沿用塔層與卡冊，成果留作回顧。

SDD：第 1、7、8 節。入口：原型目錄或 `#season`。

[圖稿](../design/uiux/screenshots/season.png) · [靜態 HTML](../design/uiux/exports/season.html)

## 07 手機與可靠性

### 33 · 偏好設定 — settings

提醒、時區、離線紀錄與生活節奏可調整。

SDD：第 9 節。入口：原型目錄或 `#settings`。

[圖稿](../design/uiux/screenshots/settings.png) · [靜態 HTML](../design/uiux/exports/settings.html)

### 34 · 通知設定 — notifications

使用者主動授權；不支援或拒絕時仍可從今天回報。

SDD：第 9、10 節。入口：原型目錄或 `#notifications`。

[圖稿](../design/uiux/screenshots/notifications.png) · [靜態 HTML](../design/uiux/exports/notifications.html)

專屬狀態：[權限拒絕](../design/uiux/screenshots/notifications--denied.png)、[裝置不支援](../design/uiux/screenshots/notifications--unsupported.png)。

### 35 · 離線與同步中心 — sync

操作時間、同步狀態和去重語意可見；衝突先查看再修正。

SDD：第 2、5、9、10 節。入口：原型目錄或 `#sync`。

[圖稿](../design/uiux/screenshots/sync.png) · [靜態 HTML](../design/uiux/exports/sync.html)

專屬狀態：[需要檢視的衝突](../design/uiux/screenshots/sync--conflict.png)。

## 08 長程與交接

### 36 · 14 天試玩回顧 — trial

看如實回報、回歸、換裝與通知；提早通過第 3 層可繼續記錄。

SDD：第 10 節。入口：原型目錄或 `#trial`。

[圖稿](../design/uiux/screenshots/trial.png) · [靜態 HTML](../design/uiux/exports/trial.html)

### 37 · 通關與維持模式 — ending

835 次以上實踐與作品並列，允許維持或重新登塔。

SDD：第 5、6、8 節。入口：原型目錄或 `#ending`。

[圖稿](../design/uiux/screenshots/ending.png) · [靜態 HTML](../design/uiux/exports/ending.html)

### 38 · 設計規範與 icon — system

色彩、字級、觸控、狀態與原創線條 icon 的共同規格。

SDD：第 1–10 節。入口：原型目錄或 `#system`。

[圖稿](../design/uiux/screenshots/system.png) · [靜態 HTML](../design/uiux/exports/system.html)

## 例外情境的獨立 HTML 來源

接續同步時已從原型擷取 21 個既有情境的獨立 HTML，文字與同環境原型像素核對通過。見 [情境來源索引](../design/stitch/prepared/index.html) 與 [來源對照](../design/stitch/prepared/exceptions-manifest.json)。這些尚未在 Stitch 建立並讀回驗證。
