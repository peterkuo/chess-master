# 產品評審團審查意見：`chess-master`

> 修繕進度：已於 v005 完成 Top 3 與關鍵 Bug 修繕
> 審閱日期：2026-12-26｜審閱模式：多觀點產品評審團（唯讀審閱，未修改任何程式碼）
> 綜合評分：**78 / 100**（🟡 75-89 堪用待打磨）｜美學 86 · 介面合理性 74 · 極簡 71 · 傳播 82 · 護城河 79
> 一句總評：無印質感與單檔 Stockfish 19 工程力滿點，卻被名局著法空白 Bug、象棋殘留樣式與隱形引擎回饋拖累了第一印象。

---

## 1. 一句總評與五維短評

**總評**：無印紙本美學與「免伺服器單檔跑 Stockfish 19 WASM」的技術底氣極強，但目前**打譜著法列存在實際顯示 Bug、預設體驗沒把 Stockfish 與輕量版拉開差距、且頂欄與匯出彈窗仍帶著從象棋同步過來的冗餘痕跡**，屬於「骨架頂級、細節扣分」的 `78 分` 準精品。

| 審查維度 | 分數 | 一句短評 |
| --- | :---: | --- |
| 🎨 **美學質感** | **86** | 溫潤紙色、純 SVG Staunton 棋子與等寬數字極為耐看；但殘局擺子盤與評估標籤仍殘留象棋「紅方」色碼與 7 欄網格。 |
| 🖐️ **介面合理性** | **74** | 手機拇指區與悔棋同意制紮實，但名局打譜 `#studyMoves` 著法按鈕因欄位名稱不符全數空白，且 PvP 橫幅會撞壞 Grid 列高。 |
| ✂️ **KISS 極簡度** | **71** | 零遮罩首屏即戰值得肯定，但 18 語系下拉長駐頂欄擠成兩行、空局 `#moveLog` 佔高，分享彈窗一次攤開 5 種連結選項。 |
| 🚀 **傳播與分享** | **82** | 乾淨棋盤圖卡、R053 無痕分享鈕與 P2P QR 房號設計到位，惟「分享殘局／複製連結／複製打譜／分享 App」卡片過多易猶豫。 |
| 🛡️ **差異化護城河** | **79** | 單檔 `offline.html` 內嵌 Stockfish 19 NNUE（3400+ ELO）與對手實力勝率建模是真護城河，卻因預設走 L4 輕量版且不顯示深度／分差而被隱形。 |

---

## 2. 七問直擊

### Q1. 賣點是什麼？（誰在什麼情境下最受益？）
- **核心目標族群**：想在手機／電腦隨時**離線或免登入練棋、覆盤、研究名局、或用棋王級引擎檢視自己面對真實對手（L1–L5）時勝率**的西洋棋愛好者與進階棋友。
- **現況盲點**：賣點本來極為清晰——「瀏覽器單檔內建 3400+ ELO 的 Stockfish 19 NNUE＋對標對手實力的勝率評估」。但 `config.js` 將 `defaultLevel` 設為 `4`，而 `ai.js` 的 L1–L5 全數委派給純 JS 的 `ai-lite.js`。換言之，**新玩家打開 Chess Master 玩預設對局，根本沒用到 Stockfish 19**；加上 `◎ 評估` 只顯示百分比（`① 62%`）不顯示深度（`d18`）與引擎評分（`+1.4` / `#3`），導致與輕量版 `chess` 的體感護城河在首屏完全看不出來。

### Q2. 操作方式與介面配置合理、最佳化了嗎？
1. **【嚴重實機 Bug】名局打譜 `#studyMoves` 著法列全部空白**：
   `app.js` 的 `describeMoveList()` 回傳 `{ san, side, cap }`，但 `renderStudyPanel()` 卻讀取 `info.label` 與 `info.captured`（以及 `studyMoveLabels[studyCursor]?.label`）。結果打開 100 局名局時，整個 `#studyMoves` 橫條上的每一顆著法按鈕文字都是空的，吃子標記也完全消失，等於打譜核心導航直接殘廢。
