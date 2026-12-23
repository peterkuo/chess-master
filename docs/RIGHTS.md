# 權利與第三方聲明｜chess-master（西洋棋大師）

- **專案授權（專案例外）**：本專案因整合 GPL-3.0 西洋棋引擎 Stockfish 19 Lite Single WASM，整體依 **GNU General Public License v3.0 or later（GPL-3.0-or-later）** 散布，完整條文見根目錄 [LICENSE](../LICENSE)。若需 MIT 授權版本，請改用輕量版 `../chess`。
- **UI 與共用規則層**：單向同步自同層輕量版 `../chess`（原創 MIT 程式碼），依相容條款併入本 GPL-3.0 作品。
- **第三方元件**：
  1. **Stockfish.js 19 Lite Single（`vendor/stockfish/stockfish-19-lite-single.js`, `stockfish-19-lite-single.wasm`）**：來自 npm 套件 `stockfish@19.0.2`（`nmrugg/stockfish.js`，基於官方 Stockfish 19 並內嵌 NNUE 網路 `nn-61e7af4bb97d`），依 **GPL-3.0-or-later** 授權使用，完整來源保留於 `vendor/stockfish/SOURCE.md`。
  2. **`qr.js`**：取自 `@paulmillr/qr` 0.3.0 的 QR 編碼部分，依 **MIT License** 使用（Copyright © 2023 Paul Miller）。
- **TaiOne 筆名商標**：依共用規範 `legal.md` 沿用既有查核紀錄。
- **隱私與統計**：僅在正式站 `https://peterkuo.github.io/chess-master/` 連線開啟時以共用 GoatCounter 統計單純頁面瀏覽，不傳送殘局、棋譜或網址片段。
