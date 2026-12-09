# 99微光成塔 · UIUX v1 · 設計規範

深海藍是港城的背景，港燈金標示當頁主要行動。所有產品文案使用繁體中文。此版依 SDD v0.4 與附件既有的 38 份畫面來源整理。

## 色彩

| Token | 色碼 | 用途 |
| --- | --- | --- |
| `background` | `#0B1C24` | 頁面背景 |
| `surface` | `#132A34` | 卡片底色 |
| `raised` | `#1B3540` | 抬高表面 |
| `border` | `#38505A` | 邊框 |
| `text` | `#F3EEE4` | 主要文字 |
| `textMuted` | `#ACBFC5` | 次要文字 |
| `action` | `#EDC77D` | 主要行動 |
| `onAction` | `#17272D` | 主要按鈕文字 |
| `success` | `#A9D4BB` | 成功 |
| `danger` | `#F4B0A8` | 危險或錯誤 |
| `information` | `#ACCFE4` | 資訊 |
| `focus` | `#65BBE8` | 鍵盤焦點 |

## 字體與字級

| 用途 | 字型堆疊 |
| --- | --- |
| 介面與內文 | Inter, Noto Sans CJK TC, PingFang TC, sans-serif |
| 故事標題 | Noto Serif CJK TC, Georgia, serif |
| 數字 | Georgia, serif |

| 文字 | 字級 px | 行高 px | 字重 |
| --- | ---: | ---: | ---: |
| 頁標 | 27 | 39 | 650 |
| 區塊標題 | 18 | 29 | 650 |
| 內文 | 14 | 24 | 400 |
| 輔助說明 | 12 | 23 | 400 |
| 註記 | 11 | 20 | 400 |

## 版面與操作

間距階梯為 4、8、12、16、24、32 px。頁面內距 22 px，緊湊版 18 px。控制項、卡片、裝置預覽圓角依序為 10、18、28 px。以 390 px 為基準，另檢查 320 與 430 px。320 px 寬的星期選擇折為兩列，長內容垂直捲動。

互動區至少 44 × 44 px，主要按鈕高度至少 48 px。鍵盤焦點外框寬 3 px、位移 3 px。欄位連結標籤，錯誤使用 role=alert，提示使用 aria-live。狀態同時以文字呈現。Toast 過渡 200 ms，裝飾脈動 1400 ms。啟用減少動態效果時，移除過渡與動畫並保留文字結果。

## 共用狀態

| 狀態 | 畫面回饋 | 可做的事 | 不可推論 |
|---|---|---|---|
| 一般 | 最新場次、明確主行動、來源／歸屬日 | 回報、導覽、查看細節 | 不把範例紀錄當本人資料 |
| 載入中 | 骨架與「正在讀取」文字，aria-busy | 等待、返回 | 不先顯示 0 杯或失敗 |
| 空白 | 依今天／卡冊／日誌／回顧等給適當入口 | 建卡、開始行動、誠實留白 | 不製造歷史資料與完成率 |
| 錯誤 | 說明未讀取成功、重試入口 | 重試、回今天 | 不因 API 失敗判未執行 |
| 離線 | 頁首離線提示，核心回報入口可用 | 留下回報、查待同步 | 正式同步完成前不可宣稱伺服器已結算 |
| 提交中 | 即時狀態文字，停用重複提交 | 等待，保留既有內容 | 不自動發兩次獎勵 |
| 停用 | 禁止前置條件未滿操作，文字說明原因 | 修正欄位或完成前步 | 不只變灰而沒有原因 |

## 原創圖示

原圖使用 24 × 24 viewBox、1.6 px 等寬描邊、圓端與圓角接點。裝飾圖示使用 aria-hidden，有意義的插圖提供標籤。下列 SVG 保留附件原始路徑資料。燈塔主插圖另存於 design/uiux/assets/harbor.svg。

### arrow

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>
```

### back

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m5-5-5 5 5 5"/></svg>
```

### bell

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4M12 2v2"/></svg>
```

### book

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/></svg>
```

### cards

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5h12v15H7zM4 16V2h12M10 10l3-2 3 2-3 3-3-3Z"/></svg>
```

### chart

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v18h17M8 17v-5m5 5V8m5 9V4"/></svg>
```

### check

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
```

### clock

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
```

### cloud

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a5 5 0 1 1 1-10 6 6 0 0 1 11 3 4 4 0 0 1-1 7M12 12v9m-3-3 3 3 3-3"/></svg>
```

### cup

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5h11l-1 15H7L6 5Zm11 2h2a3 3 0 0 1-2 6M9 2v1m4-1v1M7 11h9"/></svg>
```

### edit

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16 12-12 4 4L8 20H4v-4Zm10-10 4 4"/></svg>
```

### flag

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V3m0 0h13l-3 4 3 4H5"/></svg>
```

### heart

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6l-8 8Z"/></svg>
```

### info

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11v6m0-10h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
```

### leaf

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c-4-10 2-16 15-15 0 13-6 18-15 15Zm0 0 10-10M3 21l2-2"/></svg>
```

### light

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21h6M10 17v4m4-4v4M9 17h6l-1-9h-4l-1 9ZM8 8h8M9 5h6l-3-3-3 3ZM3 7l3 1m12 0 3-1M3 12l3-1m12 0 3 1"/></svg>
```

