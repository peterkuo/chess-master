# Xiangqi 專案規則

本專案沿用上層共用規範 `../webapp-kit/AGENTS.md`（備援快照見 `docs/WEBAPP-RULES.md`）。

## 專案定位與例外

- **產品名稱**：`xiangqi`（繁中「象棋」、英文「Xiangqi」）。
- **裝置定位**：一般全裝置，手機與平板直向優先，兼顧電腦寬螢幕。
- **核心設計**：
  - 實體木盤與傳統漢字木棋，無印極簡風格，零外部素材或字型。
  - 悔棋與前進以「完整一輪（玩家 + 電腦）」為步幅；電腦思考中悔棋則中止思考並退回玩家剛走的步。
  - 評估提示預設關閉，開啟後以我方勝率 % 與箭頭顯示前 3 好步，或針對已點選單顆棋子顯示其前幾好步。
  - 棋盤 SVG 內限制選字避免連點反白，其餘文字保持原生可選取與複製。
  - 木頭落子聲以 Web Audio 短脈衝合成，預設開啟並可在 `?` 偏好設定關閉，不使用無聲音訊防休眠。
- **Siri 捷徑（本機階段）**：已備妥 18 語系捷徑說明與 URL 參數啟動；已簽署 `.shortcut` 檔待未來決定上線正式 HTTPS 站時依 R038 產製與驗收。

## 常用指令

```powershell
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs tests/xiangqi.test.mjs
node tools/preview.mjs
```