2. **【CSS/JS 脫鉤】歷史步數半透明與觀戰者權限失效**：
   - `renderMoveLog()` 幫未來步數加上 class `future`，但 `style.css` 寫的是 `.move-chip.is-future`，導致回看歷史步數時無法區分已走／未走步驟。
   - `app.js` 在連線對戰中檢查 `el('pvpActiveRulesBox')` 與 `el('pvpActiveActionRow')` 意圖對觀戰者隱藏改規則與認輸按鈕，但 `index.html` 的 `#pvpActivePanel` 根本沒有這兩個 ID。
3. **【排版炸彈】PvP 橫幅會擠歪 CSS Grid**：
   `style.css` 的 `main` 在直向定義了 5 列（`auto auto auto minmax(0, 1fr) auto`），依序對應頂欄、狀態列、`#moveLog`、`.board-stage`、`#playBar`。但當 `#pvpConsentBanner`、`#pvpOppAssistBar` 或 `#pvpDrawResignBar` 解除 `hidden` 時，它會插隊搶走第 4 列的 `minmax(0, 1fr)`，把棋盤擠扁；在橫向桌機版（`grid-template-columns: minmax(0, 1fr) 17rem`）這些橫幅也沒設 `grid-column: 2`，會直接掉到棋盤正下方破版。
4. **【象棋母版殘留】擺殘局與評估選單的視覺錯置**：
   - 西洋棋每方只有 6 種棋子（`K Q R B N P`），但 `style.css` 的 `.piece-tray` 仍寫死 `grid-template-columns: repeat(7, 1fr)`，導致 `#trayBlack` 與 `#trayWhite` 右側永遠空出一格缺口；而且棋盤是精緻 Staunton SVG，托盤卻顯示陽春系統字元 `♔♕♖♗♘♙`。
   - `app.js` 對白方套用 `.is-red` 類別，讓 `#evalSelfSelect` 與 `#trayWhite` 用象棋紅方的 `#b52b27` 顯示白方，對西洋棋玩家非常反直覺。
5. **【引擎黑盒等待與桌機操作缺口】**：
   - 第一次點 `◎ 評估` 或切到 L6 時，瀏覽器需下載／解壓並啟動 Stockfish 19 WASM Blob Worker，且 `ai.js` 已追蹤 `evalDepth` 與 `evalRunning`，`updateStatusAndButtons()` 卻完全沒把「引擎啟動中／分析中 depth 14…」顯示在 `#statusText` 或 `#statusMeta`，點下去會有短暫無回饋錯覺。
   - `#boardSvg` 僅支援點擊走子，桌機滑鼠無法拖曳走子；一般對局模式下按鍵盤 `ArrowLeft` / `ArrowRight` 也無法回看 `#moveLog`（僅 Study 模式支援）；畫面上也缺少累計吃子／子力差（如 `+3`）。

### Q3. KISS 了嗎？最簡了嗎？
- **首屏 80/20 檢視**：棋盤佔據絕對視覺中心、6 顆主操作鍵置底單行、零教學遮罩，底子很克制。但仍有 4 處明顯過載：
  1. **頂欄 `.topbar` 在手機 390px 被迫折行**：左側塞了「標題＋模式膠囊＋版號 by TaiOne」，右側又放「難度＋18 語系選單 `#language`＋分享按鈕＋`?`」。語系切換是一年只改一次的低頻設定（且已有瀏覽器自動偵測），完全不該佔用寶貴的首屏頂欄寬度。
  2. **空局 `#moveLog` 佔空間**：開局 0 步時 `#moveLog` 仍硬佔 `min-height: 30px` 顯示 `No moves yet`，在手機螢幕上白白把棋盤往上推。
  3. **`#notationDialog` 雙重職責過載**：從 `#quickShareBtn` 進來，會看到 5 張功能高度重疊的卡片（`Share endgame`、`QR Code`、`Copy endgame link`、`Copy study link`、`Share Chess Master`）外加 `Snapshot` 切換；從 `Modes → Save / Load notation` 進來，又同時塞了 PGN/FEN 匯出、讀檔、`Copy photo-to-FEN prompt`（工程導向提示詞）和 3 顆匯入按鈕。
  4. **直向評估選單彈跳**：手機開啟 `◎ 評估` 時，`.eval-mini-sel` 才動態在 `#playBar` 下方長出第二列，會擠動棋盤與底部操作區高度。