### link

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 15 6-6m-6 1 4-4a4 4 0 0 1 6 6l-4 4m0-2-4 4a4 4 0 0 1-6-6l4-4"/></svg>
```

### list

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2M10 6h11M10 12h11M10 18h11"/></svg>
```

### lock

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4M12 14v3"/></svg>
```

### moon

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg>
```

### offline

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 18 18M5 8a13 13 0 0 1 14 0M8 12a7 7 0 0 1 8 0m-6 4a3 3 0 0 1 4 0M12 20h.01"/></svg>
```

### pause

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>
```

### play

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m8 4 12 8-12 8V4Z"/></svg>
```

### plus

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M4 12h16"/></svg>
```

### review

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v17H4zM8 2v4m8-4v4M7 11h3m4 0h3M7 15h3m4 0h3"/></svg>
```

### settings

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-2-5h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3 3-3Z"/></svg>
```

### shield

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/></svg>
```

### spark

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/></svg>
```

### sun

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17m10-10 1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"/></svg>
```

### sword

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4 20 4-4m-3-3 6 6M8 14l9-11h4v4L10 16"/></svg>
```

### tower

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21h14M7 21 9 8h6l2 13M8 8h8V4H8v4Zm4 7v3M10 4V2m4 2V2"/></svg>
```

### undo

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v6h6M4 10a8 8 0 1 1 2 8"/></svg>
```

## 畫面與專屬情境

下表採匯入清單的正式名稱與分組，例外情境沿用其母頁規則。

| 分組 | 畫面 | 專屬情境 |
| --- | --- | --- |
| 01 開始旅程 | UIUX v1 · 01 · 旅程入口 | — |
| 01 開始旅程 | UIUX v1 · 02 · 主修與成果 | — |
| 01 開始旅程 | UIUX v1 · 03 · 記下起點 | — |
| 02 行動與安排 | UIUX v1 · 04 · 行動卡庫 | — |
| 02 行動與安排 | UIUX v1 · 05 · 建立行動卡 | — |
| 02 行動與安排 | UIUX v1 · 06 · 每週排程 | — |
| 02 行動與安排 | UIUX v1 · 07 · 主卡與支援 | 當日已凍結 |
| 03 每日實踐 | UIUX v1 · 08 · 今天 | — |
| 03 每日實踐 | UIUX v1 · 09 · 專注計時 | 上次做到這裡 |
| 03 每日實踐 | UIUX v1 · 10 · 回報這次行動 | — |
| 03 每日實踐 | UIUX v1 · 11 · 準點打卡 | 尚未到時、遲到回報、準時做／晚按、跨午夜窗口 |
| 03 每日實踐 | UIUX v1 · 12 · 額度事件 | 正好 2 杯、已越界 |
| 03 每日實踐 | UIUX v1 · 13 · 額度期末確認 | — |
| 03 每日實踐 | UIUX v1 · 14 · 週主卡結算 | — |
| 03 每日實踐 | UIUX v1 · 15 · 累積份量 | — |
| 03 每日實踐 | UIUX v1 · 16 · 交付成果 | — |
| 03 每日實踐 | UIUX v1 · 17 · 情境替代 | — |
| 03 每日實踐 | UIUX v1 · 18 · 步驟清單 | — |
| 04 紀錄與修正 | UIUX v1 · 19 · 生活紀錄 | — |
| 04 紀錄與修正 | UIUX v1 · 20 · 更正紀錄 | — |
| 04 紀錄與修正 | UIUX v1 · 21 · 更正影響預覽 | — |
| 05 港城與收藏 | UIUX v1 · 22 · 本次戰報 | 核心已暴露、封印已解、零生命後回歸、部分完成 |
| 05 港城與收藏 | UIUX v1 · 23 · 港城燈塔 | 完整 99 層規劃 |
| 05 港城與收藏 | UIUX v1 · 24 · 樓層詳情 | 核心已暴露、封印已解 |
| 05 港城與收藏 | UIUX v1 · 25 · 取得神器 | — |
| 05 港城與收藏 | UIUX v1 · 26 · 神器卡冊 | — |
| 05 港城與收藏 | UIUX v1 · 27 · 神器卡背與裝備 | — |
| 06 真實成長 | UIUX v1 · 28 · 每週回顧 | — |
| 06 真實成長 | UIUX v1 · 29 · 習慣與成果趨勢 | — |
| 06 真實成長 | UIUX v1 · 30 · 成果卡 | 誠實留白 |
| 06 真實成長 | UIUX v1 · 31 · 攻略估時 | 零排程、資料不足 |
| 06 真實成長 | UIUX v1 · 32 · 季度交接 | — |
| 07 手機與可靠性 | UIUX v1 · 33 · 偏好設定 | — |
| 07 手機與可靠性 | UIUX v1 · 34 · 通知設定 | 權限拒絕、裝置不支援 |
| 07 手機與可靠性 | UIUX v1 · 35 · 離線與同步中心 | 需要檢視的衝突 |
| 08 長程與交接 | UIUX v1 · 36 · 14 天試玩回顧 | — |
| 08 長程與交接 | UIUX v1 · 37 · 通關與維持模式 | — |
| 08 長程與交接 | UIUX v1 · 38 · 設計規範與 icon | — |

## 試玩範圍

首輪 14 天涵蓋第 1–3 層與計時、準點、額度三種卡。回歸反制回復量、Boss 護甲與動畫長度、前三件神器平衡、AI 採樣區間、週結算呈現及第 4–99 層的敵招與卡圖，依 SDD 保留待試玩。
