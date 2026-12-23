# Ragna Survivors 繁體中文翻譯

RO 同人網頁遊戲 [Ragna Survivors](https://ragnasurvivors.online/) 的繁體中文翻譯，以油猴（Tampermonkey）userscript 套用。

## 安裝

1. 安裝 [Tampermonkey](https://www.tampermonkey.net/)
2. Tampermonkey 設定裡，Content Script API 選「UserScripts API Dynamic」並儲存（源頭翻譯要用這個；沒改也能翻，只是退回畫面替換，漏翻會比較多）
3. 點這個連結，Tampermonkey 會跳出安裝畫面：https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
4. 進入遊戲重新整理即自動顯示繁體中文，之後更新會自動同步

## 翻譯原則

- 譯名以 RO 台版慣用譯名優先（例：普隆德拉、斐揚、夢羅克、波利、劍士、狂擊）
- 其次參考 [rAthenaCN](https://github.com/rAthenaCN/rAthenaCN) 的譯名，簡體一律轉繁體
- 遊戲本身已有 PT / EN / ES 語言系統，長期目標是請開發者加入 zh-TW 語言檔

## 狀態

- v1.3.5：字典共 37,355 條，涵蓋介面、NPC、職業、技能、怪物、道具、卡片、寵物（含寵物效果）、地圖、wiki 文章與說明文字。腳本為短載入器，每次開啟遊戲從本 repo 抓取 `runtime.js` 與 `dict.json`（SHA-256 驗證，失敗時用本地快取），含動態數字範本比對與 Google 機翻備援。怪物／道具／卡片譯名已比對 rAthena 英文資料庫與台版／簡中名稱校正
- 已知缺口：少數遊戲原創名詞無 RO 對照，靠遊戲內收集逐輪校正
- 左下角「手殘專用」自動移動：可勾選啟用、設定格數與每格毫秒速度，隨便走／繞圈圈兩種模式，以小地圖座標定位範圍，撞到障礙物自動轉向
- 腳本內建未翻譯字串收集：遊戲左下角「下載未翻譯清單」按鈕可匯出新出現的動態文字，補譯後更新字典
- `dict.json` 為合併後的翻譯字典，`manifest.json` 為載入器驗證用清單
- `dict.v2.json` 為 v2 分類字典（en／ui_en／data／items／chars／hardcoded／templates／collected），載入器與舊字典合併使用，v2 載入失敗時只用舊字典

## 說明

本專案為玩家自製翻譯，與遊戲開發者及 Gravity 無關。遊戲文字版權屬原開發者；公開散布前建議先取得開發者同意。
