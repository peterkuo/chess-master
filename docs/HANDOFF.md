# Handoff — Chess Master (`chess-master`, GPL-3.0-or-later)

## Current State
- Version: `v001` (local only, not yet pushed to GitHub).
- License: **GNU GPL-3.0-or-later** (`LICENSE`) — **exception** to TaiOne's standard MIT projects because of bundled Stockfish 19 Lite Single WASM (`stockfish@19.0.2`).
- One-way UI sync from `../chess`: run `node tools/sync-ui.mjs` followed by `node tools/offline.mjs` whenever `../chess` UI changes. Never copy files back into `../chess`.
- Self-contained `offline.html` embeds `stockfish-19-lite-single.js` and gzipped `stockfish-19-lite-single.wasm` in `window.__CHESS_MASTER_EMBED__` so `Ctrl+S` single-file offline play works on `file://` without `SharedArrayBuffer` or COOP/COEP headers.

## Next Steps
- Run `git & gh` publish when approved by the user, and add to `webApps` catalog if requested.