### Q4. 有達到預期的目標嗎？（對照 README / HANDOFF 宣稱 vs 實際程式）
- **達標項目**：Stockfish 19 Lite Single WASM（含 NNUE）無 COOP/COEP 執行、Base64+gzip 單檔 `offline.html`、`Ctrl/⌘+S` 下載、`schemaVersion: 1` 安全儲存、全域 `#errorFallback`、100 局名局庫、P2P 房號＋觀戰、R053 乾淨分享鈕 `#shareAppBtn` 皆已真實實作並通過自動化測試。
- **明顯落差**：
  1. **打譜體驗與宣稱落差大**：README 主打「100 局引擎驗證名局與殺法打譜」，但 `#studyMoves` 因 `info.label` Bug 導致著法籌碼全空白（建議補強自動化測試直接斷言 `#studyMoves .move-chip` 文字非空）。
  2. **未接線的半成品殘留**：`app.js` 還留著 `startupModeSelect`、`evalToggleBtn`、`evalOpponentPrefSelect`、`saveStartupBtn`、`startupStatus` 的事件綁定，以及 `site.js` 期待的 `window.chessCanApplyUpdate`，但 `index.html` 與 `app.js` 並未實裝對應 UI。
  3. **Stockfish 主角光環沒打亮**：預設 L4 跑純 JS、評估不秀 Depth 與 Centipawn，導致玩家難以感受到跟輕量版的差異。

### Q5. 有更好的做法嗎？（跳脫現狀的結構升級）
1. **讓「Stockfish 19 大師級引擎」在 UI 上顯性化**：
   - `◎ 評估` 進行中於 `#statusMeta` 即時顯示 `SF19 · d16`（或暖機時顯示 `Loading SF19…`），箭頭旁的膠囊在桌機或膠囊內可切換／附註評估值（例如 `① +1.4 · 68%` 或 `#3` 必殺步數），並預設讓「預設難度」或模式說明清楚標註 L1–L5 為「即時體感陪練」、L6 與評估為「Stockfish 19 NNUE 全火力」。
2. **收斂頂欄與分享彈窗心智負擔**：
   - 把 `#language` 移入 `#helpDialog` 的「Preferences」區塊（頂欄只留 `#levelSelect`＋`#quickShareBtn`＋`?`），手機頂欄單行即可容納，釋放給棋盤更多高度。
   - 把 `#notationDialog` 的分享模式收斂成「**分享此局面（圖＋連結／QR）**」、「**複製打譜連結**」、「**推薦 Chess Master（乾淨網址）**」三個明確心智動作，把 FEN/PGN 專業匯出入徹底留在「棋譜匯入／匯出」入口。

---

## 3. 六大評審犀利點評

