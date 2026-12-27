# 專案交接｜chess-master（西洋棋大師）

> 家族共通規則與踩坑請見 [KNOWLEDGE-TWO-PLAYER.md](../../webapp-kit/docs/KNOWLEDGE-TWO-PLAYER.md) 與 [TWO-PLAYER-GAME-SPEC.md](../../webapp-kit/docs/TWO-PLAYER-GAME-SPEC.md)。

## 目前狀態（v007）
- **授權**：**GNU GPL-3.0-or-later**（專案例外：內建 Stockfish 19 Lite Single WASM，`stockfish@19.0.2`）。
- **正式站**：`https://peterkuo.github.io/chess-master/`（Repo：`peterkuo/chess-master`，分支：`main`）。
- **歷史歸檔**：`history/index.json` 已收錄 `v003`（`ec51cf0`）與 `v001`（`340126e`）。
- **本輪更新（v007｜2026-12-27 Wave 2 棋類修繕：對齊 `TWO-PLAYER-GAME-SPEC.md` v2 ＋ `R163` 護眼配色，完整保留 SF19 WASM 與搜尋參數）**：
  - **修復 `stability-lint` 錯誤與警告（0 error / 0 warn）**：移除原生 `window.prompt()` 改用 `#copyFallbackDialog` `<dialog>`；修復手機直向 `.board-stage { flex: 1 1 0 }` 塌陷／荒原問題改為 `flex: 0 0 auto`；`.menu-stack` 與 `.newgame-opts` 補齊 `grid-template-columns: minmax(0, 1fr)`；一併移除 `index.html` meta description 殘留之 `3400+ ELO`。
  - **手機直向 `390×844` 5 層 Flex 重構**：頂列單行 `44px`、狀態列 `28px`、狀態→棋盤 `4px`、`.board-stage` `flex: 0 0 auto`、`#moveLog` `flex: 1 1 auto`、`#playBar` 鎖定 `50px` 高，預設單人隱藏 `#modeBadge`，手機開評估 **0px** 位移。
  - **`R163` 護眼背景與功能區同步配色**：`?` 偏好設定新增 6 組校準預設色票＋自訂 `<input id="bgColorPicker" type="color">`（WCAG 亮度自動推導功能區與高對比文字／徽章／彈窗），深色微降棋盤亮度 `0.93`，持久化至 `chess-master.prefs`（18 語系 344 keys）。
  - **`v2` 體驗升級**：新增 `#evalBar`（桌機 `10×780px`／手機 `4px` 水平，`0px` 位移）、`#evalBtn.is-thinking` 脈衝圓點與 `evalBasisNote`；猜招 **±3% 好手同認**（`studyGuessGood`）＋ `#shareChallengeCheck`（`#challenge=1` 不破梗分享）；賽後「覆盤找 3 大失誤」（`#reviewStrip`）＋ 本機錯題本 `chess-master.mistakes`（`#studyDialog` `cat_mistakes`）；`#boardSvg` Pointer 拖曳（觸控上偏 `30px`、`1.15x` 放大）；線上認輸加入 **3 秒二次點擊確認**（R099）。
  - **驗收結果（v007）**：重建 `offline.html`；`node --test tools/verify.mjs tests/chess-master.test.mjs` **22/22 PASS**（含 SF19 WASM 與 MultiPV）；`stability-lint chess-master` **0 error / 0 warn**；`stability-smoke chess-master` **8/8 gates PASS**；無頭 Edge CDP（`390×844` 預設/`de`/`ar` RTL、`1280×800`、R163 深茶木/`#112233`、QR `216×216`、`file://` `offline.html`）全數 PASS。
