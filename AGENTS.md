# Chess Master 專案規則

本專案沿用上層共用規範 `../webapp-kit/AGENTS.md`（備援快照見 `docs/WEBAPP-RULES.md`）與 `../webapp-kit/docs/TWO-PLAYER-GAME-SPEC.md`。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區。
- 討論定案、出現隱性技術取捨、解坑或換題時自動記錄至 `docs/KNOWLEDGE.md`；使用者說「`收尾`」時依共用庫標準收尾 SOP 辦理。

## 專案定位與例外

- **產品名稱**：`chess-master`（繁中「西洋棋大師」、英文「Chess Master」）。
- **授權專案例外**：因內建 **Stockfish 19 Lite Single WASM（含 NNUE，`stockfish@19.0.2`）**，本專案採 **GNU GPL-3.0-or-later** 授權（詳見 `LICENSE`、`docs/RIGHTS.md`）。MIT 輕量版為同系列 `../chess`。
- **裝置定位**：全裝置通用，手機與平板直向優先，兼顧電腦寬螢幕。
- **單向同步原則**：共用 UI、規則與 L1–L5 輕量 AI（`ai-lite.js`）以 `../chess` 為主來源，透過 `node tools/sync-ui.mjs` 單向同步至本專案，絕不反向覆蓋 `../chess`；若本專案直接升級了共通規範項目（如 R2 防禦性前端與 Design Tokens），執行 `sync-ui.mjs` 前須先比對差異避免回退。
- **核心設計**：
  - L1–L5 採校準輕量引擎（`ai-lite.js`，零冷啟動）；L6「特級大師」與「◎ 評估」全火力跑 Stockfish 19 Lite WASM。
  - 單檔離線 `offline.html` 內嵌 `window.__CHESS_MASTER_EMBED__`（gzip WASM），免 `SharedArrayBuffer` / COOP / COEP。
  - 木頭落子聲以 Web Audio 短脈衝合成，預設開啟並可在 `?` 偏好設定關閉。

## 常用指令

```powershell
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs tests/chess-master.test.mjs
node tools/preview.mjs
```
