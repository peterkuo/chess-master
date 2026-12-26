# Chess Master（西洋棋大師）

> **授權特別聲明（License Notice）**：與 TaiOne 其他 MIT 授權的靜態 Web App 不同，本專案因內建 **Stockfish 19 Lite Single WASM（含 NNUE 神經網路）**，整體依 **GNU General Public License v3.0 or later（GPL-3.0-or-later）** 授權散布（詳見 [LICENSE](./LICENSE) 與 [docs/RIGHTS.md](./docs/RIGHTS.md)）。若您需要 **MIT 授權** 的純 JS 輕量版本，請改用同系列的 [Chess（西洋棋輕量版）](../chess)。

## 特色
- **特級大師級引擎（Stockfish 19 Lite NNUE）**：內建單執行緒 Stockfish 19 Lite NNUE WebAssembly 引擎全力模式（實際棋力依裝置效能與思考時間而異），不需 `SharedArrayBuffer` 或 COOP/COEP 標頭，在手機、平板、桌機與 GitHub Pages 上皆可於背景 Web Worker 順暢運算。
- **六級統一棋力階梯**：前五級（初學入門 ～ 省市強豪）與輕量版名稱一致，第 6 級解鎖全火力 **特級大師（對標人類天花板）**。
- **原生 MultiPV + WDL 勝率評估**：支援快速／深度／全力三檔漸進式分析，支援單子 `searchmoves` 精算與最佳排序呈現。
- **完整沿用輕量版體驗**：100 局引擎驗證名局與殺法打譜（互動式自動應著、從此接手與回打譜）、殘局擺設、PGN/FEN 匯出入、乾淨殘局圖片分享、離線 QR、網址／Siri 捷徑參數，以及 `Ctrl+S` 單檔離線版 `offline.html`。

## 開發與單向同步
```bash
# 從輕量版 ../chess 單向同步共用 UI（絕不反向寫回 ../chess）
node tools/sync-ui.mjs
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs tests/chess-master.test.mjs
```