- **前期更新（v006｜依外部實測回饋完成 5 項信任感與體驗修繕）**：
  - **猜招防洩題＋分級提示**：進入猜招自動暫停／隱藏 AI 評估箭頭與勝率並鎖定 `#studyEvalBtn`（退出猜招、從此接手或換局時自動恢復）；猜招面板新增 `#studyHintBtn`（第 1 下標示起點棋子虛線圈、第 2 下顯示正解虛線箭頭），使用提示之步數另計次、不計入純命中率。
  - **12 局經典名局補齊完整歷史原局**：`classics.js` 全部 15 局 `ancient` 經典名局皆達完整歷史終局（如〈世紀之局〉補齊至 82 手 `41...Rc2#` 並標 `mate: true`、卡斯帕羅夫不朽 87 手、卡爾森 vs 阿南德 115 手等），全庫 100 局經 `engine.js` 100% 合法步與將死驗證。
  - **西洋棋標準雙欄回合棋譜**：`describeMoveList()` 帶入 `fullmove`，`#moveLog` 與 `#studyMoves` 改採 `.move-pair` 標準回合雙欄（`1. e4 c5` / `2. Nc3 Nc6`，直向單列橫捲、橫向雙欄表格式），打譜進度改顯示回合數（消除「17 步絕殺顯示 33 步」的困惑）。
  - **修正引擎棋力宣稱（18 語系＋README）**：移除 `3400+ ELO` 說法，改為誠實專業的「Stockfish 19 Lite NNUE 全力模式，實際棋力依裝置效能與思考時間而異」，並同步修正其餘 15 語系 `helpLevels` 誤留之 Pure-JS 敘述。
  - **首次預設難度改為 Lv.2**：`config.js` `defaultLevel` 由 `4` 調為 `2`（新手友善，同時記住使用者上次選擇）。
  - **共通規範提案**：已將上述 5 項沉澱為棋類全面體檢標準，送交 `webapp-kit` 登記提案 **`R106`**（rev 1，回條 `id: 2786`，`proposed`）。
  - **驗收結果（v006）**：重建 `offline.html`；`node --test tools/verify.mjs tests/chess-master.test.mjs` **22/22 PASS**、`stability-lint` **0 error / 0 warn**、`stability-smoke` **5/5 gates PASS**。
- **前期更新（v005｜Wave1-PublicFix 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）**：
  - **P0 名局著法空白與跨棋種殘留修復**：
    - `app.js`：`renderStudyPanel()` 改讀 `info.san` / `info.cap`（及 `studyMoveLabels[studyCursor]?.san`），並將吃子標籤改用 `.cap-tag`，救回全部 100 局名局打譜著法列；`renderMoveLog()` 未來步數改為 `.is-future`；定義 `window.chessCanApplyUpdate` 供 `site.js` 安全更新判斷；清理未接線設定殘留事件。
    - `index.html` + `style.css`：`.piece-tray` 改為 `repeat(6, 1fr)`（橫向 `repeat(3, 1fr)`），托盤按鈕改用純 SVG Staunton 棋子取代系統字元；白方去象棋紅字改用暖木色 `.is-white-side`；`#pvpActivePanel` 補齊 `#pvpActiveRulesBox` 與 `#pvpActiveActionRow` ID；直向 `main` 改 flex column、三個 PvP 橫幅收攏至 `.pvp-banners`（橫向固定於右側第 3 列），徹底消除橫幅擠扁棋盤的破版風險。
  - **P1 Stockfish 19 招牌顯形**：
    - `ai.js`：匯出 `isReady()` 追蹤 WASM 暖機狀態，並在 `evaluateMovesAsync()` 保留 `mate` 必殺步數。
    - `app.js` + `locales.js`：評估暖機顯示 `Loading SF19…` / `SF19 啟動中…`（18 語系全補齊），分析時於 `#statusMeta` 即時顯示 `SF19 d{depth} · +1.4` / `#3`，棋盤膠囊支援必殺步 `#N` 顯示。
  - **P1 80/20 首屏瘦身**：
    - 將低頻 `#language` 下拉移入 `#helpDialog` 偏好設定區，手機 390px 頂欄單行不折行；空局（0 步）時收合 `#moveLog` 把高度還給棋盤；`#quickShareBtn` 分享視窗收斂為 3 個互斥清晰動作（目前局面圖卡／連結／QR 組合卡、複製打譜連結、分享 Chess Master）。
  - **測試與單檔重建**：新增 `tests/chess-master.test.mjs` 針對 `mate` 評分、名局 `info.san`/`info.cap`、`.is-future`、`chessCanApplyUpdate`、`.piece-tray` 6 欄與 `#language` 位置斷言，並重建 `offline.html`。
  - **驗收結果（v005）**：`node --test tools/verify.mjs tests/chess-master.test.mjs` **21/21 PASS**、`stability-lint` **0 error / 0 warn**、`stability-smoke` **5/5 gates PASS**。