- **🎨 美學與視覺總監**：暖紙色與純 SVG Staunton 棋子的無印質感非常高雅，數字等寬與去花俏設計是全系列標竿；但殘局擺子盤 `#trayWhite` 還在用系統字元配紅字 `.is-red` 和 7 欄缺角網格，像高級原木家具上貼了一張沒撕乾淨的象棋標籤。
- **🖐️ 互動與介面合理性審查員**：`renderStudyPanel()` 抓 `info.label` 卻讀不到 `info.san` 直接讓 100 局名局的著法條變空白，這是必須立刻修的 P0；另外 PvP 橫幅會搶走 CSS Grid 的 `1fr` 棋盤空間，開桌機連線上線必破版。
- **✂️ 80/20 減法極簡師**：把 18 國語言下拉 `#language` 塞在手機只有 390px 寬的主畫面頂欄，只為了讓用戶一年點不到一次的功能天天跟難度選單搶位置，這完全違反 80/20 原則；空局時的 `#moveLog` 也請在 `moves.length === 0` 時直接收合。
- **🚀 病毒傳播與分享顧問**：去輔助線的 960×960 棋盤分享圖卡加上 `#shareAppBtn` 乾淨推廣連結很聰明，但點一次分享按鈕要面對 5 張長得很像的卡片，普通玩家分不清 `Share endgame` 和 `Copy endgame link` 的差別，猶豫兩秒就會關掉視窗。
- **😈 魔鬼代言人**：你花那麼大功夫把好幾 MB 的 Stockfish 19 WASM 塞進離線單檔，結果預設難度 L4 跑純 JS `ai-lite.js`，開局下十步完全沒碰到 Stockfish，評估結果又不秀深度和 `+1.4` 優勢分——那我為什麼不直接開輕量版 `chess` 就好？
- **🎯 領域／目標族群專家**：純點擊走子在手機很穩，但西洋棋資深玩家在桌機上第一反應就是滑鼠拖曳棋子，而且對局中途看不到雙方已吃子與子力淨差（`+3`），也沒辦法用鍵盤左右鍵覆盤自己剛下完的對局，離真正順手的練棋工具還差最後一哩。

> **⚡ 評審團觀點衝突處**：**減法極簡師**主張把 `#evalSelfSelect`／`#evalOpponentSelect` 也一併收進「？」設定區以換取零抖動介面；但**領域專家**與**魔鬼代言人**反對——認為「動態切換我方假設棋力／對手實力看勝率變化」正是本系列獨門核心賣點，必須留在主操作區就近調整，折衷解法是在直向模式下預留不擠壓棋盤的浮動或固定槽位，而非直接藏進說明彈窗。

---

## 4. 🏆 Top 3 最該改的高槓桿升級建議（按「投入小 × 爽度高」排序）

1. **【P0 修復】一次清光打譜空白與跨棋種殘留 Bug（投入極小，修復核心壞損）**
   - **`app.js`**：`renderStudyPanel()` 改讀 `info.san` 與 `info.cap`（及 `studyMoveLabels[studyCursor]?.san`），救回全部 100 局名局著法列；`renderMoveLog()` 改為 `' is-future'` 並定義 `window.chessCanApplyUpdate`。
   - **`index.html` + `style.css`**：`.piece-tray` 改為 `repeat(6, 1fr)`（橫向 `repeat(3, 1fr)`）、托盤按鈕改用縮圖版 `createPieceSvgGroup` 取代系統字元；把白方 `.is-red` 改為專屬中性/暖木色 `.is-white-side`；補上 `#pvpActiveRulesBox` / `#pvpActiveActionRow` ID，並讓 `#pvpConsentBanner`、`#pvpOppAssistBar`、`#pvpDrawResignBar` 在直向與橫向有獨立安全定位，不搶佔 `.board-stage` 的 `1fr`。
2. **【P1 招牌顯形】讓 Stockfish 19 搜尋狀態、深度與引擎分數看得見（投入小，護城河翻倍）**
   - **`app.js`**：利用已經在追蹤的 `evalRunning` 與 `evalDepth`，在載入 WASM 時於 `#statusMeta` 顯示 `SF19 啟動中…`、分析時即時跳動 `SF19 d16 · 12 moves`，並在評估膠囊（或 `#statusMeta` 首位推薦）補上標準引擎記號（如 `+1.4` 或 `#3` 必殺），讓玩家一眼看出這不是普通 JS 引擎。
