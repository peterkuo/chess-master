'use strict';

// Edition config for Chess Master (GPL-3.0-or-later + Stockfish 19 Lite Single WASM).
const ChessConfig = {
  id: 'chess-master',
  slug: 'chess-master',
  publicUrl: 'https://peterkuo.github.io/chess-master/',
  shortUrlLabel: 'peterkuo.github.io/chess-master',
  storagePrefix: 'chess-master',
  downloadPrefix: 'chess-master',
  engineName: 'Stockfish 19 Lite WASM',
  licenseName: 'GNU GPL-3.0-or-later',
  levels: [1, 2, 3, 4, 5, 6],
  defaultLevel: 4,
  defaultEvalProfile: 'deep'
};
const CHESS_CONFIG = ChessConfig;
