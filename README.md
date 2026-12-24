# Ragna Survivors 繁體中文翻譯

RO 同人網頁遊戲 [Ragna Survivors](https://ragnasurvivors.online/) 的繁體中文翻譯，以油猴（Tampermonkey）userscript 套用。作者：米米。

**目前版本：1.3.7.7**

## 安裝

安裝說明網頁（圖文步驟）：https://muse.ai/s/ragna-survivors-fan-ti-zhong-ee48fae6-mxi7au31jixe4/IH4GE5UqEFMzIYqB_sxzwUjicZs1AN0PVj3f6o38X3Q

簡單講：

1. 安裝 [Tampermonkey](https://www.tampermonkey.net/)
2. 建議開啟源頭攔截：Tampermonkey 設定模式改「進階」，內容腳本 API 改「使用者腳本 API 動態」，拉到最下面按儲存。沒開也能用，會自動改走畫面替換翻譯，只是第一次點開可能先閃原文、漏翻較多
3. 點這個連結安裝腳本：https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
4. 開遊戲重新整理，就是繁體中文；之後翻譯更新會自動同步，不用重裝

## 內容

- 介面、NPC、職業、技能、怪物、道具、卡片、寵物、地圖、說明文字全繁體中文
- 譯名以 twRO 台版 RO 為主，卡片名跟怪物名一致，道具、裝備、技能分開對照
- 動態數字、組裝句（掉落來源、套裝、精煉條件等）自動套用
- 遊戲本體 JS（main／atlas／charsheet／account 等）硬編葡文也在載入前源頭攔截翻譯，不只語言檔
- 聊天室玩家獲得公告（卡片、裝備、道具、寵物蛋）葡文名對到 twRO，玩家名字／ID 不翻譯
- 「懶人模式」：自動移動、自動撿物品（藍／黃／灰可勾選）、閃躲紅圈綠圈、優先大寶箱
- 「未翻譯（數字）」（懶人模式左邊）：點一下下載還沒翻到的文字清單並歸 0 重置，回報後補譯

## 檔案

- `ragnasurvivors-zh-tw.user.js`：載入器（安裝這個）
- `runtime.js`：翻譯引擎與懶人模式
- `dict.json`／`dict.v2.json`：翻譯字典
- `manifest.json`：版本與檔案驗證清單

## 1.3.7.7 更新

- 快速檢查（antibot）6 格怪物圖加上英文名標籤：第一排在圖片上方、第二排在下方，粗體明顯、不超過格子寬度；只標名字，不自動作答

## 1.3.7.6 更新

- Double XP Discord 時段改顯示台灣時間（UTC+8）：00:00–02:00、07:00–09:00、12:00–14:00、20:00–22:00

## 1.3.7.5 更新

- Google 翻譯整個撤除：聊天玩家內容維持原文，翻譯全靠字典，不再有機翻開關與外部翻譯請求
- 自動移動優化：90 度牆角脫困、撞牆即時反應
- 卡載入修正：快取優先、載入逾時放寬，沒開 API 動態也能正常進遊戲

## 常見問題

- 卡在載入中：把油猴腳本更新到 1.3.7.7 以上再重新整理（1.3.7.2 起修正字典變大後載入逾時被誤判重載的問題）
- 沒開「使用者腳本 API 動態」：能正常進遊戲，翻譯走畫面替換，第一次點開可能閃原文、組裝句漏翻較多；開了翻譯最完整

## 說明

本專案為玩家自製翻譯，與遊戲開發者及 Gravity 無關。遊戲文字版權屬原開發者。
