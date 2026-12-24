// Synced from ../chess/ai.js for calibrated L1-L5 (L6 & Evaluate use Stockfish 19 WASM in ai.js).
'use strict';

// Pure-JS 6-level Chess AI + Progressive Multi-Move Evaluation (MIT, by TaiOne).
// Designed to share the exact ChessAI API contract with chess-master (Stockfish 19 WASM).
const ChessAILite = (() => {
  const E = typeof ChessEngine !== 'undefined' ? ChessEngine : require('./engine.js');
  const MATE_SCORE = 29000;
  const INF = 32000;

  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Classic Piece-Square Tables (from White's perspective, row 0 = rank 8 .. row 7 = rank 1)
  const PST_P = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    12, 12, 22, 32, 32, 22, 12, 12,
     6,  6, 12, 26, 26, 12,  6,  6,
     0,  0,  4, 22, 22,  4,  0,  0,
     5, -4, -8,  0,  0, -8, -4,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ];
  const PST_N = [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  2,  2,  0,-20,-40,
   -30,  2, 12, 16, 16, 12,  2,-30,
   -30,  5, 16, 22, 22, 16,  5,-30,
   -30,  2, 16, 22, 22, 16,  2,-30,
   -30,  5, 12, 16, 16, 12,  5,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50
  ];
  const PST_B = [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  2,  0,  0,  0,  0,  2,-10,
   -10,  4,  8, 10, 10,  8,  4,-10,
   -10,  6,  8, 12, 12,  8,  6,-10,
   -10,  2, 10, 12, 12, 10,  2,-10,
   -10, 10, 10, 10, 10, 10, 10,-10,
   -10,  6,  0,  0,  0,  0,  6,-10,
   -20,-10,-10,-10,-10,-10,-10,-20
  ];
  const PST_R = [
     0,  0,  2,  4,  4,  2,  0,  0,
     6, 12, 12, 12, 12, 12, 12,  6,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  2,  8,  8,  2,  0,  0
  ];
  const PST_Q = [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5,  5,  5,  5,  0,-10,
    -5,  0,  5,  5,  5,  5,  0, -5,
     0,  0,  5,  5,  5,  5,  0, -5,
   -10,  5,  5,  5,  5,  5,  0,-10,
   -10,  0,  5,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20
  ];
  const PST_K_MG = [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    20, 20,  0,  0,  0,  0, 20, 20,
    20, 32, 10,  0,  0, 10, 32, 20
  ];
  const PST_K_EG = [
   -50,-30,-20,-20,-20,-20,-30,-50,
   -30,-10,  0,  0,  0,  0,-10,-30,
   -20,  0, 15, 20, 20, 15,  0,-20,
   -20,  0, 20, 28, 28, 20,  0,-20,
   -20,  0, 20, 28, 28, 20,  0,-20,
   -20,  0, 15, 20, 20, 15,  0,-20,
   -30,-10,  0,  0,  0,  0,-10,-30,
   -50,-30,-20,-20,-20,-20,-30,-50
  ];

  const PST = { p: PST_P, n: PST_N, b: PST_B, r: PST_R, q: PST_Q };

  function flipSq(sq) {
    return ((7 - (sq >> 3)) << 3) | (sq & 7);
  }

  function evaluate(st) {
    const b = st.board;
    let mg = 0, eg = 0, phase = 0;
    let wBishops = 0, bBishops = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq];
      if (!p) continue;
      const white = E.isWhite(p);
      const t = p.toLowerCase();
      const psq = white ? sq : flipSq(sq);
      const sign = white ? 1 : -1;
      if (t === 'k') {
        mg += sign * PST_K_MG[psq];
        eg += sign * PST_K_EG[psq];
      } else {
        const v = VAL[t] + PST[t][psq];
        mg += sign * v;
        eg += sign * v;
        if (t === 'n' || t === 'b') phase += 1;
        else if (t === 'r') phase += 2;
        else if (t === 'q') phase += 4;
        if (t === 'b') { if (white) wBishops++; else bBishops++; }
      }
    }
    if (wBishops >= 2) { mg += 32; eg += 42; }
    if (bBishops >= 2) { mg -= 32; eg -= 42; }
    const pClamped = Math.min(24, phase);
    const score = Math.round((mg * pClamped + eg * (24 - pClamped)) / 24);
    return st.turn === 'w' ? score : -score;
  }

  function scoreToWinPct(cp) {
    if (cp >= MATE_SCORE - 500) return 99;
    if (cp <= -MATE_SCORE + 500) return 1;
    const pct = Math.round(100 / (1 + Math.exp(-cp / 260)));
    return Math.max(1, Math.min(99, pct));
  }

  const LEVELS = {
    1: { maxDepth: 2, qMaxPly: 6,  maxNodes: 2000,   timeMs: 90,  jitter: 140 },
    2: { maxDepth: 2, qMaxPly: 10, maxNodes: 3500,   timeMs: 130, jitter: 55 },
    3: { maxDepth: 3, qMaxPly: 12, maxNodes: 6000,   timeMs: 190, jitter: 20 },
    4: { maxDepth: 3, qMaxPly: 8,  maxNodes: 7500,   timeMs: 240, jitter: 0 },
    5: { maxDepth: 4, qMaxPly: 14, maxNodes: 26000,  timeMs: 350, jitter: 0 },
    6: { maxDepth: 6, qMaxPly: 14, maxNodes: 115000, timeMs: 940, jitter: 0 }
  };

  const EVAL_PROFILES = {
    fast: { maxDepth: 4, timeMs: 600 },
    deep: { maxDepth: 6, timeMs: 2100 },
    ultra: { maxDepth: 8, timeMs: 5500 }
  };

  // Compact opening book (position FEN prefix -> UCI moves)
  const BOOK = {
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -': ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
    'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq': ['e7e5', 'c7c5', 'e7e6', 'c7c6'],
    'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq': ['d7d5', 'g8f6', 'e7e6'],
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3', 'f1c4', 'b1c3'],
    'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3', 'b1c3', 'c2c3']
  };

  function bookMove(st) {
    const fen4 = E.stateToFen(st).split(' ').slice(0, 3).join(' ');
    const list = BOOK[fen4] || BOOK[fen4 + ' -'];
    if (!list) return null;
    const pick = list[Math.floor(Math.random() * list.length)];
    return E.uciToMove(st, pick);
  }

  function orderMoves(moves, ttMoveUci, killers, history) {
    const n = moves.length;
    if (n <= 1) return moves;
    const k0 = killers ? killers[0] : '';
    const k1 = killers ? killers[1] : '';
    const scored = new Array(n);
    for (let i = 0; i < n; i++) {
      const m = moves[i];
      const u = (ttMoveUci || k0 || k1 || history.size) ? E.moveToUci(m) : '';
      let s = 0;
      if (u && u === ttMoveUci) s = 100000;
      else {
        if (m.captured) s += 10000 + (VAL[m.captured.toLowerCase()] || 100) * 10 - (VAL[m.piece.toLowerCase()] || 100);
        if (m.promo) s += 8000 + (VAL[m.promo] || 0);
        if (u && (u === k0 || u === k1)) s += 4000;
        if (u && history.size) s += (history.get(u) || 0);
      }
      scored[i] = { m, s };
    }
    scored.sort((a, b) => b.s - a.s);
    for (let i = 0; i < n; i++) moves[i] = scored[i].m;
    return moves;
  }

  function makeSearcher(deadline, signal, opts = {}) {
    const tt = new Map();
    const killers = Array.from({ length: 32 }, () => ['', '']);
    const history = new Map();
    const maxNodes = opts.maxNodes || 0;
    const qMaxPly = opts.qMaxPly != null ? opts.qMaxPly : 14;
    let nodes = 0;
    let stopped = false;

    function checkStop() {
      if (maxNodes > 0 && nodes >= maxNodes) {
        stopped = true;
        return true;
      }
      if ((nodes & 1023) === 0) {
        if ((signal && signal.aborted) || Date.now() >= deadline) stopped = true;
      }
      return stopped;
    }

    function quiesce(st, alpha, beta, ply) {
      nodes++;
      if (checkStop()) return 0;
      const inCheck = E.isInCheck(st.board, st.turn);
      if (!inCheck) {
        const stand = evaluate(st);
        if (stand >= beta) return beta;
        if (stand > alpha) alpha = stand;
        if (ply >= qMaxPly) return alpha;
      }
      const moves = E.generateLegalMoves(st, !inCheck);
      if (inCheck && moves.length === 0) return -MATE_SCORE + ply;
      orderMoves(moves, '', null, history);
      for (const m of moves) {
        const prev = E.applyMoveInPlace(st, m);
        const sc = -quiesce(st, -beta, -alpha, ply + 1);
        E.undoMoveInPlace(st, m, prev);
        if (stopped) return 0;
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }

    function negamax(st, depth, alpha, beta, ply) {
      nodes++;
      if (checkStop()) return 0;
      const inCheck = E.isInCheck(st.board, st.turn);
      if (depth <= 0 && !inCheck) return quiesce(st, alpha, beta, ply);

      const key = E.positionKey(st);
      const origAlpha = alpha;
      const hit = tt.get(key);
      if (hit && hit.depth >= depth) {
        if (hit.flag === 0) return hit.score;
        if (hit.flag === 1 && hit.score > alpha) alpha = hit.score;
        else if (hit.flag === 2 && hit.score < beta) beta = hit.score;
        if (alpha >= beta) return hit.score;
      }

      const moves = E.generateLegalMoves(st);
      if (moves.length === 0) return inCheck ? (-MATE_SCORE + ply) : 0;
      if (st.halfmove >= 100 || E.hasInsufficientMaterial(st.board)) return 0;

      orderMoves(moves, hit ? hit.best : '', killers[ply], history);
      let bestScore = -INF;
      let bestUci = E.moveToUci(moves[0]);
      const ext = inCheck ? 1 : 0;

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const prev = E.applyMoveInPlace(st, m);
        let sc;
        if (i === 0) {
          sc = -negamax(st, depth - 1 + ext, -beta, -alpha, ply + 1);
        } else {
          // LMR for quiet late moves at ply >= 2
          const reduce = (depth >= 3 && ply >= 2 && i >= 4 && !m.captured && !m.promo && !inCheck) ? 1 : 0;
          sc = -negamax(st, depth - 1 - reduce + ext, -alpha - 1, -alpha, ply + 1);
          if (!stopped && sc > alpha && (sc < beta || reduce > 0)) {
            sc = -negamax(st, depth - 1 + ext, -beta, -alpha, ply + 1);
          }
        }
        E.undoMoveInPlace(st, m, prev);
        if (stopped) return 0;

        if (sc > bestScore) {
          bestScore = sc;
          bestUci = E.moveToUci(m);
        }
        if (sc > alpha) {
          alpha = sc;
          if (!m.captured && !m.promo) {
            history.set(bestUci, (history.get(bestUci) || 0) + depth * depth);
          }
        }
        if (alpha >= beta) {
          if (!m.captured && !m.promo && killers[ply]) {
            killers[ply][1] = killers[ply][0];
            killers[ply][0] = E.moveToUci(m);
          }
          break;
        }
      }

      if (tt.size > 60000) tt.clear();
      const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
      tt.set(key, { depth, score: bestScore, flag, best: bestUci });
      return bestScore;
    }

    return {
      negamax,
      isStopped: () => stopped,
      nodes: () => nodes
    };
  }

  async function chooseMoveAsync(state, level = 3, opts = {}) {
    const startMs = Date.now();
    const cfg = LEVELS[level] || LEVELS[3];
    const timeBudget = opts.timeMs || cfg.timeMs;
    const signal = opts.signal || null;
    const st = E.cloneState(state);
    const legal = E.generateLegalMoves(st);
    if (legal.length === 0) return null;
    if (legal.length === 1) return { move: legal[0], score: 0, depth: 1, elapsedMs: 1 };

    // Use opening book on levels 3+ for instant varied openings
    if (level >= 3 && st.fullmove <= 6) {
      const bm = bookMove(st);
      if (bm) return { move: bm, score: 15, depth: 1, elapsedMs: Date.now() - startMs };
    }

    const deadline = startMs + timeBudget;
    const searcher = makeSearcher(deadline, signal, {
      maxNodes: opts.timeMs ? 0 : (cfg.maxNodes || 0),
      qMaxPly: cfg.qMaxPly
    });
    let bestMove = legal[0];
    let bestScore = -INF;
    let completedDepth = 1;
    let scoredMoves = legal.map(m => ({ move: m, score: 0 }));

    for (let depth = 1; depth <= cfg.maxDepth; depth++) {
      if (signal && signal.aborted) break;
      const iterScored = [];
      let alpha = -INF;
      const jitter = cfg.jitter || 0;
      for (const entry of scoredMoves) {
        const m = entry.move;
        const prev = E.applyMoveInPlace(st, m);
        const rootBeta = jitter > 0 ? Math.min(INF, -(alpha - jitter - 1)) : -alpha;
        const sc = -searcher.negamax(st, depth - 1, -INF, rootBeta, 1);
        E.undoMoveInPlace(st, m, prev);
        if (searcher.isStopped()) break;
        iterScored.push({ move: m, score: sc });
        if (sc > alpha) alpha = sc;
      }
      if (!searcher.isStopped() && iterScored.length === scoredMoves.length) {
        iterScored.sort((a, b) => b.score - a.score);
        scoredMoves = iterScored;
        bestMove = scoredMoves[0].move;
        bestScore = scoredMoves[0].score;
        completedDepth = depth;
        if (Math.abs(bestScore) >= MATE_SCORE - 200) break;
      } else {
        break;
      }
      await new Promise(r => setTimeout(r, 0));
    }

    // Apply friendly jitter on levels 1-3 (never throw away a forced mate)
    if (cfg.jitter > 0 && scoredMoves.length > 1 && Math.abs(scoredMoves[0].score) < MATE_SCORE - 200) {
      const topScore = scoredMoves[0].score;
      const pool = scoredMoves.filter(x => topScore - x.score <= cfg.jitter);
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      bestMove = chosen.move;
      bestScore = chosen.score;
    }

    return { move: bestMove, score: bestScore, depth: completedDepth, elapsedMs: Date.now() - startMs };
  }

  const OPP_MODEL = {
    1: { depth: 1, k: 6, temp: 260 },
    2: { depth: 1, k: 5, temp: 165 },
    3: { depth: 2, k: 4, temp: 105 },
    4: { depth: 3, k: 3, temp: 60 },
    5: { depth: 4, k: 2, temp: 28 }
  };

  function evalAgainstOpponent(st, deepMyScore, oppCfg, searcher) {
    const replies = E.generateLegalMoves(st);
    if (replies.length === 0) return E.isInCheck(st.board, st.turn) ? MATE_SCORE - 1 : 0;
    const scores = [];
    const searchDepth = Math.max(0, oppCfg.depth - 1);
    const maxCheck = Math.min(replies.length, oppCfg.depth <= 1 ? replies.length : 18);
    for (let i = 0; i < maxCheck; i++) {
      const r = replies[i];
      const prev = E.applyMoveInPlace(st, r);
      const s = -searcher.negamax(st, searchDepth, -INF, INF, 2);
      E.undoMoveInPlace(st, r, prev);
      if (searcher.isStopped()) return deepMyScore;
      scores.push(s);
    }
    if (scores.length === 0) return deepMyScore;
    scores.sort((a, b) => b - a);
    const deepOppRefutation = -deepMyScore;
    if (deepOppRefutation > scores[0]) scores[0] = deepOppRefutation;
    const bestOpp = scores[0];
    if (bestOpp <= -MATE_SCORE + 200 || bestOpp >= MATE_SCORE - 200) return -bestOpp;
    const topK = scores.slice(0, oppCfg.k);
    let wSum = 0, sSum = 0;
    for (const s of topK) {
      const w = Math.exp((s - bestOpp) / oppCfg.temp);
      wSum += w;
      sSum += w * (-s);
    }
    return Math.round(sSum / wSum);
  }

  const SELF_DEPTH = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 99 };

  async function evaluateMovesAsync(state, selectedSq = -1, opts = {}) {
    const startMs = Date.now();
    const prof = EVAL_PROFILES[opts.profile] || EVAL_PROFILES.deep;
    const selfLevel = Number.isInteger(opts.selfLevel) ? Math.max(1, Math.min(6, opts.selfLevel)) : 6;
    const opponentLevel = Number.isInteger(opts.opponentLevel) ? Math.max(1, Math.min(6, opts.opponentLevel)) : 6;
    const maxDepth = Math.min(opts.maxDepth || prof.maxDepth, SELF_DEPTH[selfLevel] || 99);
    const timeBudget = opts.timeMs || prof.timeMs;
    const signal = opts.signal || null;
    const limit = opts.limit || (selectedSq >= 0 ? 5 : 3);
    const st = E.cloneState(state);

    let candidates = E.generateLegalMoves(st);
    if (selectedSq >= 0) candidates = candidates.filter(m => m.from === selectedSq);
    if (candidates.length === 0) return [];

    const deadline = startMs + timeBudget;
    const searcher = makeSearcher(deadline, signal);
    let ranked = candidates.map(m => ({ move: m, score: 0, winPct: 50 }));
    let finalDepth = 1;

    for (let depth = 1; depth <= maxDepth; depth++) {
      if (signal && signal.aborted) break;
      const iter = [];
      const evalList = depth <= 2 ? ranked : ranked.slice(0, Math.max(limit + 3, 7));
      for (const item of evalList) {
        const prev = E.applyMoveInPlace(st, item.move);
        const sc = -searcher.negamax(st, depth - 1, -INF, INF, 1);
        E.undoMoveInPlace(st, item.move, prev);
        if (searcher.isStopped()) break;
        iter.push({ move: item.move, score: sc, winPct: scoreToWinPct(sc) });
      }
      if (!searcher.isStopped() && iter.length === evalList.length) {
        iter.sort((a, b) => b.score - a.score);
        ranked = iter;
        finalDepth = depth;
        const isDone = depth === maxDepth || Math.abs(ranked[0].score) >= MATE_SCORE - 200;
        if (opts.onProgress) opts.onProgress(ranked.slice(0, limit), depth, isDone && opponentLevel >= 6);
        if (isDone) break;
      } else {
        break;
      }
      await new Promise(r => setTimeout(r, 0));
    }
    if (signal && signal.aborted) return null;
    let finalTop = ranked.slice(0, limit);
    if (opponentLevel < 6 && OPP_MODEL[opponentLevel]) {
      const oppCfg = OPP_MODEL[opponentLevel];
      const oppSearcher = makeSearcher(Date.now() + 600, signal);
      const candCount = Math.min(Math.max(limit + 3, 6), ranked.length);
      const adjusted = [];
      for (let i = 0; i < candCount; i++) {
        const item = ranked[i];
        const prev = E.applyMoveInPlace(st, item.move);
        const expScore = evalAgainstOpponent(st, item.score, oppCfg, oppSearcher);
        E.undoMoveInPlace(st, item.move, prev);
        if (signal && signal.aborted) return null;
        adjusted.push({ move: item.move, score: expScore, winPct: scoreToWinPct(expScore) });
      }
      adjusted.sort((a, b) => b.score - a.score);
      finalTop = adjusted.slice(0, limit);
    }
    if (opts.onProgress) opts.onProgress(finalTop, finalDepth, true);
    return finalTop;
  }

  return {
    LEVELS,
    chooseMoveAsync,
    evaluateMovesAsync,
    scoreToWinPct
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessAILite;
}
