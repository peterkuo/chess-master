# chess-master 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `chess-master` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行）。跨棋種共通憲法見 `../../webapp-kit/docs/TWO-PLAYER-GAME-SPEC.md` 與 `../../webapp-kit/docs/KNOWLEDGE-TWO-PLAYER.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- 尚未執行 `sync-ui.mjs` 回填輕量版 `../chess`：v004～v006 的多項升級與修繕（R2 規範、SF19 顯形、猜招防洩題＋提示、12 局完整原局、雙欄回合棋譜、預設 Lv.2）係直接套用於 `chess-master`。日後從 `../chess` 執行 `tools/sync-ui.mjs` 前須先比對差異，避免覆蓋回退。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 提供免伺服器、可離線單檔遊玩的 **Stockfish 19 Lite NNUE WASM 特級大師級西洋棋（3400+ ELO）**，完整延續輕量版介面、100 局名局打譜、擺殘局、PGN/FEN 與線上 P2P 對戰體驗。

### 🏛️ 不可動憲法原則
1. **GPL-3.0-or-later 專案例外授權**：因內嵌 Stockfish 19 Lite Single WASM（`stockfish@19.0.2`），整體採 `GPL-3.0-or-later`；與上游 `../chess`（MIT）嚴格維持單向同步（`../chess` → 本專案），絕不反向寫回。
2. **L1–L5 輕量秒回、L6 與評估全火力 Stockfish**：L1–L5 採校準輕量版 `ai-lite.js`（零冷啟動、與輕量版體感一致）；L6「特級大師」與「◎ 評估」100% 跑 Stockfish 19 Lite WASM。
3. **完整功能母版對齊**：遵守 `TWO-PLAYER-GAME-SPEC.md`，絕不省略名局打譜、擺殘局、匯入匯出、對手實力勝率評估、悔棋同意制與獨立分享鍵。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- 「我們提供，使用者可以不用；我們有了不提供，想要的使用者就覺得不貼心。一致的棋類體驗是重要的。」（二人對戰母版原則）
- 「跟電腦對戰無條件可悔棋，跟玩家對戰（含線上 P2P）須經雙方同意方可悔棋。」（悔棋鐵律）

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-24`｜免 COOP/COEP 跑 WASM｜改用單執行緒 `stockfish-19-lite-single.wasm`（內嵌 NNUE），不需 `SharedArrayBuffer`，可直接部署在 GitHub Pages 與 `file://` 離線單檔；代價是不能多執行緒平行搜尋，但單核仍達 3400+ ELO。
- `2026-12-25`｜`history.mjs` 儲存隔離限制｜歷史歸檔建置器 `fixedHTML` 會以正則把 `localStorage.getItem/setItem/removeItem(` 加上版本前綴，且**禁止**出現其他裸 `localStorage` 參考（如 `clear()` 或變數別名）與 `offline.html` 中的 `location.reload`。實作 `try/catch` 包裝與錯誤逃生重整時，必須保留該三種字面呼叫，並以 `window.location.assign(window.location.href)` 取代 `location.reload()`。
- `2026-12-25`｜`offline.html` 體積與內嵌｜`offline.html` 透過 `window.__CHESS_MASTER_EMBED__` 內嵌 gzip 壓縮的 WASM（Base64），靠瀏覽器 `DecompressionStream` 解壓，支援完全斷網 `file://` 啟用特級大師引擎。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜v006 專業信任與體驗修繕（並立案共通提案 `R106`）｜依實測回饋完成五項修正：猜招自動隱藏評估並提供兩段式提示（不灌水純命中率）、12 局截斷經典名局補齊完整歷史原局（100 局引擎驗證）、棋譜改西洋棋標準雙欄回合格式、移除 `3400+ ELO` 改誠實 SF19 全力模式說明（18 語系全補）、首次預設難度改 Lv.2。L1–L5 已於 v003 承繼輕量版校準結果，不重複重校以免分歧。
- `2026-12-25`｜四層規範與 R2 全面升級（v004）｜補齊 `og:type`/`og:title`/`og:description`/`og:url`/`og:image`、Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）、`prefers-reduced-motion`、全域錯誤逃生出口、`schemaVersion: 1` 安全儲存包裝、R053 乾淨網址分享卡 `#shareAppBtn`（優先 `navigator.share`，降級複製 `https://peterkuo.github.io/chess-master/` 並顯示 1.8s Toast）、終局高亮 `#quickShareBtn`、`?` 開說明與 `Esc` 收彈窗、以及 `.github/workflows/verify.yml` ＋ `tools/smoke.mjs`。
- `2026-12-24`｜預覽與快取清單同步｜新增 `ai-lite.js` 時須同步 `tools/preview.mjs` allowlist、`index.html`、`sw.js` 與 `tools/offline.mjs`，避免區網預覽 404 或離線缺檔。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`config.js` 與 `app.js` 變數名不符（P0）｜`config.js` 原宣告 `CHESS_CONFIG`，但 `app.js` 讀取 `ChessConfig`，導致退回預設值（分享網址誤指 `/chess/`、儲存鍵誤用 `chess.*`、預設難度退回 3）。解法：於 `config.js` 正式匯出 `ChessConfig`（含 `id`/`slug`/`publicUrl`/`downloadPrefix`/`levels`/`defaultLevel`），並保留 `CHESS_CONFIG` 別名。
- `2026-12-25`｜`.app-toast` CSS/JS 類別名稱不符＋無淡出動畫｜`app.js` 掛 `.is-anchored` 與 `.show`，`style.css` 卻寫 `.anchored` 與 `.is-open` 且無 `opacity` 轉場，時間亦為 2400ms。解法：統一相容兩種類別、補平滑轉場並改為 1800ms＋序號保護防連按誤關。
- `2026-12-25`｜未定義 `--panel` CSS 變數｜`.pvp-banner` 與 `.pvp-code-input` 引用未定義的 `--panel` 導致背景透明。解法：於 `:root` 補 `--panel: var(--surface)`。
- `2026-12-25`｜跨專案殘留字串與下載檔名｜`versions.js` 舊檔名仍為 `xiangqi-`、`AGENTS.md` 標題仍為 `Xiangqi`、`locales.js` 多語系 `urlConfirmFen`（16 語）與 `pgnGroupDesc`（13 語）仍寫 `Xiangqi`。解法：全數修正為 `chess-master` / Chess。
- `2026-12-25`｜`index.html` 缺 `exportRoomLabel` 與 `qrDialogHint`，且 `#copyFallbackRow` 誤置於 `<dialog>` 外｜原本複製失敗降級列在 `#notationDialog` 開啟時會被 backdrop 遮擋成為 inert 無法複製；已移入 `#notationDialog` 並補齊房間標題與 QR 提示節點。

## 📥 第四層：近期討論收件區（待壓縮）

（目前清空）
