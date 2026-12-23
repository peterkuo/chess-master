'use strict';

// Pure, dependency-free Western Chess rules engine (MIT, by TaiOne).
// Board: 64 squares (row 0 = rank 8, row 7 = rank 1; col 0 = file a .. col 7 = file h).
const ChessEngine = (() => {
  const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const FILES = 'abcdefgh';

  const PIECE_LIMITS = {
    K: 1, Q: 9, R: 10, B: 10, N: 10, P: 8,
    k: 1, q: 9, r: 10, b: 10, n: 10, p: 8
  };

  const PIECE_SYMBOLS = {
    K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
    k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
  };

  const isWhite = p => Boolean(p) && p === p.toUpperCase();
  const isBlack = p => Boolean(p) && p === p.toLowerCase();
  const sideOf = p => !p ? null : (isWhite(p) ? 'w' : 'b');
  const opposite = s => (s === 'w' ? 'b' : 'w');
  const rowOf = sq => sq >> 3;
  const colOf = sq => sq & 7;
  const sqOf = (r, c) => (r << 3) | c;
  const inBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function sqToAlg(sq) {
    return FILES[colOf(sq)] + String(8 - rowOf(sq));
  }

  function algToSq(str) {
    if (!str || str.length !== 2) return -1;
    const c = FILES.indexOf(str[0].toLowerCase());
    const r = 8 - Number(str[1]);
    if (c < 0 || !Number.isInteger(r) || r < 0 || r > 7) return -1;
    return sqOf(r, c);
  }

  function cloneState(st) {
    return {
      board: st.board.slice(),
      turn: st.turn,
      castling: st.castling,
      epSq: st.epSq,
      halfmove: st.halfmove,
      fullmove: st.fullmove
    };
  }

  function inferCastling(board) {
    let c = '';
    if (board[60] === 'K') {
      if (board[63] === 'R') c += 'K';
      if (board[56] === 'R') c += 'Q';
    }
    if (board[4] === 'k') {
      if (board[7] === 'r') c += 'k';
      if (board[0] === 'r') c += 'q';
    }
    return c || '-';
  }

  function parseFen(fen) {
    if (typeof fen !== 'string') return null;
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 1) return null;
    const rows = parts[0].split('/');
    if (rows.length !== 8) return null;
    const board = new Array(64).fill('');
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += Number(ch);
        } else if (PIECE_LIMITS[ch]) {
          if (c >= 8) return null;
          board[sqOf(r, c)] = ch;
          c++;
        } else {
          return null;
        }
      }
      if (c !== 8) return null;
    }
    if (parts[1] && parts[1] !== 'w' && parts[1] !== 'b') return null;
    const turn = parts[1] === 'b' ? 'b' : 'w';
    let castling = '-';
    if (parts[2] && /^[KQkq]+$/.test(parts[2])) {
      let clean = '';
      if (parts[2].includes('K') && board[60] === 'K' && board[63] === 'R') clean += 'K';
      if (parts[2].includes('Q') && board[60] === 'K' && board[56] === 'R') clean += 'Q';
      if (parts[2].includes('k') && board[4] === 'k' && board[7] === 'r') clean += 'k';
      if (parts[2].includes('q') && board[4] === 'k' && board[0] === 'r') clean += 'q';
      castling = clean || '-';
    } else if (!parts[2]) {
      castling = inferCastling(board);
    }
    const epSq = (parts[3] && parts[3] !== '-') ? algToSq(parts[3]) : -1;
    const halfmove = Math.max(0, Number(parts[4]) || 0);
    const fullmove = Math.max(1, Number(parts[5]) || 1);
    return { board, turn, castling, epSq, halfmove, fullmove };
  }

  function stateToFen(st) {
    const rows = [];
    for (let r = 0; r < 8; r++) {
      let s = '', empty = 0;
      for (let c = 0; c < 8; c++) {
        const p = st.board[sqOf(r, c)];
        if (!p) empty++;
        else {
          if (empty) { s += empty; empty = 0; }
          s += p;
        }
      }
      if (empty) s += empty;
      rows.push(s);
    }
    const ep = st.epSq >= 0 ? sqToAlg(st.epSq) : '-';
    return `${rows.join('/')} ${st.turn} ${st.castling || '-'} ${ep} ${st.halfmove || 0} ${st.fullmove || 1}`;
  }

  function positionKey(st) {
    return `${st.board.join(',')}|${st.turn}|${st.castling || '-'}|${st.epSq}`;
  }

  function findKing(board, side) {
    const target = side === 'w' ? 'K' : 'k';
    for (let sq = 0; sq < 64; sq++) if (board[sq] === target) return sq;
    return -1;
  }

  const KNIGHT_DIRS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KING_DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function isSquareAttacked(board, sq, bySide) {
    const r = rowOf(sq), c = colOf(sq);
    // Pawns
    const pawnRow = bySide === 'w' ? r + 1 : r - 1;
    const enemyPawn = bySide === 'w' ? 'P' : 'p';
    if (pawnRow >= 0 && pawnRow < 8) {
      if (c > 0 && board[sqOf(pawnRow, c - 1)] === enemyPawn) return true;
      if (c < 7 && board[sqOf(pawnRow, c + 1)] === enemyPawn) return true;
    }
    // Knights
    const enemyKnight = bySide === 'w' ? 'N' : 'n';
    for (const [dr, dc] of KNIGHT_DIRS) {
      const nr = r + dr, nc = c + dc;
      if (inBoard(nr, nc) && board[sqOf(nr, nc)] === enemyKnight) return true;
    }
    // King
    const enemyKing = bySide === 'w' ? 'K' : 'k';
    for (const [dr, dc] of KING_DIRS) {
      const nr = r + dr, nc = c + dc;
      if (inBoard(nr, nc) && board[sqOf(nr, nc)] === enemyKing) return true;
    }
    // Diagonals (Bishop / Queen)
    const enemyB = bySide === 'w' ? 'B' : 'b';
    const enemyQ = bySide === 'w' ? 'Q' : 'q';
    for (const [dr, dc] of BISHOP_DIRS) {
      let nr = r + dr, nc = c + dc;
      while (inBoard(nr, nc)) {
        const p = board[sqOf(nr, nc)];
        if (p) {
          if (p === enemyB || p === enemyQ) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    // Orthogonals (Rook / Queen)
    const enemyR = bySide === 'w' ? 'R' : 'r';
    for (const [dr, dc] of ROOK_DIRS) {
      let nr = r + dr, nc = c + dc;
      while (inBoard(nr, nc)) {
        const p = board[sqOf(nr, nc)];
        if (p) {
          if (p === enemyR || p === enemyQ) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    return false;
  }

  function isInCheck(board, side) {
    const ksq = findKing(board, side);
    if (ksq < 0) return false;
    return isSquareAttacked(board, ksq, opposite(side));
  }

  function applyMoveInPlace(st, move) {
    const prev = {
      captured: move.captured || '',
      castling: st.castling,
      epSq: st.epSq,
      halfmove: st.halfmove,
      fullmove: st.fullmove
    };
    const b = st.board;
    const moving = b[move.from];
    b[move.from] = '';

    if (move.isEp) {
      const capSq = sqOf(rowOf(move.from), colOf(move.to));
      prev.captured = b[capSq];
      b[capSq] = '';
    }
    b[move.to] = move.promo ? (st.turn === 'w' ? move.promo.toUpperCase() : move.promo.toLowerCase()) : moving;

    if (move.isCastle) {
      if (move.to === 62) { b[61] = b[63]; b[63] = ''; }
      else if (move.to === 58) { b[59] = b[56]; b[56] = ''; }
      else if (move.to === 6) { b[5] = b[7]; b[7] = ''; }
      else if (move.to === 2) { b[3] = b[0]; b[0] = ''; }
    }

    // Update castling rights
    let cas = st.castling;
    if (cas && cas !== '-') {
      if (move.from === 60 || move.to === 60) cas = cas.replace(/[KQ]/g, '');
      if (move.from === 4 || move.to === 4) cas = cas.replace(/[kq]/g, '');
      if (move.from === 63 || move.to === 63) cas = cas.replace('K', '');
      if (move.from === 56 || move.to === 56) cas = cas.replace('Q', '');
      if (move.from === 7 || move.to === 7) cas = cas.replace('k', '');
      if (move.from === 0 || move.to === 0) cas = cas.replace('q', '');
      st.castling = cas || '-';
    }

    // Update en passant square
    if ((moving === 'P' || moving === 'p') && Math.abs(rowOf(move.to) - rowOf(move.from)) === 2) {
      st.epSq = sqOf((rowOf(move.from) + rowOf(move.to)) >> 1, colOf(move.from));
    } else {
      st.epSq = -1;
    }

    st.halfmove = (moving === 'P' || moving === 'p' || prev.captured) ? 0 : st.halfmove + 1;
    if (st.turn === 'b') st.fullmove++;
    st.turn = opposite(st.turn);
    return prev;
  }

  function undoMoveInPlace(st, move, prev) {
    st.turn = opposite(st.turn);
    st.castling = prev.castling;
    st.epSq = prev.epSq;
    st.halfmove = prev.halfmove;
    st.fullmove = prev.fullmove;

    const b = st.board;
    const origPiece = move.piece;
    b[move.from] = origPiece;
    if (move.isEp) {
      b[move.to] = '';
      const capSq = sqOf(rowOf(move.from), colOf(move.to));
      b[capSq] = prev.captured;
    } else {
      b[move.to] = prev.captured;
    }
    if (move.isCastle) {
      if (move.to === 62) { b[63] = b[61]; b[61] = ''; }
      else if (move.to === 58) { b[56] = b[59]; b[59] = ''; }
      else if (move.to === 6) { b[7] = b[5]; b[5] = ''; }
      else if (move.to === 2) { b[0] = b[3]; b[3] = ''; }
    }
  }

  function generateLegalMoves(st, capturesOnly = false) {
    const b = st.board;
    const side = st.turn;
    const opp = opposite(side);
    const pseudo = [];

    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq];
      if (!p || sideOf(p) !== side) continue;
      const r = rowOf(sq), c = colOf(sq);
      const t = p.toLowerCase();

      if (t === 'p') {
        const dir = side === 'w' ? -1 : 1;
        const startRow = side === 'w' ? 6 : 1;
        const promoRow = side === 'w' ? 0 : 7;
        const nr = r + dir;

        if (!capturesOnly && inBoard(nr, c) && !b[sqOf(nr, c)]) {
          const to = sqOf(nr, c);
          if (nr === promoRow) {
            for (const pr of ['q', 'r', 'b', 'n']) {
              pseudo.push({ from: sq, to, piece: p, captured: '', promo: pr, isEp: false, isCastle: false });
            }
          } else {
            pseudo.push({ from: sq, to, piece: p, captured: '', promo: '', isEp: false, isCastle: false });
            if (r === startRow) {
              const nr2 = r + dir * 2;
              const to2 = sqOf(nr2, c);
              if (!b[to2]) {
                pseudo.push({ from: sq, to: to2, piece: p, captured: '', promo: '', isEp: false, isCastle: false });
              }
            }
          }
        }
        // Captures + en passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBoard(nr, nc)) continue;
          const to = sqOf(nr, nc);
          const target = b[to];
          if (target && sideOf(target) === opp) {
            if (nr === promoRow) {
              for (const pr of ['q', 'r', 'b', 'n']) {
                pseudo.push({ from: sq, to, piece: p, captured: target, promo: pr, isEp: false, isCastle: false });
              }
            } else {
              pseudo.push({ from: sq, to, piece: p, captured: target, promo: '', isEp: false, isCastle: false });
            }
          } else if (to === st.epSq) {
            const epCap = b[sqOf(r, nc)];
            if (epCap && sideOf(epCap) === opp) {
              pseudo.push({ from: sq, to, piece: p, captured: epCap, promo: '', isEp: true, isCastle: false });
            }
          }
        }
      } else if (t === 'n') {
        for (const [dr, dc] of KNIGHT_DIRS) {
          const nr = r + dr, nc = c + dc;
          if (!inBoard(nr, nc)) continue;
          const to = sqOf(nr, nc), target = b[to];
          if (target && sideOf(target) === side) continue;
          if (capturesOnly && !target) continue;
          pseudo.push({ from: sq, to, piece: p, captured: target || '', promo: '', isEp: false, isCastle: false });
        }
      } else if (t === 'b' || t === 'r' || t === 'q') {
        const dirs = t === 'b' ? BISHOP_DIRS : (t === 'r' ? ROOK_DIRS : BISHOP_DIRS.concat(ROOK_DIRS));
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (inBoard(nr, nc)) {
            const to = sqOf(nr, nc), target = b[to];
            if (target) {
              if (sideOf(target) === opp) {
                pseudo.push({ from: sq, to, piece: p, captured: target, promo: '', isEp: false, isCastle: false });
              }
              break;
            }
            if (!capturesOnly) {
              pseudo.push({ from: sq, to, piece: p, captured: '', promo: '', isEp: false, isCastle: false });
            }
            nr += dr; nc += dc;
          }
        }
      } else if (t === 'k') {
        for (const [dr, dc] of KING_DIRS) {
          const nr = r + dr, nc = c + dc;
          if (!inBoard(nr, nc)) continue;
          const to = sqOf(nr, nc), target = b[to];
          if (target && sideOf(target) === side) continue;
          if (capturesOnly && !target) continue;
          pseudo.push({ from: sq, to, piece: p, captured: target || '', promo: '', isEp: false, isCastle: false });
        }
        // Castling
        if (!capturesOnly && !isSquareAttacked(b, sq, opp)) {
          if (side === 'w' && sq === 60) {
            if (st.castling.includes('K') && !b[61] && !b[62] && b[63] === 'R' &&
                !isSquareAttacked(b, 61, 'b') && !isSquareAttacked(b, 62, 'b')) {
              pseudo.push({ from: 60, to: 62, piece: p, captured: '', promo: '', isEp: false, isCastle: true });
            }
            if (st.castling.includes('Q') && !b[59] && !b[58] && !b[57] && b[56] === 'R' &&
                !isSquareAttacked(b, 59, 'b') && !isSquareAttacked(b, 58, 'b')) {
              pseudo.push({ from: 60, to: 58, piece: p, captured: '', promo: '', isEp: false, isCastle: true });
            }
          } else if (side === 'b' && sq === 4) {
            if (st.castling.includes('k') && !b[5] && !b[6] && b[7] === 'r' &&
                !isSquareAttacked(b, 5, 'w') && !isSquareAttacked(b, 6, 'w')) {
              pseudo.push({ from: 4, to: 6, piece: p, captured: '', promo: '', isEp: false, isCastle: true });
            }
            if (st.castling.includes('q') && !b[3] && !b[2] && !b[1] && b[0] === 'r' &&
                !isSquareAttacked(b, 3, 'w') && !isSquareAttacked(b, 2, 'w')) {
              pseudo.push({ from: 4, to: 2, piece: p, captured: '', promo: '', isEp: false, isCastle: true });
            }
          }
        }
      }
    }

    const legal = [];
    for (const m of pseudo) {
      const prev = applyMoveInPlace(st, m);
      if (!isInCheck(st.board, side)) legal.push(m);
      undoMoveInPlace(st, m, prev);
    }
    return legal;
  }

  function hasInsufficientMaterial(board) {
    const minors = [];
    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p) continue;
      const t = p.toLowerCase();
      if (t === 'k') continue;
      if (t === 'p' || t === 'r' || t === 'q') return false;
      minors.push({ p, t, sq, color: (rowOf(sq) + colOf(sq)) & 1 });
    }
    if (minors.length <= 1) return true;
    if (minors.length === 2 && minors[0].t === 'b' && minors[1].t === 'b' &&
        sideOf(minors[0].p) !== sideOf(minors[1].p) && minors[0].color === minors[1].color) {
      return true;
    }
    return false;
  }

  function getGameStatus(st, historyKeys = []) {
    const inCheck = isInCheck(st.board, st.turn);
    const legal = generateLegalMoves(st);
    if (legal.length === 0) {
      if (inCheck) return { over: true, winner: opposite(st.turn), reason: 'checkmate', inCheck: true };
      return { over: true, winner: null, reason: 'stalemate', inCheck: false };
    }
    if (st.halfmove >= 100) return { over: true, winner: null, reason: 'fiftyMove', inCheck };
    if (hasInsufficientMaterial(st.board)) return { over: true, winner: null, reason: 'insufficient', inCheck };
    if (historyKeys.length > 0) {
      const key = positionKey(st);
      let count = 0;
      for (const k of historyKeys) if (k === key) count++;
      if (count >= 3) return { over: true, winner: null, reason: 'repetition', inCheck };
    }
    return { over: false, winner: null, reason: null, inCheck };
  }

  function isValidSetupSquare(piece, sq) {
    if (!piece || sq < 0 || sq >= 64) return false;
    const t = piece.toLowerCase();
    const r = rowOf(sq);
    if (t === 'p' && (r === 0 || r === 7)) return false;
    return true;
  }

  function validateSetup(board, turn) {
    let wk = 0, bk = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p) continue;
      if (!isValidSetupSquare(p, sq)) return { ok: false, code: 'invalidSquare' };
      if (p === 'K') wk++;
      if (p === 'k') bk++;
    }
    if (wk !== 1) return { ok: false, code: 'needWhiteKing' };
    if (bk !== 1) return { ok: false, code: 'needBlackKing' };
    if (isInCheck(board, opposite(turn))) return { ok: false, code: 'opponentInCheck' };
    return { ok: true };
  }

  function moveToUci(m) {
    return sqToAlg(m.from) + sqToAlg(m.to) + (m.promo || '');
  }

  function uciToMove(st, uci) {
    if (!uci || uci.length < 4) return null;
    const from = algToSq(uci.slice(0, 2));
    const to = algToSq(uci.slice(2, 4));
    const promo = (uci[4] || '').toLowerCase();
    if (from < 0 || to < 0) return null;
    const legal = generateLegalMoves(st);
    return legal.find(m => m.from === from && m.to === to && (m.promo || '') === promo) || null;
  }

  function moveToSan(st, move, allLegal = null) {
    const legal = allLegal || generateLegalMoves(st);
    let san = '';
    if (move.isCastle) {
      san = colOf(move.to) > colOf(move.from) ? 'O-O' : 'O-O-O';
    } else {
      const t = move.piece.toUpperCase();
      if (t === 'P') {
        if (move.captured || move.isEp) san += FILES[colOf(move.from)] + 'x';
        san += sqToAlg(move.to);
        if (move.promo) san += '=' + move.promo.toUpperCase();
      } else {
        san += t;
        const others = legal.filter(m => m.from !== move.from && m.to === move.to && m.piece === move.piece);
        if (others.length > 0) {
          const sameFile = others.some(m => colOf(m.from) === colOf(move.from));
          const sameRank = others.some(m => rowOf(m.from) === rowOf(move.from));
          if (!sameFile) san += FILES[colOf(move.from)];
          else if (!sameRank) san += String(8 - rowOf(move.from));
          else san += sqToAlg(move.from);
        }
        if (move.captured) san += 'x';
        san += sqToAlg(move.to);
      }
    }
    const prev = applyMoveInPlace(st, move);
    const oppInCheck = isInCheck(st.board, st.turn);
    if (oppInCheck) {
      const replies = generateLegalMoves(st);
      san += replies.length === 0 ? '#' : '+';
    }
    undoMoveInPlace(st, move, prev);
    return san;
  }

  function parseSanMove(st, token) {
    if (!token) return null;
    const clean = token.trim().replace(/[+#!?]+$/g, '');
    if (!clean) return null;
    const legal = generateLegalMoves(st);

    // Direct UCI fallback
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(clean)) {
      const m = uciToMove(st, clean.toLowerCase());
      if (m) return m;
    }

    // Castling
    if (clean === 'O-O' || clean === '0-0') {
      return legal.find(m => m.isCastle && colOf(m.to) > colOf(m.from)) || null;
    }
    if (clean === 'O-O-O' || clean === '0-0-0') {
      return legal.find(m => m.isCastle && colOf(m.to) < colOf(m.from)) || null;
    }

    // Match exact generated SAN
    for (const m of legal) {
      const s = moveToSan(st, m, legal).replace(/[+#]+$/g, '');
      if (s === clean) return m;
    }

    // Flexible SAN regex fallback
    const re = /^([KQRBN])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([QRBN]))?$/;
    const match = re.exec(clean);
    if (!match) return null;
    const pieceLetter = (match[1] || 'P').toUpperCase();
    const fromFile = match[2] ? FILES.indexOf(match[2]) : -1;
    const fromRank = match[3] ? (8 - Number(match[3])) : -1;
    const toSq = algToSq(match[4]);
    const promo = (match[5] || '').toLowerCase();
    const candidates = legal.filter(m =>
      m.piece.toUpperCase() === pieceLetter &&
      m.to === toSq &&
      (promo ? m.promo === promo : !m.promo) &&
      (fromFile < 0 || colOf(m.from) === fromFile) &&
      (fromRank < 0 || rowOf(m.from) === fromRank)
    );
    return candidates.length === 1 ? candidates[0] : null;
  }

  function exportPgn(startFen, moveObjs, result = '*', meta = {}) {
    const headers = [
      `[Event "${meta.event || 'Casual Game'}"]`,
      `[Site "${meta.site || 'Chess'}"]`,
      `[Date "${meta.date || new Date().toISOString().slice(0, 10).replaceAll('-', '.')}"]`,
      `[White "${meta.white || 'White'}"]`,
      `[Black "${meta.black || 'Black'}"]`,
      `[Result "${result}"]`
    ];
    if (startFen && startFen !== INITIAL_FEN) {
      headers.push('[SetUp "1"]', `[FEN "${startFen}"]`);
    }
    const st = parseFen(startFen || INITIAL_FEN);
    const parts = [];
    for (let i = 0; i < moveObjs.length; i++) {
      const m = moveObjs[i];
      const san = moveToSan(st, m);
      if (st.turn === 'w') parts.push(`${st.fullmove}. ${san}`);
      else if (i === 0) parts.push(`${st.fullmove}... ${san}`);
      else parts.push(san);
      applyMoveInPlace(st, m);
    }
    parts.push(result);
    return headers.join('\n') + '\n\n' + parts.join(' ') + '\n';
  }

  function extractFenFromText(raw) {
    if (typeof raw !== 'string') return null;
    const direct = parseFen(raw.trim());
    if (direct) return direct;
    const fenRe = /(?:^|[\s`"'(])([pnbrqkPNBRQK1-8]{1,8}(?:\/[pnbrqkPNBRQK1-8]{1,8}){7}(?:\s+[wb](?:\s+[KQkq-]+(?:\s+(?:-|[a-h][36])(?:\s+\d+\s+\d+)?)?)?)?)(?=$|[\s`"',.)])/g;
    for (const m of raw.matchAll(fenRe)) {
      const parsed = parseFen(m[1]);
      if (parsed) return parsed;
    }
    return null;
  }

  function importGameOrFen(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return { ok: false, error: 'empty' };
    const text = raw.trim();

    // Standalone FEN
    const asFen = parseFen(text);
    if (asFen) {
      const v = validateSetup(asFen.board, asFen.turn);
      if (!v.ok) return { ok: false, error: v.code };
      return { ok: true, startFen: stateToFen(asFen), moves: [] };
    }
    const firstTok = text.split(/\s+/)[0] || '';
    const looksLikeDirectFen = firstTok.split('/').length === 8;

    // PGN headers
    let startFen = INITIAL_FEN;
    const fenTag = /\[FEN\s+"([^"]+)"\]/i.exec(text);
    if (fenTag) {
      const p = parseFen(fenTag[1]);
      if (!p) return { ok: false, error: 'invalidFen' };
      const v = validateSetup(p.board, p.turn);
      if (!v.ok) return { ok: false, error: v.code };
      startFen = stateToFen(p);
    }

    // Strip headers, comments, NAGs, move numbers, results
    const body = text
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\$\d+/g, ' ')
      .replace(/\b\d+\.+/g, ' ')
      .replace(/(?:^|\s)(?:1-0|0-1|1\/2-1\/2|\*)(?=\s|$)/g, ' ');

    const tokens = body.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      if (fenTag) return { ok: true, startFen, moves: [] };
      if (!looksLikeDirectFen) {
        const embedded = extractFenFromText(text);
        if (embedded) {
          const v = validateSetup(embedded.board, embedded.turn);
          if (!v.ok) return { ok: false, error: v.code };
          return { ok: true, startFen: stateToFen(embedded), moves: [] };
        }
      }
      return { ok: false, error: 'unrecognized' };
    }

    const st = parseFen(startFen);
    const parsedMoves = [];
    for (let i = 0; i < tokens.length; i++) {
      const m = parseSanMove(st, tokens[i]);
      if (!m) return { ok: false, error: 'invalidMove', ply: i + 1, token: tokens[i] };
      parsedMoves.push(m);
      applyMoveInPlace(st, m);
    }
    return { ok: true, startFen, moves: parsedMoves };
  }

  return {
    INITIAL_FEN,
    PIECE_LIMITS,
    PIECE_SYMBOLS,
    isWhite,
    isBlack,
    sideOf,
    opposite,
    rowOf,
    colOf,
    sqOf,
    inBoard,
    sqToAlg,
    algToSq,
    cloneState,
    inferCastling,
    parseFen,
    stateToFen,
    positionKey,
    findKing,
    isSquareAttacked,
    isInCheck,
    applyMoveInPlace,
    undoMoveInPlace,
    generateLegalMoves,
    hasInsufficientMaterial,
    getGameStatus,
    isValidSetupSquare,
    validateSetup,
    moveToUci,
    uciToMove,
    moveToSan,
    parseSanMove,
    exportPgn,
    extractFenFromText,
    importGameOrFen
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessEngine;
}