3. **【P1 80/20 減法】把 `#language` 收進 `#helpDialog`、收合空 `#moveLog` 並簡化分享卡片（投入小，首屏清爽度大增）**
   - **`index.html` + `app.js`**：將 `#language` 搬進 `#helpDialog` 的「Preferences」列，讓手機頂欄從 2 行變 1 行；`renderMoveLog()` 在 `mode === 'play' && moves.length === 0` 時暫時折疊或極簡提示，把高度還給棋盤；精簡 `#quickShareBtn` 打開的分享卡片文案，讓「分享此局圖卡／複製局面連結／分享 Chess Master」三者語意互斥不打架。

---

## 5. 💎 最值得保留、千萬別改壞的原亮點

- **無印紙本美學與零依賴 SVG 棋盤**：`#f4f1e8` 溫潤底色、`#3d5a4c` 墨綠強調色、自繪 Staunton 向量棋子與 `tabular-nums` 等寬數字，耐看且完全無廉價感。
- **免 COOP/COEP 的單檔 Stockfish 19 WASM 架構**：用 Blob Web Worker + gzip-Base64 內嵌讓 3400+ ELO 引擎在 GitHub Pages 與完全斷網的 `file://` 單檔同時運作，這是極罕見的工程精品。
- **對標對手實力的 MultiPV 評估模型**：`evaluateMovesAsync` 結合 `OPP_MODEL` 根據對手棋力（L1–L5）重算實戰期望勝率，比單純顯示 Stockfish 完美最佳解更貼近真實對弈教學。
- **完整二人對戰母版與防禦性工程紀律**：包含 `schemaVersion: 1` 安全儲存、全域 `#errorFallback` 逃生出口、悔棋雙重同意制、以及直連 PeerJS 的免後端 P2P 連線與觀戰同步。

---

## 6. 📋 給開發窗口的討論起手式（精準改版指令）

> 剛完成 `chess-master`（v004）深度體檢，整體美學與 Stockfish 19 單檔架構極強，但抓出幾個影響核心體驗的實機問題與瘦身機會。建議本輪先不變動棋規與引擎核心，優先討論並排入以下三包修正：
> 1. **立刻修 P0 Bug 與棋盤殘留**：修正 `app.js` `renderStudyPanel()` 讀取 `info.label`/`info.captured` 導致名局 `#studyMoves` 全空白的問題（改讀 `describeMoveList()` 回傳的 `san`/`cap`），同步修 `renderMoveLog()` 的 `.is-future` 類別、`#pvpActivePanel` 觀戰隱藏 ID、`.piece-tray` 改 6 欄配 SVG 棋子與白方去紅字 `.is-red`，並修正 `.pvp-banner` 展開時搶佔 CSS Grid `1fr` 的破版風險（順便在 `tests/chess-master.test.mjs` 補上 `#studyMoves .move-chip` 非空斷言）。
> 2. **打亮 Stockfish 19 差異化**：把 `app.js` 既有卻未渲染的 `evalRunning` / `evalDepth` 與 `ai.js` 的 `cp`/`mate` 評分顯示到 `#statusMeta`（例如 `SF19 · d18 · +1.4` 及首次 WASM 暖機提示），並評估預設難度或介面提示如何讓玩家一開局就知道這是 Stockfish 19 NNUE 版。
> 3. **首屏 80/20 瘦身**：討論是否將低頻的 `#language` 下拉移入 `#helpDialog` 偏好設定區、開局 0 步時收合 `#moveLog`，以及整併 `#quickShareBtn` 彈窗內 5 張過於相似的分享卡片；另外確認 `app.js` 裡幾個未接進 HTML 的設定變數（如 `startupModeSelect`）要接回還是清理。請評估這三項的改動範圍與與 `../chess` 單向同步時的保留策略。