- **前期更新（v004｜R2 規範升級、UI 打磨、Bug 修復與 CI）**：
  - **四層知識庫與專案規則**：對齊 `webapp-kit` (`d6540e5`) 四層 `docs/KNOWLEDGE.md` 結構（≤ 150 行），修正 `AGENTS.md` 誤留之 `Xiangqi` 標題與規則。
  - **防禦性前端**：所有 `localStorage` 讀寫改走 `try/catch` 安全包裝（保留 `history.mjs` 隔離相容的字面呼叫）並加上 `schemaVersion: 1`（損毀 JSON 安全降級不白屏）；新增全域 `window.error` / `unhandledrejection` 低調逃生出口 `#errorFallback`（重新載入／重設並重載，使用 `location.assign` 相容離線檢查）；維持零外部執行期 CDN 依賴。
  - **系列一致性與 UI 打磨**：補齊 Design Tokens（`--bg`、`--surface`、`--panel`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）、統一 `:focus-visible`、主要觸控目標 ≥ 44×44px、WCAG AA 對比度（≥ 5.10:1）、`@media (prefers-reduced-motion: reduce)`、hover/active 微回饋；補齊 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`；微互動統一 `?` 開說明、`Esc` 收彈窗/降級列、`Ctrl/⌘+S` 下載離線單檔。
  - **R053 分享升級**：保留頂部獨立彎箭頭 `#quickShareBtn`（≥ 44×44px，終局時低調高亮 `.is-highlight`），於分享視窗新增乾淨網址一鍵分享卡 `#shareAppBtn`（優先 `navigator.share`，降級複製 `https://peterkuo.github.io/chess-master/` 不含私密盤面參數，顯示 1.8s 不擠動版面 Toast，18 語系全翻）。
  - **修復既有 Bug**：
    1. `config.js` 原宣告 `CHESS_CONFIG` 與 `app.js` 讀取的 `ChessConfig` 不符，導致儲存鍵誤用 `chess.*`、分享連結誤指 `/chess/`、預設難度退回 3（已修復並保留別名）。
    2. `.app-toast` CSS/JS 類別不符（`.is-anchored`/`.show` vs `.anchored`/`.is-open`），補平滑轉場與 1800ms 序號防誤關。
    3. `style.css` `--panel` 未定義導致 `.pvp-banner` 與 `.pvp-code-input` 背景透明。
    4. `versions.js` 歷史版本下載檔名誤寫 `xiangqi-`（已改 `chess-master-`）。
    5. `locales.js` `urlConfirmFen`（16 語）與 `pgnGroupDesc`（13 語）殘留 `Xiangqi` 文案。
    6. `index.html` 補齊 `exportRoomLabel`、`qrDialogHint`，並將 `#copyFallbackRow` 移入 `#notationDialog` 避免開啟 modal 時被遮擋成 inert。
  - **GitHub Actions CI**：新增 `.github/workflows/verify.yml`（執行 `tools/verify.mjs` + `tests/chess-master.test.mjs` + `tools/smoke.mjs` + 發布後 Pages 檢查），`tools/preview.mjs` 匯出 `isAllowedPreviewFile` 供 `tools/smoke.mjs` 共用。

## 單向同步機制（嚴禁反向覆蓋 `../chess`）
- 介面、規則與 L1–L5 輕量 AI 統一維護於 `../chess`（MIT），於本專案執行：
```powershell
node tools/sync-ui.mjs
node tools/offline.mjs
node --test tools/verify.mjs tests/chess-master.test.mjs
node tools/preview.mjs
```
- **注意**：本輪 v004 之 R2 升級直接套用於 `chess-master`，下次從 `../chess` 執行 `tools/sync-ui.mjs` 前請先 `git diff` 比對避免覆蓋 `config.js`、`index.html`、`style.css`、`app.js` 與 `locales.js` 的新增項目。

## 已驗收項目（v006）
- 單元與靜態驗證：`node --test tools/verify.mjs tests/chess-master.test.mjs` **22/22 PASS**（含 Stockfish 19 WASM、100 局名局引擎合法步／將死驗證、v006 五項修繕斷言、18 語系、單檔 `offline.html`、歷史歸檔隔離）。
- 靜態與無頭瀏覽器煙霧測試：`stability-lint` **0 error / 0 warn**、`stability-smoke` **5/5 gates PASS**。
- **待實機項目**：iOS Safari / Android Chrome 主畫面安裝更新流程、實體手機震動／音效與 P2P 雙機跨網連線對戰。
- **未動範圍**：依協調指示未更動 `webApps` 公開清單（待協調者批次同步）。
- **下一步建議（v007 候選）**：「你是從哪一步開始輸的？」賽後關鍵失誤覆盤（對局結束後以 SF19 掃描前 3 處最大勝率轉折點，一鍵跳回該局面重挑 AI）。
