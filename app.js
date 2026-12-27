'use strict';

(() => {
  const E = ChessEngine;
  const AI = ChessAI;
  const PVP = typeof BoardPvP !== 'undefined' ? BoardPvP : null;
  const C = typeof ChessClassics !== 'undefined' ? ChessClassics : { GAMES: [], byId: () => null };
  const CFG = typeof ChessConfig !== 'undefined' ? ChessConfig : {
    id: 'chess',
    publicUrl: 'https://peterkuo.github.io/chess/',
    shortUrlLabel: 'peterkuo.github.io/chess',
    downloadPrefix: 'chess',
    levels: [1, 2, 3, 4, 5, 6],
    defaultLevel: 3
  };
  const MAX_LEVEL = CFG.levels[CFG.levels.length - 1] || 6;
  const PUBLIC_URL = CFG.publicUrl;
  const el = id => document.getElementById(id);

  const LANG_KEY = CFG.id + '.language';
  const STATE_KEY = CFG.id + '.state';
  const PREFS_KEY = CFG.id + '.prefs';
  const MISTAKES_KEY = CFG.id + '.mistakes';
  const SCHEMA_VERSION = 1;

  // R163: Eye-care background + functional chrome palettes
  const BG_PRESETS = {
    warm: { bg: '#f4f1e8', surface: '#fbf9f3', btn: '#e7e2d5', active: '#dcd5c4', ink: '#2c2a26', muted: '#5d564c', line: '#d6cfc0', accent: '#3d5a4c', accentInk: '#ffffff', red: '#b52b27', dark: false },
    parchment: { bg: '#dfd9cb', surface: '#e8e2d5', btn: '#d5cebe', active: '#c8c0ae', ink: '#27231e', muted: '#524b41', line: '#c4bba8', accent: '#355245', accentInk: '#ffffff', red: '#a82622', dark: false },
    sage: { bg: '#d3dfd4', surface: '#dfe9e0', btn: '#c8d6c9', active: '#bacab9', ink: '#1e2820', muted: '#465448', line: '#b4c6b6', accent: '#2c5540', accentInk: '#ffffff', red: '#a42622', dark: false },
    slate: { bg: '#d4dce3', surface: '#e0e7ed', btn: '#c8d2dc', active: '#b9c5d1', ink: '#1d252d', muted: '#47535f', line: '#b2beca', accent: '#2b4f6e', accentInk: '#ffffff', red: '#a42622', dark: false },
    walnut: { bg: '#231f1b', surface: '#2e2923', btn: '#3a332b', active: '#473e34', ink: '#f3ece0', muted: '#c2b6a3', line: '#4d443a', accent: '#7da68d', accentInk: '#141c17', red: '#ff8c82', dark: true },
    charcoal: { bg: '#161918', surface: '#202523', btn: '#2a312e', active: '#353e3a', ink: '#eef1ed', muted: '#b1bbb5', line: '#3b4440', accent: '#7bb396', accentInk: '#111814', red: '#ff8c82', dark: true }
  };
  function hexToRgb(hex) {
    const clean = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!clean) return null;
    const n = parseInt(clean[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + clamp(r) + clamp(g) + clamp(b);
  }
  function relLum([r, g, b]) {
    const f = c => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function shiftRgb(rgb, delta) { return [rgb[0] + delta, rgb[1] + delta, rgb[2] + delta]; }
  function deriveCustomPalette(hex) {
    const rgb = hexToRgb(hex) || [244, 241, 232];
    const dark = relLum(rgb) < 0.32;
    return {
      bg: rgbToHex(...rgb),
      surface: rgbToHex(...shiftRgb(rgb, dark ? 14 : 11)),
      btn: rgbToHex(...shiftRgb(rgb, dark ? 26 : -14)),
      active: rgbToHex(...shiftRgb(rgb, dark ? 38 : -26)),
      line: rgbToHex(...shiftRgb(rgb, dark ? 44 : -32)),
      ink: dark ? '#f2f0eb' : '#1f1d1a',
      muted: dark ? '#c2beb5' : '#4a4640',
      accent: dark ? '#7cb396' : '#2f5242',
      accentInk: dark ? '#101814' : '#ffffff',
      red: dark ? '#ff8c82' : '#a82622',
      dark
    };
  }
  function applyBgTheme(themeKey, customHex) {
    const p = themeKey === 'custom' ? deriveCustomPalette(customHex) : (BG_PRESETS[themeKey] || BG_PRESETS.warm);
    const root = document.documentElement.style;
    root.setProperty('--bg', p.bg);
    root.setProperty('--surface', p.surface);
    root.setProperty('--panel', p.surface);
    root.setProperty('--btn', p.btn);
    root.setProperty('--btn-active', p.active);
    root.setProperty('--ink', p.ink);
    root.setProperty('--muted', p.muted);
    root.setProperty('--line', p.line);
    root.setProperty('--accent', p.accent);
    root.setProperty('--accent-ink', p.accentInk);
    root.setProperty('--red', p.red);
    root.setProperty('--danger-bg', '#a83c32');
    root.setProperty('--dialog-bg', p.surface);
    root.setProperty('--chip-white', p.dark ? '#e4c99b' : '#5b432c');
    root.setProperty('--chip-black', p.dark ? '#e8e4dc' : '#222528');
    root.setProperty('--badge-endgame-bg', p.dark ? '#42331f' : '#f5e6cc');
    root.setProperty('--badge-endgame-fg', p.dark ? '#f3d099' : '#7c4a0a');
    root.setProperty('--badge-study-bg', p.dark ? '#23382c' : '#e1efe7');
    root.setProperty('--badge-study-fg', p.dark ? '#a8dfc0' : '#21523b');
    root.setProperty('--badge-pvp-bg', p.dark ? '#213146' : '#e4ebf5');
    root.setProperty('--badge-pvp-fg', p.dark ? '#a7cdf5' : '#244a75');
    root.setProperty('--warn-bg', p.dark ? '#3d301d' : '#f5ebd6');
    root.setProperty('--warn-border', p.dark ? '#695232' : '#dfc99a');
    root.setProperty('--warn-fg', p.dark ? '#f2cf95' : '#6d4c17');
    root.setProperty('--confirm-bg', p.dark ? '#422624' : '#fdf3f2');
    root.setProperty('--confirm-border', p.dark ? '#6e3a36' : '#ebd0cd');
    document.body.dataset.bgDark = p.dark ? '1' : '0';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', p.bg);
    for (const sw of document.querySelectorAll('.bg-swatch')) {
      sw.setAttribute('aria-checked', sw.dataset.bgTheme === themeKey ? 'true' : 'false');
    }
    if (el('bgColorPicker')) {
      el('bgColorPicker').value = themeKey === 'custom' && /^#[0-9a-f]{6}$/i.test(customHex || '') ? customHex : p.bg;
    }
  }

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeStorageSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }
  function safeStorageRemove(key) {
    try { localStorage.removeItem(key); } catch {}
  }

  function safeReloadPage() {
    window.location.assign(window.location.href);
  }

  function showErrorFallback() {
    const box = document.getElementById('errorFallback');
    if (!box) return;
    const t = typeof T === 'function' ? T() : null;
    const msgEl = document.getElementById('errorFallbackMsg');
    const reloadEl = document.getElementById('errorReloadBtn');
    const resetEl = document.getElementById('errorResetBtn');
    if (msgEl && t && t.errorFallbackMsg) msgEl.textContent = t.errorFallbackMsg;
    if (reloadEl && t && t.errorReload) reloadEl.textContent = t.errorReload;
    if (resetEl && t && t.errorReset) resetEl.textContent = t.errorReset;
    box.hidden = false;
  }

  function shouldIgnoreGlobalError(msg, err) {
    if (err && err.name === 'AbortError') return true;
    const text = String(msg || (err && err.message) || '');
    if (!text) return false;
    return /ResizeObserver loop|Script error\.?$/i.test(text);
  }

  window.addEventListener('error', ev => {
    if (shouldIgnoreGlobalError(ev.message, ev.error)) return;
    showErrorFallback();
  });
  window.addEventListener('unhandledrejection', ev => {
    if (shouldIgnoreGlobalError(ev.reason && ev.reason.message, ev.reason)) return;
    showErrorFallback();
  });

  const errorReloadBtn = document.getElementById('errorReloadBtn');
  const errorResetBtn = document.getElementById('errorResetBtn');
  if (errorReloadBtn) errorReloadBtn.onclick = () => safeReloadPage();
  if (errorResetBtn) errorResetBtn.onclick = () => {
    safeStorageRemove(STATE_KEY);
    safeStorageRemove(PREFS_KEY);
    safeStorageRemove(LANG_KEY);
    safeReloadPage();
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CELL = 60;
  const FILES = 'abcdefgh';

  const languageEl = el('language');
  const levelSelect = el('levelSelect');
  const statusText = el('statusText');
  const statusMeta = el('statusMeta');
  const boardSvg = el('boardSvg');
  const promoBar = el('promoBar');
  const playBar = el('playBar');
  const setupBar = el('setupBar');
  const studyBar = el('studyBar');
  const undoBtn = el('undoBtn');
  const redoBtn = el('redoBtn');
  const swapBtn = el('swapBtn');
  const evalBtn = el('evalBtn');
  const menuBtn = el('menuBtn');

  const helpDialog = el('helpDialog');
  const newGameDialog = el('newGameDialog');
  const gameDialog = el('gameDialog');
  const notationDialog = el('notationDialog');
  const qrDialog = el('qrDialog');
  const studyDialog = el('studyDialog');
  const pvpDialog = el('pvpDialog');
  const urlConfirmDialog = el('urlConfirmDialog');

  // --- Preferences & Language ---
  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  langChoice ||= matchLanguage(safeStorageGet(LANG_KEY));

  const prefs = { sound: true, startupMode: 'last', fixedLevel: CFG.defaultLevel, evalProfile: CFG.defaultEvalProfile || 'deep', evalSelf: MAX_LEVEL, evalOpponent: 'auto', bgTheme: 'warm', bgCustom: '#f4f1e8' };
  try {
    const saved = JSON.parse(safeStorageGet(PREFS_KEY) || 'null');
    if (saved && typeof saved === 'object' && (!('schemaVersion' in saved) || (typeof saved.schemaVersion === 'number' && saved.schemaVersion <= SCHEMA_VERSION))) {
      if (typeof saved.sound === 'boolean') prefs.sound = saved.sound;
      if (saved.startupMode === 'fixed' || saved.startupMode === 'last') prefs.startupMode = saved.startupMode;
      if (Number.isInteger(saved.fixedLevel) && saved.fixedLevel >= 1 && saved.fixedLevel <= MAX_LEVEL) {
        prefs.fixedLevel = saved.fixedLevel;
      }
      if (saved.evalProfile === 'fast' || saved.evalProfile === 'deep' || saved.evalProfile === 'ultra') {
        prefs.evalProfile = saved.evalProfile;
      }
      if (saved.evalOpponent === 'auto' || (Number.isInteger(saved.evalOpponent) && saved.evalOpponent >= 1 && saved.evalOpponent <= MAX_LEVEL)) {
        prefs.evalOpponent = saved.evalOpponent;
      }
      if (Number.isInteger(saved.evalSelf) && saved.evalSelf >= 1 && saved.evalSelf <= MAX_LEVEL) {
        prefs.evalSelf = saved.evalSelf;
      }
      if (saved.bgTheme === 'custom' || (typeof saved.bgTheme === 'string' && Object.hasOwn(BG_PRESETS, saved.bgTheme))) {
        prefs.bgTheme = saved.bgTheme;
      }
      if (typeof saved.bgCustom === 'string' && /^#[0-9a-f]{6}$/i.test(saved.bgCustom)) {
        prefs.bgCustom = saved.bgCustom;
      }
    }
  } catch {}

  function loadMistakes() {
    try {
      const arr = JSON.parse(safeStorageGet(MISTAKES_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(x => x && typeof x.fen === 'string' && Array.isArray(x.moves)).slice(0, 50) : [];
    } catch { return []; }
  }
  function saveMistakeEntry(entry) {
    try {
      const list = loadMistakes();
      const key = `${entry.fen}|${entry.moves[0] || ''}`;
      const filtered = list.filter(x => `${x.fen}|${x.moves[0] || ''}` !== key);
      filtered.unshift({ ...entry, ts: Date.now() });
      safeStorageSet(MISTAKES_KEY, JSON.stringify(filtered.slice(0, 50)));
    } catch {}
  }

  function savePrefs() {
    safeStorageSet(PREFS_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...prefs }));
  }

  function effectiveEvalOpponent() {
    return prefs.evalOpponent === 'auto' ? level : Number(prefs.evalOpponent) || MAX_LEVEL;
  }

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }

  function T() {
    return messages[currentLang()] || messages.en;
  }

  function localizedText(val) {
    if (!val) return '';
    if (typeof val === 'string') return val;
    const lang = currentLang();
    if (val[lang]) return val[lang];
    if (lang.startsWith('zh') && val['zh-TW']) return val['zh-TW'];
    return val.en || val['zh-TW'] || Object.values(val)[0] || '';
  }

  // --- Game State ---
  let startFen = E.INITIAL_FEN;
  let moves = []; // array of UCI strings
  let cursor = 0;
  let playerSide = 'w';
  let level = CFG.defaultLevel;
  let selectedSq = -1;
  let pendingPromo = null; // { from, to, isStudy }
  let evalEnabled = false;
  let evalArrows = [];
  let evalDepth = 0;
  let evalRunning = false;
  let aiThinking = false;
  let aiAbort = null;
  let evalAbort = null;
  let lastAiMs = 0;

  let mode = 'play'; // 'play' | 'setup' | 'study'
  let setupBoard = null;
  let setupTurn = 'w';
  let setupPlayerSide = 'w';
  let setupSelectedTray = '';
  let setupSelectedSq = -1;

  let studyData = null;
  let studyMoveLabels = [];
  let studyCursor = 0;
  let studyFlipped = false;
  let studyBranch = null;
  let studyAutoTimer = null;
  let studyReplyTimer = null;
  let studyCat = 'all';
  let studyQuery = '';
  let studyReturnPoint = null;
  let studyGuessMode = false;
  let studyGuessHits = 0;
  let studyGuessTries = 0;
  let studyGuessHints = 0;
  let studyGuessHintLevel = 0;
  let studyGuessHintUsedAtPly = -1;
  let studyEvalPausedByGuess = false;
  let reviewingHistory = false;

  // Two-Player (Online P2P & Same-Device Tabletop) state
  let pvpMode = 'ai'; // 'ai' | 'online' | 'local'
  let pvpSession = null;
  let pvpRoomCode = '';
  let pvpConnected = false;
  let pvpSpectator = false;
  let pvpSpectatorCount = 0;
  let spectatorFlipped = false;
  let pvpRules = PVP ? PVP.defaultRules() : { undo: 'consent', assist: 'off', assistCap: 3 };
  let pvpIncomingReq = null;
  let pvpPendingOut = null;
  let pvpReqSeq = 0;
  let pvpOppAssistActive = false;
  let pvpOutcome = null;
  let localOrient = 'face'; // 'face' | 'same' | 'flip'
  let localFlipped = false;
  let localFlipTimer = null;
  let lobbyHostSide = 'w';
  let lobbyRules = PVP ? PVP.defaultRules() : { undo: 'consent', assist: 'off', assistCap: 3, handicapSide: 'b' };

  let newGameSide = 'w';
  let newGameFirst = 'w';
  let exportMoment = 'current';

  let state = E.parseFen(E.INITIAL_FEN);
  let lastMove = null;
  let historyKeys = [];
  let gameStatus = { over: false, winner: null, reason: null, inCheck: false };

  function isBoardFlipped() {
    if (mode === 'play') {
      if (pvpMode === 'local') return localFlipped;
      if (pvpMode === 'online' && pvpSpectator) return spectatorFlipped;
      return playerSide === 'b';
    }
    if (mode === 'study') return studyFlipped;
    return false;
  }

  function stopStudyAuto() {
    if (studyAutoTimer) { clearInterval(studyAutoTimer); studyAutoTimer = null; }
    if (studyReplyTimer) { clearTimeout(studyReplyTimer); studyReplyTimer = null; }
  }

  function hidePromoPicker() {
    pendingPromo = null;
    promoBar.hidden = true;
    promoBar.innerHTML = '';
  }

  // --- Wood Sound ---
  let audioCtx = null;
  function playSound(kind) {
    if (!prefs.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = kind === 'check' ? 'triangle' : 'sine';
      const f0 = kind === 'capture' ? 230 : (kind === 'check' ? 520 : 185);
      const f1 = kind === 'capture' ? 92 : (kind === 'check' ? 310 : 88);
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.08);
      gain.gain.setValueAtTime(kind === 'check' ? 0.16 : 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'check' ? 0.15 : 0.095));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  function rebuildPosition() {
    state = E.parseFen(startFen) || E.parseFen(E.INITIAL_FEN);
    lastMove = null;
    historyKeys = [E.positionKey(state)];
    for (let i = 0; i < cursor && i < moves.length; i++) {
      const m = E.uciToMove(state, moves[i]);
      if (!m) { cursor = i; moves.length = i; break; }
      E.applyMoveInPlace(state, m);
      lastMove = m;
      historyKeys.push(E.positionKey(state));
    }
    gameStatus = E.getGameStatus(state, historyKeys);
    if (pvpMode === 'online' || cursor >= moves.length) reviewingHistory = false;
  }

  function saveState() {
    if (pvpMode !== 'ai') return;
    safeStorageSet(STATE_KEY, JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      startFen, moves, cursor, playerSide, level
    }));
  }

  function loadState() {
    try {
      const raw = JSON.parse(safeStorageGet(STATE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return false;
      if ('schemaVersion' in raw && (typeof raw.schemaVersion !== 'number' || raw.schemaVersion > SCHEMA_VERSION)) return false;
      if (typeof raw.startFen === 'string' && E.parseFen(raw.startFen)) startFen = raw.startFen;
      if (Array.isArray(raw.moves)) moves = raw.moves.filter(m => typeof m === 'string');
      if (Number.isInteger(raw.cursor)) cursor = Math.max(0, Math.min(moves.length, raw.cursor));
      if (raw.playerSide === 'w' || raw.playerSide === 'b') playerSide = raw.playerSide;
      if (Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= MAX_LEVEL) {
        level = raw.level;
      }
      return true;
    } catch { return false; }
  }

  function abortAllSearch() {
    if (aiAbort) { aiAbort.aborted = true; aiAbort = null; }
    if (evalAbort) { evalAbort.aborted = true; evalAbort = null; }
    if (reviewAbort) { reviewAbort.aborted = true; reviewAbort = null; }
    aiThinking = false;
    evalRunning = false;
  }

  // --- SVG Helpers & Staunton Piece Renderer ---
  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }

  function sqToXY(sq) {
    const r = E.rowOf(sq), c = E.colOf(sq);
    const flipped = isBoardFlipped();
    const vr = flipped ? (7 - r) : r;
    const vc = flipped ? (7 - c) : c;
    return { x: vc * CELL + CELL / 2, y: vr * CELL + CELL / 2, rx: vc * CELL, ry: vr * CELL };
  }

  // Crisp pure-SVG Staunton chess silhouettes (45x45 coordinate space centered at 22.5,22.5)
  function createPieceSvgGroup(pieceChar, size = 48) {
    const white = E.isWhite(pieceChar);
    const t = pieceChar.toLowerCase();
    const fill = white ? '#fcf8ee' : '#2b2723';
    const stroke = white ? '#382c20' : '#181512';
    const detail = white ? '#382c20' : '#eadec8';
    const scale = size / 45;
    const g = svgEl('g', {
      transform: `translate(${-size / 2}, ${-size / 2}) scale(${scale})`,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });

    const add = (tag, attrs) => g.appendChild(svgEl(tag, attrs));
    const mainAttr = { fill, stroke, 'stroke-width': 1.65 };

    if (t === 'p') {
      add('path', { ...mainAttr, d: 'M22.5 9c-2.2 0-4 1.8-4 4 0 .9.3 1.7.8 2.4-1.9 1.1-3.3 3.2-3.3 5.6 0 2 .9 3.8 2.4 5-3 1.1-7.4 5.5-7.4 13.5h23c0-8-4.4-12.4-7.4-13.5 1.5-1.2 2.4-3 2.4-5 0-2.4-1.4-4.5-3.3-5.6.5-.7.8-1.5.8-2.4 0-2.2-1.8-4-4-4z' });
    } else if (t === 'r') {
      add('path', { ...mainAttr, d: 'M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5' });
      add('path', { ...mainAttr, d: 'M34 14l-3 3H14l-3-3' });
      add('path', { ...mainAttr, d: 'M31 17v12.5H14V17' });
      add('path', { ...mainAttr, d: 'M31 29.5l1.5 2.5h-20l1.5-2.5' });
      if (!white) {
        add('path', { fill: 'none', stroke: detail, 'stroke-width': 1.1, d: 'M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23' });
      }
    } else if (t === 'n') {
      add('path', { ...mainAttr, d: 'M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21' });
      add('path', { ...mainAttr, d: 'M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3' });
      add('circle', { cx: 15, cy: 15.5, r: 1.1, fill: detail, stroke: 'none' });
      if (!white) add('path', { fill: 'none', stroke: detail, 'stroke-width': 1, d: 'M24.5 10.4c8.5 1.5 12.2 8.2 12.5 27.6' });
    } else if (t === 'b') {
      add('path', { ...mainAttr, d: 'M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z' });
      add('path', { ...mainAttr, d: 'M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z' });
      add('circle', { ...mainAttr, cx: 22.5, cy: 8, r: 2.5 });
      add('path', { fill: 'none', stroke: detail, 'stroke-width': 1.35, d: 'M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5' });
    } else if (t === 'q') {
      for (const [cx, cy] of [[6, 12], [14, 9], [22.5, 8], [31, 9], [39, 12]]) {
        add('circle', { ...mainAttr, cx, cy, r: 2.3 });
      }
      add('path', { ...mainAttr, d: 'M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z' });
      add('path', { ...mainAttr, d: 'M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z' });
      add('path', { fill: 'none', stroke: detail, 'stroke-width': 1.2, d: 'M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0' });
    } else if (t === 'k') {
      add('path', { fill: 'none', stroke: stroke, 'stroke-width': 2.1, d: 'M22.5 11.6V6M20 8h5' });
      add('path', { ...mainAttr, d: 'M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5' });
      add('path', { ...mainAttr, d: 'M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z' });
      add('path', { fill: 'none', stroke: detail, 'stroke-width': 1.2, d: 'M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0' });
    }
    return g;
  }

  function renderBoard() {
    const activeBoard = mode === 'setup' ? setupBoard : state.board;
    boardSvg.innerHTML = '';

    // 8x8 warm wood squares + subtle edge coordinates
    const flipped = isBoardFlipped();
    const gridGroup = svgEl('g');
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = E.sqOf(r, c);
        const { rx, ry } = sqToXY(sq);
        const isLight = (r + c) % 2 === 0;
        let fill = isLight ? '#f0d9b5' : '#b58863';
        if (mode !== 'setup' && lastMove && (sq === lastMove.from || sq === lastMove.to)) {
          fill = isLight ? '#e8df9e' : '#c4ae5e';
        }
        if ((mode !== 'setup' && sq === selectedSq) || (mode === 'setup' && sq === setupSelectedSq)) {
          fill = isLight ? '#cfe2d4' : '#7ea08b';
        }
        gridGroup.appendChild(svgEl('rect', { x: rx, y: ry, width: CELL, height: CELL, fill }));

        // Rank numbers on left visual column
        const vc = flipped ? (7 - c) : c;
        const vr = flipped ? (7 - r) : r;
        const coordColor = isLight ? '#99704c' : '#efe0c2';
        if (vc === 0) {
          const rt = svgEl('text', {
            x: rx + 4, y: ry + 13, fill: coordColor, 'font-size': 10.5, 'font-weight': 700,
            'font-family': 'system-ui, sans-serif', opacity: 0.85
          });
          rt.textContent = String(8 - r);
          gridGroup.appendChild(rt);
        }
        if (vr === 7) {
          const ft = svgEl('text', {
            x: rx + CELL - 4, y: ry + CELL - 4, 'text-anchor': 'end', fill: coordColor,
            'font-size': 10.5, 'font-weight': 700, 'font-family': 'system-ui, sans-serif', opacity: 0.85
          });
          ft.textContent = FILES[c];
          gridGroup.appendChild(ft);
        }
      }
    }
    boardSvg.appendChild(gridGroup);

    // Last move subtle curved dashed trail (omitted from clean share images)
    if (mode !== 'setup' && lastMove) {
      const lastGroup = svgEl('g', { 'data-share-omit': '1', 'pointer-events': 'none' });
      const a = sqToXY(lastMove.from), b = sqToXY(lastMove.to);
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist, uy = dy / dist;
      const nx = -uy, ny = ux;
      const bow = Math.min(26, Math.max(12, dist * 0.14));
      const sx = a.x + ux * 16, sy = a.y + uy * 16;
      const ex = b.x - ux * 20, ey = b.y - uy * 20;
      const mx = (sx + ex) / 2 + nx * bow, my = (sy + ey) / 2 + ny * bow;
      lastGroup.appendChild(svgEl('path', {
        d: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`,
        fill: 'none', stroke: '#3d5a4c', 'stroke-width': 2.4,
        'stroke-dasharray': '5 5', 'stroke-linecap': 'round', opacity: 0.65
      }));
      const tdx = ex - mx, tdy = ey - my;
      const td = Math.hypot(tdx, tdy) || 1;
      const tux = tdx / td, tuy = tdy / td;
      const tnx = -tuy, tny = tux;
      const tipX = ex + tux * 3, tipY = ey + tuy * 3;
      const baseX = tipX - tux * 8, baseY = tipY - tuy * 8;
      lastGroup.appendChild(svgEl('polygon', {
        points: `${tipX},${tipY} ${baseX + tnx * 4.2},${baseY + tny * 4.2} ${baseX - tnx * 4.2},${baseY - tny * 4.2}`,
        fill: '#3d5a4c', opacity: 0.72
      }));
      boardSvg.appendChild(lastGroup);
    }

    // Legal targets
    const legalTargets = new Set();
    const canMoveNow = (mode === 'play' && state.turn === playerSide && !aiThinking && !gameStatus.over) ||
      (mode === 'study' && !gameStatus.over);
    if (canMoveNow && selectedSq >= 0) {
      for (const m of E.generateLegalMoves(state)) {
        if (m.from === selectedSq) legalTargets.add(m.to);
      }
    } else if (mode === 'setup' && setupSelectedTray) {
      for (let sq = 0; sq < 64; sq++) {
        if (E.isValidSetupSquare(setupSelectedTray, sq)) legalTargets.add(sq);
      }
    } else if (mode === 'setup' && setupSelectedSq >= 0 && setupBoard[setupSelectedSq]) {
      const p = setupBoard[setupSelectedSq];
      for (let sq = 0; sq < 64; sq++) {
        if (sq !== setupSelectedSq && E.isValidSetupSquare(p, sq)) legalTargets.add(sq);
      }
    }

    // Pieces
    const piecesGroup = svgEl('g');
    for (let sq = 0; sq < 64; sq++) {
      const p = activeBoard[sq];
      if (!p) continue;
      const { x, y } = sqToXY(sq);
      const isSelected = (mode !== 'setup' && sq === selectedSq) || (mode === 'setup' && sq === setupSelectedSq);
      const g = svgEl('g', { transform: `translate(${x}, ${y + (isSelected ? -2.5 : 0)})` });

      // Crimson halo around King in check
      if (mode !== 'setup' && gameStatus.inCheck && p === (state.turn === 'w' ? 'K' : 'k')) {
        g.appendChild(svgEl('circle', {
          cx: 0, cy: 0, r: 26,
          fill: 'rgba(181, 43, 39, 0.22)', stroke: '#b52b27', 'stroke-width': 2.6,
          'data-share-omit': '1'
        }));
      }

      const pieceSvg = createPieceSvgGroup(p, 50);
      if (mode === 'play' && pvpMode === 'local' && localOrient === 'face') {
        const topSide = localFlipped ? 'w' : 'b';
        if (E.sideOf(p) === topSide) pieceSvg.setAttribute('transform', 'rotate(180)');
      }
      g.appendChild(pieceSvg);

      if (mode !== 'setup' && legalTargets.has(sq)) {
        g.appendChild(svgEl('circle', {
          cx: 0, cy: 0, r: 26, fill: 'none', stroke: '#b52b27', 'stroke-width': 3, opacity: 0.78,
          'data-share-omit': '1'
        }));
      }
      piecesGroup.appendChild(g);
    }
    boardSvg.appendChild(piecesGroup);

    // Captured piece subtle corner badge
    if (mode !== 'setup' && lastMove && lastMove.captured) {
      const capGroup = svgEl('g', { 'data-share-omit': '1', 'pointer-events': 'none' });
      const dest = sqToXY(lastMove.to);
      const bx = Math.min(466, dest.x + 19);
      const by = Math.max(14, dest.y - 19);
      capGroup.appendChild(svgEl('circle', {
        cx: bx, cy: by, r: 11, fill: '#fbf7ee', stroke: '#8f8372', 'stroke-width': 1.25, opacity: 0.94
      }));
      const mini = svgEl('g', { transform: `translate(${bx}, ${by})` });
      mini.appendChild(createPieceSvgGroup(lastMove.captured, 16));
      capGroup.appendChild(mini);
      capGroup.appendChild(svgEl('line', {
        x1: bx - 7, y1: by + 7, x2: bx + 7, y2: by - 7,
        stroke: '#b52b27', 'stroke-width': 1.3, opacity: 0.55
      }));
      boardSvg.appendChild(capGroup);
    }

    // Legal target dots
    const dotsGroup = svgEl('g', { 'data-share-omit': '1', 'pointer-events': 'none' });
    for (const sq of legalTargets) {
      if (activeBoard[sq] && mode !== 'setup') continue;
      const { x, y } = sqToXY(sq);
      dotsGroup.appendChild(svgEl('circle', {
        cx: x, cy: y, r: mode === 'setup' ? 6 : 7.5,
        fill: mode === 'setup' ? 'rgba(61, 90, 76, 0.36)' : 'rgba(61, 90, 76, 0.58)'
      }));
    }
    boardSvg.appendChild(dotsGroup);

    // Guess-mode progressive hint overlay (Level 1: piece origin ring; Level 2: dashed gold arrow)
    if (mode === 'study' && studyGuessMode && !studyBranch && studyGuessHintLevel >= 1 && studyData && studyCursor < studyData.moves.length) {
      const hintMove = E.uciToMove(state, studyData.moves[studyCursor]);
      if (hintMove) {
        const hintGroup = svgEl('g', { 'pointer-events': 'none', 'data-share-omit': '1' });
        const ha = sqToXY(hintMove.from);
        hintGroup.appendChild(svgEl('circle', {
          cx: ha.x, cy: ha.y, r: 26, fill: 'none', stroke: '#c0841a',
          'stroke-width': 3, 'stroke-dasharray': '5 4', opacity: 0.94
        }));
        if (studyGuessHintLevel >= 2) {
          const hb = sqToXY(hintMove.to);
          const hdx = hb.x - ha.x, hdy = hb.y - ha.y;
          const hdist = Math.hypot(hdx, hdy) || 1;
          const hux = hdx / hdist, huy = hdy / hdist;
          hintGroup.appendChild(svgEl('line', {
            x1: ha.x + hux * 16, y1: ha.y + huy * 16,
            x2: hb.x - hux * 18, y2: hb.y - huy * 18,
            stroke: '#c0841a', 'stroke-width': 3.6, 'stroke-dasharray': '6 5',
            'stroke-linecap': 'round', opacity: 0.92
          }));
          hintGroup.appendChild(svgEl('circle', {
            cx: hb.x, cy: hb.y, r: 26, fill: 'none', stroke: '#c0841a',
            'stroke-width': 2.6, 'stroke-dasharray': '4 3', opacity: 0.92
          }));
        }
        boardSvg.appendChild(hintGroup);
      }
    }

    // Evaluation arrows + clickable ranked win% badges
    let evalPillsGroup = null;
    const isEvalTurnOk = pvpMode === 'local' || state.turn === playerSide;
    const isGameEnded = gameStatus.over || Boolean(pvpOutcome);
    const hideEvalForGuess = mode === 'study' && studyGuessMode && !studyBranch;
    const showEvalNow = evalEnabled && evalArrows.length > 0 && !aiThinking && !isGameEnded && !hideEvalForGuess &&
      ((mode === 'play' && isEvalTurnOk) || mode === 'study');
    if (showEvalNow) {
      const evalGroup = svgEl('g', { 'pointer-events': 'none', 'data-share-omit': '1' });
      evalPillsGroup = svgEl('g', { 'data-share-omit': '1' });

      // Book next-move gold dashed indicator in Study Mode
      if (mode === 'study' && !studyBranch && studyData && studyCursor < studyData.moves.length) {
        const bookMove = E.uciToMove(state, studyData.moves[studyCursor]);
        if (bookMove) {
          const ba = sqToXY(bookMove.from), bb = sqToXY(bookMove.to);
          const bdx = bb.x - ba.x, bdy = bb.y - ba.y;
          const bdist = Math.hypot(bdx, bdy) || 1;
          const bux = bdx / bdist, buy = bdy / bdist;
          evalGroup.appendChild(svgEl('line', {
            x1: ba.x + bux * 16, y1: ba.y + buy * 16,
            x2: bb.x - bux * 18, y2: bb.y - buy * 18,
            stroke: '#c0841a', 'stroke-width': 3.4, 'stroke-dasharray': '6 5',
            'stroke-linecap': 'round', opacity: 0.88
          }));
          evalGroup.appendChild(svgEl('circle', {
            cx: bb.x, cy: bb.y, r: 26, fill: 'none', stroke: '#c0841a',
            'stroke-width': 2.4, 'stroke-dasharray': '4 3', opacity: 0.9
          }));
        }
      }

      const palette = ['#2a6b52', '#4a6a78', '#7d6b4f', '#8a8275', '#8a8275'];
      const rankMarks = ['①', '②', '③', '④', '⑤'];
      const widths = [5.4, 4.0, 3.0, 2.6, 2.6];
      const opacities = [0.9, 0.76, 0.62, 0.55, 0.55];
      const placedPills = [];

      const drawPill = (cx, cy, text, rankIdx, move) => {
        let px = cx, py = cy;
        for (const p of placedPills) {
          if (Math.abs(px - p.x) < 50 && Math.abs(py - p.y) < 22) {
            py += (py >= p.y ? 22 : -22);
          }
        }
        px = Math.max(28, Math.min(452, px));
        py = Math.max(14, Math.min(466, py));
        placedPills.push({ x: px, y: py });

        const pillW = 50, pillH = 21;
        const fill = palette[Math.min(rankIdx, palette.length - 1)];
        const pillG = svgEl('g', { style: 'cursor: pointer' });
        pillG.dataset.evalFrom = String(move.from);
        pillG.dataset.evalTo = String(move.to);
        if (move.promo) pillG.dataset.evalPromo = move.promo;
        pillG.appendChild(svgEl('rect', {
          x: px - pillW / 2, y: py - pillH / 2, width: pillW, height: pillH, rx: 10.5,
          fill, stroke: '#fffef9', 'stroke-width': 1.6, opacity: rankIdx === 0 ? 0.98 : 0.92
        }));
        const pctTxt = svgEl('text', {
          x: px, y: py + 4, 'text-anchor': 'middle', fill: '#ffffff',
          'font-size': 11, 'font-weight': 700, 'font-family': 'system-ui, sans-serif',
          'pointer-events': 'none'
        });
        pctTxt.textContent = text;
        pillG.appendChild(pctTxt);
        evalPillsGroup.appendChild(pillG);
      };

      const drawArrow = (a, b, color, width, opacity, curveOffset) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist, uy = dy / dist;
        const nx = -uy, ny = ux;
        const sx = a.x + ux * 18, sy = a.y + uy * 18;
        const ex = b.x - ux * 20, ey = b.y - uy * 20;
        if (curveOffset) {
          const mx = (sx + ex) / 2 + nx * curveOffset;
          const my = (sy + ey) / 2 + ny * curveOffset;
          evalGroup.appendChild(svgEl('path', {
            d: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`,
            fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', opacity
          }));
          const tdx = ex - mx, tdy = ey - my;
          const td = Math.hypot(tdx, tdy) || 1;
          const tux = tdx / td, tuy = tdy / td;
          const tnx = -tuy, tny = tux;
          const tipX = ex + tux * 5, tipY = ey + tuy * 5;
          const baseX = tipX - tux * 11, baseY = tipY - tuy * 11;
          evalGroup.appendChild(svgEl('polygon', {
            points: `${tipX},${tipY} ${baseX + tnx * 5.5},${baseY + tny * 5.5} ${baseX - tnx * 5.5},${baseY - tny * 5.5}`,
            fill: color, opacity
          }));
        } else {
          evalGroup.appendChild(svgEl('line', {
            x1: sx, y1: sy, x2: ex, y2: ey, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', opacity
          }));
          const headLen = width > 4 ? 12 : 10;
          const tipX = ex + ux * 5, tipY = ey + uy * 5;
          const baseX = tipX - ux * headLen, baseY = tipY - tuySafe(uy) * headLen;
          evalGroup.appendChild(svgEl('polygon', {
            points: `${tipX},${tipY} ${baseX + nx * (headLen * 0.5)},${baseY + ny * (headLen * 0.5)} ${baseX - nx * (headLen * 0.5)},${baseY - ny * (headLen * 0.5)}`,
            fill: color, opacity
          }));
        }
      };
      function tuySafe(v) { return v; }

      const formatPillText = (idx, item) => {
        const mark = rankMarks[idx] || String(idx + 1);
        if (item.mate !== null && item.mate !== undefined) {
          return `${mark} ${item.mate > 0 ? '#' : '-#'}${Math.abs(item.mate)}`;
        }
        return `${mark} ${item.winPct}%`;
      };

      if (selectedSq >= 0) {
        const best = evalArrows[0];
        drawArrow(sqToXY(best.move.from), sqToXY(best.move.to), palette[0], 4.6, 0.78, 0);
        for (let i = evalArrows.length - 1; i >= 0; i--) {
          const item = evalArrows[i];
          const dest = sqToXY(item.move.to);
          const isCap = Boolean(activeBoard[item.move.to]);
          drawPill(dest.x, isCap ? dest.y - 19 : dest.y, formatPillText(i, item), i, item.move);
        }
      } else {
        const raySeen = new Map();
        const curveOffsets = evalArrows.map(item => {
          const rk = `${item.move.from}:${Math.sign(E.rowOf(item.move.to) - E.rowOf(item.move.from))},${Math.sign(E.colOf(item.move.to) - E.colOf(item.move.from))}`;
          const n = raySeen.get(rk) || 0;
          raySeen.set(rk, n + 1);
          return n === 0 ? 0 : (n % 2 === 1 ? 1 : -1) * 22;
        });
        for (let i = evalArrows.length - 1; i >= 0; i--) {
          const item = evalArrows[i];
          drawArrow(sqToXY(item.move.from), sqToXY(item.move.to), palette[Math.min(i, palette.length - 1)], widths[i] || 2.8, opacities[i] || 0.62, curveOffsets[i]);
        }
        for (let i = 0; i < evalArrows.length; i++) {
          const item = evalArrows[i];
          const dest = sqToXY(item.move.to);
          const isCap = Boolean(activeBoard[item.move.to]);
          drawPill(dest.x, isCap ? dest.y - 19 : dest.y, formatPillText(i, item), i, item.move);
        }
      }
      boardSvg.appendChild(evalGroup);
    }

    // 64 hit targets
    const hitGroup = svgEl('g');
    for (let sq = 0; sq < 64; sq++) {
      const { rx, ry } = sqToXY(sq);
      const hit = svgEl('rect', {
        x: rx, y: ry, width: CELL, height: CELL, fill: 'transparent', style: 'cursor: pointer'
      });
      hit.dataset.sq = String(sq);
      hitGroup.appendChild(hit);
    }
    boardSvg.appendChild(hitGroup);
    if (evalPillsGroup) boardSvg.appendChild(evalPillsGroup);
  }

  function syncTopLevelIndicator() {
    const t = T();
    const mb = el('modeBadge');
    if (mb) {
      if (mode === 'setup') {
        mb.className = 'mode-badge is-endgame';
        mb.textContent = t.modeTagSetup;
      } else if (mode === 'study') {
        mb.className = 'mode-badge is-study';
        mb.textContent = studyGuessMode ? t.modeTagGuess : t.modeTagStudy;
      } else if (pvpMode === 'online') {
        mb.className = 'mode-badge is-pvp';
        mb.textContent = pvpSpectator ? t.modeTagSpectator : t.modeTagOnline;
      } else if (pvpMode === 'local') {
        mb.className = 'mode-badge is-pvp';
        mb.textContent = t.modeTagLocal;
      } else if (startFen !== E.INITIAL_FEN) {
        mb.className = 'mode-badge is-endgame';
        mb.textContent = t.modeTagEndgame;
      } else {
        mb.className = 'mode-badge';
        mb.textContent = '';
      }
    }
    if (mode === 'study' || mode === 'setup') {
      levelSelect.hidden = false;
      levelSelect.disabled = true;
      levelSelect.innerHTML = '';
      levelSelect.add(new Option(mode === 'study' ? t.modeBadgeStudy : t.modeBadgeSetup, 'mode'));
      if (el('pvpRoomBadge')) el('pvpRoomBadge').hidden = true;
      if (el('localOrientSelect')) el('localOrientSelect').hidden = true;
      if (el('pvpRulesBtn')) el('pvpRulesBtn').hidden = true;
      return;
    }
    levelSelect.disabled = false;
    if (levelSelect.options.length !== CFG.levels.length) populateLevels();
  }

  function describeMoveList(baseFen, uciList) {
    const st = E.parseFen(baseFen) || E.parseFen(E.INITIAL_FEN);
    const out = [];
    for (const u of uciList) {
      const m = E.uciToMove(st, u);
      if (!m) break;
      const side = st.turn;
      const fullmove = st.fullmove;
      const san = E.moveToSan(st, m);
      const cap = m.captured || '';
      E.applyMoveInPlace(st, m);
      out.push({ san, side, cap, fullmove });
    }
    return out;
  }

  function formatEvalScore(item) {
    if (!item) return '';
    if (item.mate !== null && item.mate !== undefined) {
      return (item.mate > 0 ? '#' : '-#') + Math.abs(item.mate);
    }
    if (Math.abs(item.score) >= 18000) {
      return item.score > 0 ? '#1' : '-#1';
    }
    const pawns = (item.score / 100).toFixed(1);
    return (item.score >= 0 ? '+' : '') + pawns;
  }

  function formatEvalMeta(t) {
    if (!evalEnabled) return '';
    if (evalRunning && evalDepth === 0) {
      const ready = typeof AI.isReady === 'function' && AI.isReady();
      return ready ? (t.sfAnalyzing || 'SF19…') : (t.sfLoading || 'Loading SF19…');
    }
    if (evalDepth > 0) {
      const topScore = evalArrows.length > 0 ? formatEvalScore(evalArrows[0]) : '';
      const depthTag = `SF19 d${evalDepth}${evalRunning ? '…' : ''}`;
      return topScore ? `${depthTag} · ${topScore}` : depthTag;
    }
    return '';
  }

  function appendPairedMoves(container, items, count, makeChip) {
    let i = 0;
    while (i < count) {
      const it = items[i];
      const pair = document.createElement('div');
      pair.className = 'move-pair';
      const num = document.createElement('span');
      num.className = 'move-num';
      num.textContent = `${it.fullmove}.`;
      pair.appendChild(num);
      if (it.side === 'w') {
        pair.appendChild(makeChip(it, i));
        i++;
        if (i < count && items[i].side === 'b' && items[i].fullmove === it.fullmove) {
          pair.appendChild(makeChip(items[i], i));
          i++;
        }
      } else {
        const ell = document.createElement('span');
        ell.className = 'move-ellipsis';
        ell.textContent = '…';
        pair.appendChild(ell);
        pair.appendChild(makeChip(it, i));
        i++;
      }
      container.appendChild(pair);
    }
  }

  function renderMoveLog() {
    const logEl = el('moveLog');
    if (!logEl) return;
    if (mode !== 'play' || moves.length === 0) {
      logEl.hidden = true;
      logEl.innerHTML = '';
      return;
    }
    logEl.hidden = false;
    const t = T();
    logEl.innerHTML = '';
    const items = describeMoveList(startFen, moves);
    appendPairedMoves(logEl, items, items.length, (it, i) => {
      const ply = i + 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-chip' + (it.side === 'w' ? ' is-white-side' : ' is-black') + (ply === cursor ? ' active' : '') + (ply > cursor ? ' is-future' : '');
      const txt = document.createElement('span');
      txt.textContent = it.san;
      btn.appendChild(txt);
      if (it.cap) {
        const badge = document.createElement('span');
        badge.className = 'cap-tag';
        badge.textContent = `${t.capturePrefix}${E.PIECE_SYMBOLS[it.cap]}`;
        btn.appendChild(badge);
      }
      if (pvpMode !== 'online') {
        btn.onclick = () => {
          abortAllSearch();
          cursor = ply;
          reviewingHistory = (cursor < moves.length);
          selectedSq = -1;
          evalArrows = [];
          rebuildPosition();
          updateStatusAndButtons();
          renderBoard();
          if (evalEnabled && !gameStatus.over) refreshEvaluation();
        };
      }
      return btn;
    });
    const activeChip = logEl.querySelector('.move-chip.active');
    if (activeChip && activeChip.scrollIntoView) {
      activeChip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  // --- Status & Controls ---
  function updateStatusAndButtons() {
    const t = T();
    syncTopLevelIndicator();
    if (mode === 'setup') {
      statusText.className = '';
      statusText.textContent = t.setupBanner;
      statusMeta.textContent = setupTurn === 'w' ? t.whiteFirst : t.blackFirst;
      playBar.hidden = true;
      setupBar.hidden = false;
      studyBar.hidden = true;
      if (el('moveLog')) el('moveLog').hidden = true;
      if (el('resumeAiBtn')) el('resumeAiBtn').hidden = true;
      el('backToStudyBtn').hidden = true;
      el('setupSideBtn').textContent = setupPlayerSide === 'w' ? t.youPlayWhite : t.youPlayBlack;
      el('setupTurnBtn').textContent = setupTurn === 'w' ? t.whiteFirst : t.blackFirst;
      renderSetupTrays();
      return;
    }

    if (mode === 'study' && studyData) {
      playBar.hidden = true;
      setupBar.hidden = true;
      studyBar.hidden = false;
      if (el('moveLog')) el('moveLog').hidden = true;
      if (el('resumeAiBtn')) el('resumeAiBtn').hidden = true;
      el('backToStudyBtn').hidden = true;
      statusText.className = gameStatus.inCheck ? 'check-alert' : '';
      const sideLabel = state.turn === 'w' ? t.sideWhite : t.sideBlack;
      const total = studyData.moves.length;
      if (studyGuessMode && !studyBranch && studyCursor < total) {
        statusText.textContent = t.studyGuessPrompt
          .replace('{hits}', String(studyGuessHits))
          .replace('{tries}', String(studyGuessTries));
      } else if (studyBranch) {
        statusText.textContent = t.studyBranchBanner
          .replace('{n}', String(studyBranch.basePly))
          .replace('{side}', sideLabel);
      } else if (gameStatus.over) {
        statusText.textContent = gameStatus.winner === 'w' ? t.studyWhiteWins : (gameStatus.winner === 'b' ? t.studyBlackWins : t.drawGeneric);
      } else {
        const capSuffix = (lastMove && lastMove.captured)
          ? ' · ' + t.capturedNote.replace('{piece}', E.PIECE_SYMBOLS[lastMove.captured])
          : '';
        statusText.textContent = `${t.studyModeBadge} · ${sideLabel}${capSuffix}`;
      }
      const studyEvalMeta = (!gameStatus.over && !(studyGuessMode && !studyBranch)) ? formatEvalMeta(t) : '';
      const totalMoves = Math.ceil(total / 2);
      const curMove = Math.ceil(studyCursor / 2);
      statusMeta.textContent = studyEvalMeta || (studyBranch
        ? `${Math.ceil(studyBranch.basePly / 2)}+${studyBranch.moves.length} / ${totalMoves}`
        : `${curMove} / ${totalMoves}`);
      renderStudyPanel();
      return;
    }

    playBar.hidden = false;
    setupBar.hidden = true;
    studyBar.hidden = true;
    playBar.classList.toggle('eval-open', evalEnabled && pvpMode !== 'online');
    const evalSlot = el('evalSlot');
    const selfSel = el('evalSelfSelect');
    const oppSel = el('evalOpponentSelect');
    if (evalSlot && selfSel && oppSel) {
      if (pvpMode === 'online') {
        evalSlot.className = 'eval-slot is-single';
        selfSel.hidden = true;
        oppSel.hidden = true;
      } else if (pvpMode === 'local') {
        evalSlot.className = 'eval-slot is-triple';
        selfSel.hidden = false;
        oppSel.hidden = false;
        selfSel.className = 'eval-mini-sel is-white-side';
        oppSel.className = 'eval-mini-sel is-black';
      } else {
        evalSlot.className = 'eval-slot is-pair';
        selfSel.hidden = false;
        oppSel.hidden = true;
        selfSel.className = 'eval-mini-sel ' + (playerSide === 'w' ? 'is-white-side' : 'is-black');
      }
    }
    el('backToStudyBtn').hidden = !studyReturnPoint || pvpMode !== 'ai';
    statusText.className = '';

    const roomBadge = el('pvpRoomBadge');
    const localOrientSel = el('localOrientSelect');
    const rulesBtn = el('pvpRulesBtn');
    if (pvpMode === 'online') {
      levelSelect.hidden = true;
      localOrientSel.hidden = true;
      roomBadge.hidden = false;
      roomBadge.className = 'pvp-badge' + (pvpConnected ? '' : ' is-warn');
      let badgeTxt = (pvpConnected ? '● ' : '○ ') + t.pvpRoomBadge.replace('{code}', pvpRoomCode || '----');
      if (pvpSpectator) badgeTxt += ' · ' + t.modeTagSpectator;
      else if (pvpSpectatorCount > 0) badgeTxt += ' · ' + t.pvpSpectatorCount.replace('{n}', String(pvpSpectatorCount));
      roomBadge.textContent = badgeTxt;
      rulesBtn.hidden = pvpSpectator;
    } else if (pvpMode === 'local') {
      levelSelect.hidden = true;
      roomBadge.hidden = false;
      roomBadge.className = 'pvp-badge is-local';
      roomBadge.textContent = t.pvpLocalBadge;
      localOrientSel.hidden = false;
      localOrientSel.value = localOrient;
      rulesBtn.hidden = true;
    } else {
      levelSelect.hidden = false;
      roomBadge.hidden = true;
      localOrientSel.hidden = true;
      rulesBtn.hidden = true;
    }

    el('pvpOppAssistBar').hidden = !(pvpMode === 'online' && pvpOppAssistActive);
    if (pvpMode === 'online' && pvpOppAssistActive) {
      el('pvpOppAssistBar').textContent = '◎ ' + t.pvpOppAssistOn;
    }

    const setBtn = (btn, icon, label) => {
      const iEl = btn.querySelector('.btn-icon');
      const lEl = btn.querySelector('.btn-label');
      if (iEl) iEl.textContent = icon;
      if (lEl) lEl.textContent = label;
    };
    if (pvpMode === 'online' && pvpSpectator) {
      undoBtn.hidden = true;
      redoBtn.hidden = true;
      setBtn(swapBtn, '⇅', t.pvpFlipBoard);
      setBtn(evalBtn, '◎', t.evaluate);
      setBtn(menuBtn, '☰', t.pvpRoomMenu);
      if (el('newGameQuickBtn')) el('newGameQuickBtn').hidden = true;
    } else if (pvpMode === 'online') {
      undoBtn.hidden = false;
      redoBtn.hidden = false;
      setBtn(undoBtn, '↶', t.pvpReqUndo);
      setBtn(redoBtn, '⚑', t.pvpDrawResign);
      setBtn(swapBtn, '⇅', t.pvpReqSwap);
      setBtn(evalBtn, '◎', t.evaluate);
      setBtn(menuBtn, '☰', t.pvpRoomMenu);
      if (el('newGameQuickBtn')) el('newGameQuickBtn').hidden = true;
    } else if (pvpMode === 'local') {
      undoBtn.hidden = false;
      redoBtn.hidden = false;
      setBtn(undoBtn, '↶', t.undo);
      setBtn(redoBtn, '↷', t.redo);
      setBtn(swapBtn, '⇅', t.pvpFlipBoard);
      setBtn(evalBtn, '◎', t.evaluate);
      setBtn(menuBtn, '☰', t.modesMenu);
      if (el('newGameQuickBtn')) el('newGameQuickBtn').hidden = false;
    } else {
      undoBtn.hidden = false;
      redoBtn.hidden = false;
      setBtn(undoBtn, '↶', t.undo);
      setBtn(redoBtn, '↷', t.redo);
      setBtn(swapBtn, '⇅', t.swap);
      setBtn(evalBtn, '◎', t.evaluate);
      setBtn(menuBtn, '☰', t.modesMenu);
      if (el('newGameQuickBtn')) el('newGameQuickBtn').hidden = false;
    }

    const effectiveOver = gameStatus.over || Boolean(pvpOutcome);
    if (el('quickShareBtn')) el('quickShareBtn').classList.toggle('is-highlight', mode === 'play' && effectiveOver);
    const showResumeAi = reviewingHistory && pvpMode === 'ai' && !effectiveOver && state.turn !== playerSide;
    if (el('resumeAiBtn')) el('resumeAiBtn').hidden = !showResumeAi;
    if (reviewingHistory && pvpMode !== 'online' && !effectiveOver) {
      const sideLabel = state.turn === 'w' ? t.sideWhite : t.sideBlack;
      statusText.textContent = (pvpMode === 'ai' && state.turn !== playerSide)
        ? t.moveLogReviewAi.replace('{n}', String(cursor)).replace('{side}', sideLabel)
        : t.moveLogReviewYou.replace('{n}', String(cursor)).replace('{side}', sideLabel);
    } else if (pvpOutcome) {
      if (pvpOutcome.reason === 'draw') statusText.textContent = t.pvpDrawAgreed;
      else if (pvpOutcome.winner === playerSide) statusText.textContent = t.pvpResignedOpp;
      else statusText.textContent = t.pvpResignedYou;
    } else if (gameStatus.over) {
      if (gameStatus.winner === null) {
        statusText.textContent = t['draw_' + gameStatus.reason] || t.drawGeneric;
      } else if (pvpMode === 'local') {
        statusText.textContent = gameStatus.winner === 'w' ? t.studyWhiteWins : t.studyBlackWins;
      } else if (gameStatus.winner === playerSide) {
        statusText.textContent = t.winCheckmate;
      } else {
        statusText.textContent = t.loseCheckmate;
      }
    } else if (pvpMode === 'online') {
      if (pvpSpectator) {
        const turnSideLabel = state.turn === 'w' ? t.sideWhite : t.sideBlack;
        statusText.textContent = pvpConnected
          ? t.pvpSpectatingTurn.replace('{side}', turnSideLabel)
          : t.pvpStatusDisconnected;
      } else {
        const sideLabel = playerSide === 'w' ? t.sideWhite : t.sideBlack;
        if (!pvpConnected) {
          statusText.textContent = t.pvpStatusWaiting.replace('{code}', pvpRoomCode || '----');
        } else if (state.turn === playerSide) {
          if (gameStatus.inCheck) {
            statusText.className = 'check-alert';
            statusText.textContent = t.yourTurnCheck.replace('{side}', sideLabel);
          } else {
            statusText.textContent = t.pvpYourTurn.replace('{side}', sideLabel);
          }
        } else {
          statusText.textContent = t.pvpOppTurn;
        }
      }
    } else if (pvpMode === 'local') {
      const sideLabel = state.turn === 'w' ? t.sideWhite : t.sideBlack;
      if (gameStatus.inCheck) {
        statusText.className = 'check-alert';
        statusText.textContent = t.yourTurnCheck.replace('{side}', sideLabel);
      } else {
        statusText.textContent = t.pvpLocalTurn.replace('{side}', sideLabel);
      }
    } else if (aiThinking) {
      statusText.textContent = t.aiThinking;
    } else if (state.turn === playerSide) {
      const sideLabel = playerSide === 'w' ? t.sideWhite : t.sideBlack;
      const capSuffix = (lastMove && lastMove.captured)
        ? ' · ' + t.capturedNote.replace('{piece}', E.PIECE_SYMBOLS[lastMove.captured])
        : '';
      if (gameStatus.inCheck) {
        statusText.className = 'check-alert';
        statusText.textContent = t.yourTurnCheck.replace('{side}', sideLabel) + capSuffix;
      } else {
        statusText.textContent = t.yourTurn.replace('{side}', sideLabel) + capSuffix;
      }
    } else {
      statusText.textContent = t.aiTurn;
    }

    const evalMeta = (!aiThinking && !effectiveOver) ? formatEvalMeta(t) : '';
    const aiSfMeta = (aiThinking && level === MAX_LEVEL)
      ? ((typeof AI.isReady === 'function' && AI.isReady()) ? (t.sfAnalyzing || 'SF19…') : (t.sfLoading || 'Loading SF19…'))
      : '';
    statusMeta.textContent = aiSfMeta || evalMeta || t.moveCount.replace('{n}', String(cursor));
    renderMoveLog();

    if (pvpMode === 'online' && pvpSpectator) {
      undoBtn.disabled = true;
      redoBtn.disabled = true;
      swapBtn.disabled = false;
      evalBtn.setAttribute('aria-pressed', evalEnabled ? 'true' : 'false');
      evalBtn.disabled = effectiveOver;
    } else if (pvpMode === 'online') {
      undoBtn.disabled = !pvpConnected || cursor === 0 || pvpRules.undo === 'none' || effectiveOver;
      redoBtn.disabled = !pvpConnected || effectiveOver;
      swapBtn.disabled = !pvpConnected || effectiveOver;
      evalBtn.setAttribute('aria-pressed', evalEnabled ? 'true' : 'false');
      evalBtn.disabled = !pvpConnected || effectiveOver;
    } else if (pvpMode === 'local') {
      undoBtn.disabled = cursor === 0;
      redoBtn.disabled = cursor >= moves.length;
      swapBtn.disabled = false;
      evalBtn.setAttribute('aria-pressed', evalEnabled ? 'true' : 'false');
      evalBtn.disabled = effectiveOver;
    } else {
      undoBtn.disabled = cursor === 0 && !aiThinking;
      redoBtn.disabled = cursor >= moves.length || aiThinking;
      swapBtn.disabled = false;
      evalBtn.setAttribute('aria-pressed', evalEnabled ? 'true' : 'false');
      evalBtn.disabled = effectiveOver;
    }
    evalBtn.classList.toggle('is-thinking', Boolean(evalEnabled && evalRunning));
    syncEvalBar();
    syncReviewStrip();
  }

  function syncEvalBar() {
    const bar = el('evalBar');
    const fill = el('evalBarFill');
    if (!bar || !fill) return;
    const isGameEnded = gameStatus.over || Boolean(pvpOutcome);
    const show = evalEnabled && !isGameEnded && !(mode === 'study' && studyGuessMode && !studyBranch) && mode !== 'setup';
    bar.hidden = !show;
    if (!show) return;
    let whitePct = 50;
    if (evalArrows && evalArrows.length > 0 && typeof evalArrows[0].winPct === 'number') {
      const sidePct = Math.max(1, Math.min(99, evalArrows[0].winPct));
      whitePct = state.turn === 'w' ? sidePct : (100 - sidePct);
    }
    const isWide = window.matchMedia && window.matchMedia('(min-width: 720px) and (orientation: landscape)').matches;
    if (isWide) {
      fill.style.width = '100%';
      fill.style.height = `${whitePct}%`;
    } else {
      fill.style.height = '100%';
      fill.style.width = `${whitePct}%`;
    }
    const lbl = (T().evalBarLabel || 'White win rate {pct}%').replace('{pct}', String(Math.round(whitePct)));
    bar.setAttribute('title', lbl);
    bar.setAttribute('aria-label', lbl);
  }

  let reviewScanning = false;
  let reviewAbort = null;
  function syncReviewStrip() {
    const strip = el('reviewStrip');
    const btn = el('reviewMistakesBtn');
    if (!strip || !btn) return;
    const eligible = mode === 'play' && pvpMode === 'ai' && (gameStatus.over || Boolean(pvpOutcome)) && moves.length >= 4;
    strip.hidden = !eligible;
    if (!eligible && el('reviewResults')) {
      el('reviewResults').hidden = true;
      if (el('reviewCloseBtn')) el('reviewCloseBtn').hidden = true;
      if (el('reviewProgressText')) el('reviewProgressText').hidden = true;
    }
  }

  async function runPostgameReview() {
    if (reviewScanning) return;
    if (reviewAbort) reviewAbort.aborted = true;
    const token = { aborted: false };
    reviewAbort = token;
    reviewScanning = true;
    const t = T();
    const prog = el('reviewProgressText');
    const resBox = el('reviewResults');
    const closeBtn = el('reviewCloseBtn');
    const listEl = el('reviewList');
    const chartEl = el('reviewChart');
    const scanBtn = el('reviewMistakesBtn');
    if (scanBtn) scanBtn.disabled = true;
    if (prog) { prog.hidden = false; prog.textContent = t.reviewScanning.replace('{i}', '0').replace('{n}', String(moves.length)); }
    if (resBox) resBox.hidden = true;
    try {
      const st = E.parseFen(startFen) || E.parseFen(E.INITIAL_FEN);
      const winCurve = [];
      const drops = [];
      for (let i = 0; i < moves.length; i++) {
        if (token.aborted) return;
        const m = E.uciToMove(st, moves[i]);
        if (!m) break;
        const tr = st.turn;
        const fenBefore = E.stateToFen(st);
        const san = E.moveToSan(st, m);
        const topBefore = await AI.evaluateMovesAsync(st, -1, { profile: 'fast', timeMs: 110, limit: 1, signal: token });
        if (token.aborted) return;
        const bestSidePct = topBefore && topBefore[0] ? topBefore[0].winPct : 50;
        const bestUci = topBefore && topBefore[0] ? E.moveToUci(topBefore[0].move) : moves[i];
        const beforeWhitePct = tr === 'w' ? bestSidePct : (100 - bestSidePct);
        if (i === 0) winCurve.push(beforeWhitePct);

        E.applyMoveInPlace(st, m);
        const oppTr = st.turn;
        const topAfter = await AI.evaluateMovesAsync(st, -1, { profile: 'fast', timeMs: 110, limit: 1, signal: token });
        if (token.aborted) return;
        const afterOppPct = topAfter && topAfter[0] ? topAfter[0].winPct : 50;
        const afterWhitePct = oppTr === 'w' ? afterOppPct : (100 - afterOppPct);
        winCurve.push(afterWhitePct);

        if (tr === playerSide) {
          const drop = tr === 'w' ? (beforeWhitePct - afterWhitePct) : (afterWhitePct - beforeWhitePct);
          if (drop >= 8) {
            drops.push({ ply: i, san, drop: Math.round(drop), fen: fenBefore, bestUci, side: tr });
          }
        }
        if (prog) prog.textContent = t.reviewScanning.replace('{i}', String(i + 1)).replace('{n}', String(moves.length));
      }
      drops.sort((a, b) => b.drop - a.drop);
      const top3 = drops.slice(0, 3);
      for (const d of top3) {
        saveMistakeEntry({
          id: `m-${d.ply}-${d.bestUci}`,
          cat: 'mistakes',
          title: { en: `#${d.ply + 1} ${d.san} (−${d.drop}%)`, 'zh-TW': `第 ${d.ply + 1} 步 ${d.san}（−${d.drop}%）` },
          sub: { en: 'Game mistake', 'zh-TW': '實戰失誤' },
          fen: d.fen,
          side: d.side,
          moves: [d.bestUci]
        });
      }
      if (chartEl && winCurve.length > 1) {
        chartEl.innerHTML = '';
        chartEl.appendChild(svgEl('line', { x1: 0, y1: 22, x2: 280, y2: 22, stroke: 'var(--line)', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
        const pts = winCurve.map((pct, idx) => {
          const x = (idx / Math.max(1, winCurve.length - 1)) * 280;
          const y = 4 + ((100 - Math.max(0, Math.min(100, pct))) / 100) * 36;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        chartEl.appendChild(svgEl('polyline', { fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, points: pts }));
      }
      if (listEl) {
        listEl.innerHTML = '';
        if (top3.length === 0) {
          const empty = document.createElement('span');
          empty.className = 'muted';
          empty.textContent = t.reviewNone;
          listEl.appendChild(empty);
        } else {
          for (const d of top3) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'review-mistake-btn';
            b.textContent = t.reviewMistakeItem.replace('{ply}', String(d.ply + 1)).replace('{move}', d.san).replace('{drop}', String(d.drop));
            b.onclick = () => {
              abortAllSearch();
              cursor = d.ply;
              reviewingHistory = true;
              evalEnabled = true;
              selectedSq = -1;
              rebuildPosition();
              updateStatusAndButtons();
              renderBoard();
              refreshEvaluation();
            };
            listEl.appendChild(b);
          }
        }
      }
      if (resBox) resBox.hidden = false;
      if (closeBtn) closeBtn.hidden = false;
      if (prog) prog.hidden = true;
    } finally {
      reviewScanning = false;
      if (scanBtn) scanBtn.disabled = false;
    }
  }

  // --- Progressive Evaluation ---
  async function refreshEvaluation() {
    if (evalAbort) { evalAbort.aborted = true; evalAbort = null; }
    evalArrows = [];
    evalDepth = 0;
    evalRunning = false;
    const evalTurnAllowed = pvpMode === 'local' || pvpSpectator || reviewingHistory || state.turn === playerSide;
    const effectiveOver = gameStatus.over || Boolean(pvpOutcome);
    const onlineAssistOk = pvpMode !== 'online' || pvpSpectator || (PVP && PVP.canUseAssist(pvpRules, playerSide));
    const evalAllowed = evalEnabled && !aiThinking && !effectiveOver && onlineAssistOk &&
      ((mode === 'play' && evalTurnAllowed) || mode === 'study');
    if (!evalAllowed) {
      updateStatusAndButtons();
      renderBoard();
      return;
    }
    const token = { aborted: false };
    evalAbort = token;
    evalRunning = true;
    updateStatusAndButtons();
    const localWhiteLv = prefs.evalSelf;
    const localBlackLv = prefs.evalOpponent === 'auto' ? MAX_LEVEL : (Number(prefs.evalOpponent) || MAX_LEVEL);
    const computedSelfLv = mode === 'study' ? MAX_LEVEL
      : (pvpMode === 'online' ? MAX_LEVEL
        : (pvpMode === 'local' ? (state.turn === 'w' ? localWhiteLv : localBlackLv) : prefs.evalSelf));
    const computedOppLv = mode === 'study' ? MAX_LEVEL
      : (pvpMode === 'ai' ? level
        : (pvpMode === 'local' ? (state.turn === 'w' ? localBlackLv : localWhiteLv) : MAX_LEVEL));
    const evalOpts = {
      signal: token,
      profile: prefs.evalProfile,
      selfLevel: computedSelfLv,
      opponentLevel: computedOppLv,
      limit: selectedSq >= 0 ? 5 : 3,
      onProgress(movesList, depth, isDone) {
        if (token.aborted) return;
        evalArrows = movesList;
        evalDepth = depth;
        evalRunning = !isDone;
        updateStatusAndButtons();
        renderBoard();
      }
    };
    await AI.evaluateMovesAsync(state, selectedSq, evalOpts);
  }

  // --- AI Move ---
  async function maybeRunAi() {
    if (mode !== 'play' || gameStatus.over || state.turn === playerSide) return;
    abortAllSearch();
    const token = { aborted: false };
    aiAbort = token;
    aiThinking = true;
    evalArrows = [];
    updateStatusAndButtons();
    renderBoard();

    await new Promise(r => setTimeout(r, 120));
    if (token.aborted) return;

    const result = await AI.chooseMoveAsync(state, level, { signal: token });
    if (token.aborted || !result) return;

    aiThinking = false;
    aiAbort = null;
    lastAiMs = result.elapsedMs;
    commitMove(result.move, false);
  }

  function commitMove(move, isPlayer) {
    hidePromoPicker();
    const uci = E.moveToUci(move);
    if (cursor < moves.length) moves.length = cursor;
    moves.push(uci);
    cursor = moves.length;
    selectedSq = -1;
    evalArrows = [];

    const wasCapture = Boolean(move.captured);
    rebuildPosition();
    saveState();

    if (gameStatus.inCheck) playSound('check');
    else if (wasCapture) playSound('capture');
    else playSound('move');

    updateStatusAndButtons();
    renderBoard();

    if (!gameStatus.over && !pvpOutcome) {
      if (pvpMode === 'online') {
        if (isPlayer && pvpSession && !pvpSpectator) {
          pvpSession.send({ type: 'move', uci, ply: cursor, hash: E.positionKey(state) });
        }
        if (!pvpSpectator) broadcastSpectatorSync();
        if (evalEnabled && (pvpSpectator || state.turn === playerSide)) refreshEvaluation();
      } else if (pvpMode === 'local') {
        if (localOrient === 'flip') {
          if (localFlipTimer) clearTimeout(localFlipTimer);
          localFlipTimer = setTimeout(() => {
            localFlipTimer = null;
            if (pvpMode === 'local' && localOrient === 'flip') {
              localFlipped = (state.turn === 'b');
              renderBoard();
            }
          }, 420);
        }
        if (evalEnabled) refreshEvaluation();
      } else if (state.turn !== playerSide) {
        maybeRunAi();
      } else if (evalEnabled) {
        refreshEvaluation();
      }
    } else if (pvpMode === 'online') {
      if (isPlayer && pvpSession && !pvpSpectator) {
        pvpSession.send({ type: 'move', uci, ply: cursor, hash: E.positionKey(state) });
      }
      if (!pvpSpectator) broadcastSpectatorSync();
    }
  }

  // --- Promotion Picker ---
  function openPromoPicker(from, to, isStudy) {
    pendingPromo = { from, to, isStudy };
    promoBar.innerHTML = '';
    const side = state.turn;
    for (const pr of ['q', 'r', 'b', 'n']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'promo-btn';
      btn.setAttribute('aria-label', pr.toUpperCase());
      const svg = svgEl('svg', { viewBox: '0 0 48 48' });
      const g = svgEl('g', { transform: 'translate(24, 24)' });
      g.appendChild(createPieceSvgGroup(side === 'w' ? pr.toUpperCase() : pr, 42));
      svg.appendChild(g);
      btn.appendChild(svg);
      btn.onclick = () => {
        const legal = E.generateLegalMoves(state);
        const chosen = legal.find(m => m.from === from && m.to === to && m.promo === pr);
        hidePromoPicker();
        if (!chosen) return;
        if (isStudy) playStudyVariationMove(chosen);
        else commitMove(chosen, true);
      };
      promoBar.appendChild(btn);
    }
    promoBar.hidden = false;
  }

  // --- Board Pointer Drag & Drop (dual mode with tap-to-move; touch lifts piece 30px above finger) ---
  let dragState = null;
  let suppressClickOnce = false;
  function clientToSvgPt(clientX, clientY) {
    const rect = boardSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return { x: ((clientX - rect.left) / rect.width) * 480, y: ((clientY - rect.top) / rect.height) * 480 };
  }
  function ptToSq(pt) {
    const vc = Math.floor(pt.x / CELL);
    const vr = Math.floor(pt.y / CELL);
    if (vc < 0 || vc >= 8 || vr < 0 || vr >= 8) return -1;
    const flipped = isBoardFlipped();
    const r = flipped ? (7 - vr) : vr;
    const c = flipped ? (7 - vc) : vc;
    return r * 8 + c;
  }
  boardSvg.addEventListener('pointerdown', ev => {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (pendingPromo || mode === 'setup') return;
    const effectiveOver = gameStatus.over || Boolean(pvpOutcome);
    if (effectiveOver || aiThinking) return;
    if (mode === 'play') {
      if (pvpMode === 'online' && (pvpSpectator || !pvpConnected || state.turn !== playerSide)) return;
      if (pvpMode === 'ai' && state.turn !== playerSide) return;
    }
    const target = ev.target.closest('[data-sq]');
    if (!target) return;
    const sq = Number(target.dataset.sq);
    const piece = Number.isInteger(sq) ? state.board[sq] : '';
    const allowedSide = mode === 'study' ? state.turn : (pvpMode === 'local' ? state.turn : playerSide);
    if (!piece || E.sideOf(piece) !== allowedSide) return;
    dragState = {
      pointerId: ev.pointerId,
      pointerType: ev.pointerType || 'mouse',
      fromSq: sq,
      piece,
      startX: ev.clientX,
      startY: ev.clientY,
      active: false,
      ghost: null
    };
  });
  boardSvg.addEventListener('pointermove', ev => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const dist = Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY);
    if (!dragState.active && dist >= 8) {
      dragState.active = true;
      selectedSq = dragState.fromSq;
      renderBoard();
      const ghost = svgEl('g', { 'pointer-events': 'none', 'data-share-omit': '1', opacity: '0.94' });
      ghost.appendChild(createPieceSvgGroup(dragState.piece, 52));
      boardSvg.appendChild(ghost);
      dragState.ghost = ghost;
      try { boardSvg.setPointerCapture(ev.pointerId); } catch {}
    }
    if (dragState.active && dragState.ghost) {
      const pt = clientToSvgPt(ev.clientX, ev.clientY);
      const lift = dragState.pointerType === 'touch' ? 30 : 0;
      dragState.ghost.setAttribute('transform', `translate(${pt.x}, ${pt.y - lift}) scale(1.15)`);
    }
  });
  const finishDrag = ev => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const ds = dragState;
    dragState = null;
    if (!ds.active) return;
    if (ds.ghost && ds.ghost.parentNode) ds.ghost.remove();
    try { boardSvg.releasePointerCapture(ev.pointerId); } catch {}
    suppressClickOnce = true;
    const pt = clientToSvgPt(ev.clientX, ev.clientY);
    const lift = ds.pointerType === 'touch' ? 30 : 0;
    const toSq = ptToSq({ x: pt.x, y: pt.y - lift });
    if (toSq >= 0 && toSq !== ds.fromSq) {
      const legal = E.generateLegalMoves(state);
      const matching = legal.filter(m => m.from === ds.fromSq && m.to === toSq);
      if (matching.length > 1) { openPromoPicker(ds.fromSq, toSq, mode === 'study'); return; }
      if (matching.length === 1) {
        if (mode === 'study') playStudyVariationMove(matching[0]);
        else commitMove(matching[0], true);
        return;
      }
    }
    renderBoard();
  };
  boardSvg.addEventListener('pointerup', finishDrag);
  boardSvg.addEventListener('pointercancel', finishDrag);

  // --- Board Tap Handler ---
  boardSvg.addEventListener('click', ev => {
    if (suppressClickOnce) { suppressClickOnce = false; return; }
    if (pendingPromo) { hidePromoPicker(); return; }

    const evalTarget = ev.target.closest('[data-eval-to]');
    const effectiveOver = gameStatus.over || Boolean(pvpOutcome);
    const turnOwned = pvpMode === 'local' || (!pvpSpectator && state.turn === playerSide && (pvpMode === 'ai' || pvpConnected));
    const canTapMove = !aiThinking && !effectiveOver &&
      ((mode === 'play' && turnOwned) || mode === 'study');
    if (evalTarget && canTapMove) {
      const fromSq = Number(evalTarget.dataset.evalFrom);
      const toSq = Number(evalTarget.dataset.evalTo);
      const promo = evalTarget.dataset.evalPromo || '';
      if (Number.isInteger(fromSq) && Number.isInteger(toSq)) {
        const legal = E.generateLegalMoves(state);
        const chosen = legal.find(m => m.from === fromSq && m.to === toSq && (m.promo || '') === promo);
        if (chosen) {
          if (mode === 'study') playStudyVariationMove(chosen);
          else commitMove(chosen, true);
          return;
        }
      }
    }

    const target = ev.target.closest('[data-sq]');
    if (!target) return;
    const sq = Number(target.dataset.sq);
    if (!Number.isInteger(sq) || sq < 0 || sq >= 64) return;

    if (mode === 'setup') {
      handleSetupSquareTap(sq);
      return;
    }

    if (mode === 'study') {
      if (gameStatus.over) return;
      const clickedPiece = state.board[sq];
      if (selectedSq >= 0) {
        if (sq === selectedSq) {
          selectedSq = -1;
          renderBoard();
          if (evalEnabled) refreshEvaluation();
          return;
        }
        const legal = E.generateLegalMoves(state);
        const matching = legal.filter(m => m.from === selectedSq && m.to === sq);
        if (matching.length > 1) { openPromoPicker(selectedSq, sq, true); return; }
        if (matching.length === 1) { playStudyVariationMove(matching[0]); return; }
      }
      if (clickedPiece && E.sideOf(clickedPiece) === state.turn) {
        selectedSq = sq;
        renderBoard();
        if (evalEnabled) refreshEvaluation();
      } else {
        selectedSq = -1;
        renderBoard();
        if (evalEnabled) refreshEvaluation();
      }
      return;
    }

    if (aiThinking || gameStatus.over || pvpOutcome) return;
    if (pvpMode === 'online' && (pvpSpectator || !pvpConnected || state.turn !== playerSide)) return;
    if (pvpMode === 'ai' && state.turn !== playerSide) return;
    const activeTurnSide = pvpMode === 'local' ? state.turn : playerSide;
    const clickedPiece = state.board[sq];
    if (selectedSq >= 0) {
      if (sq === selectedSq) {
        selectedSq = -1;
        renderBoard();
        if (evalEnabled) refreshEvaluation();
        return;
      }
      const legal = E.generateLegalMoves(state);
      const matching = legal.filter(m => m.from === selectedSq && m.to === sq);
      if (matching.length > 1) { openPromoPicker(selectedSq, sq, false); return; }
      if (matching.length === 1) { commitMove(matching[0], true); return; }
    }

    if (clickedPiece && E.sideOf(clickedPiece) === activeTurnSide) {
      selectedSq = sq;
      renderBoard();
      if (evalEnabled) refreshEvaluation();
    } else {
      selectedSq = -1;
      renderBoard();
      if (evalEnabled) refreshEvaluation();
    }
  });

  // --- Action Buttons ---
  undoBtn.onclick = () => {
    if (mode !== 'play') return;
    hidePromoPicker();
    if (pvpMode === 'online') {
      if (pvpSpectator || !pvpConnected || !pvpSession || cursor === 0 || pvpRules.undo === 'none') return;
      sendPvpRequest('undo', { targetPly: cursor - 1 });
      statusText.textContent = T().pvpProposeSent;
      return;
    }
    if (pvpMode === 'local') {
      abortAllSearch();
      if (localFlipTimer) { clearTimeout(localFlipTimer); localFlipTimer = null; }
      if (cursor === 0) return;
      cursor = Math.max(0, cursor - 1);
      selectedSq = -1;
      evalArrows = [];
      pvpOutcome = null;
      rebuildPosition();
      if (localOrient === 'flip') localFlipped = (state.turn === 'b');
      updateStatusAndButtons();
      renderBoard();
      if (evalEnabled && !gameStatus.over) refreshEvaluation();
      return;
    }
    const wasAi = aiThinking;
    abortAllSearch();
    if (cursor === 0) return;
    if (wasAi || state.turn !== playerSide) cursor = Math.max(0, cursor - 1);
    else if (cursor >= 2) cursor -= 2;
    else cursor = 0;
    selectedSq = -1;
    evalArrows = [];
    lastAiMs = 0;
    rebuildPosition();
    saveState();
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && state.turn === playerSide && !gameStatus.over) refreshEvaluation();
  };

  redoBtn.onclick = () => {
    if (mode !== 'play') return;
    hidePromoPicker();
    if (pvpMode === 'online') {
      if (pvpSpectator || !pvpConnected || gameStatus.over || pvpOutcome) return;
      el('pvpDrawResignBar').hidden = !el('pvpDrawResignBar').hidden;
      return;
    }
    if (pvpMode === 'local') {
      if (cursor >= moves.length) return;
      abortAllSearch();
      if (localFlipTimer) { clearTimeout(localFlipTimer); localFlipTimer = null; }
      cursor += 1;
      selectedSq = -1;
      evalArrows = [];
      rebuildPosition();
      if (localOrient === 'flip') localFlipped = (state.turn === 'b');
      updateStatusAndButtons();
      renderBoard();
      if (evalEnabled && !gameStatus.over) refreshEvaluation();
      return;
    }
    if (aiThinking || cursor >= moves.length) return;
    abortAllSearch();
    cursor += (cursor + 2 <= moves.length) ? 2 : 1;
    selectedSq = -1;
    evalArrows = [];
    rebuildPosition();
    saveState();
    updateStatusAndButtons();
    renderBoard();
    if (!gameStatus.over && state.turn !== playerSide) maybeRunAi();
    else if (evalEnabled && state.turn === playerSide && !gameStatus.over) refreshEvaluation();
  };

  swapBtn.onclick = () => {
    if (mode !== 'play') return;
    hidePromoPicker();
    if (pvpMode === 'online') {
      if (pvpSpectator) {
        spectatorFlipped = !spectatorFlipped;
        renderBoard();
        return;
      }
      if (!pvpConnected || !pvpSession || gameStatus.over || pvpOutcome) return;
      sendPvpRequest('swap');
      statusText.textContent = T().pvpProposeSent;
      return;
    }
    if (pvpMode === 'local') {
      if (localFlipTimer) { clearTimeout(localFlipTimer); localFlipTimer = null; }
      localFlipped = !localFlipped;
      renderBoard();
      return;
    }
    abortAllSearch();
    playerSide = E.opposite(playerSide);
    selectedSq = -1;
    evalArrows = [];
    saveState();
    updateStatusAndButtons();
    renderBoard();
    if (!gameStatus.over && state.turn !== playerSide) maybeRunAi();
    else if (evalEnabled && state.turn === playerSide && !gameStatus.over) refreshEvaluation();
  };

  evalBtn.onclick = () => {
    if (mode !== 'play') return;
    if (pvpMode === 'online' && !pvpSpectator) {
      if (!PVP || !PVP.canUseAssist(pvpRules, playerSide)) {
        openPvpDialog();
        el('pvpActiveStatus').textContent = T().pvpAssistLocked;
        return;
      }
      evalEnabled = !evalEnabled;
      if (pvpSession) pvpSession.send({ type: 'assist_state', active: evalEnabled });
      updateStatusAndButtons();
      if (evalEnabled) refreshEvaluation();
      else {
        if (evalAbort) { evalAbort.aborted = true; evalAbort = null; }
        evalArrows = [];
        renderBoard();
      }
      return;
    }
    evalEnabled = !evalEnabled;
    updateStatusAndButtons();
    if (evalEnabled) refreshEvaluation();
    else {
      if (evalAbort) { evalAbort.aborted = true; evalAbort = null; }
      evalArrows = [];
      renderBoard();
    }
  };

  if (el('resumeAiBtn')) {
    el('resumeAiBtn').onclick = () => {
      if (mode !== 'play' || pvpMode !== 'ai' || gameStatus.over) return;
      if (cursor < moves.length) moves.length = cursor;
      reviewingHistory = false;
      saveState();
      updateStatusAndButtons();
      renderBoard();
      if (state.turn !== playerSide) maybeRunAi();
      else if (evalEnabled) refreshEvaluation();
    };
  }

  levelSelect.onchange = () => {
    level = Number(levelSelect.value) || 3;
    saveState();
    updateStartupStatus();
    if (evalEnabled && prefs.evalOpponent === 'auto' && (mode === 'play' || mode === 'study')) refreshEvaluation();
  };

  // --- Game Menu ---
  function syncNewGameOptionButtons() {
    el('optSideWhite').setAttribute('aria-pressed', newGameSide === 'w' ? 'true' : 'false');
    el('optSideBlack').setAttribute('aria-pressed', newGameSide === 'b' ? 'true' : 'false');
    el('optFirstWhite').setAttribute('aria-pressed', newGameFirst === 'w' ? 'true' : 'false');
    el('optFirstBlack').setAttribute('aria-pressed', newGameFirst === 'b' ? 'true' : 'false');
  }
  el('optSideWhite').onclick = () => { newGameSide = 'w'; syncNewGameOptionButtons(); };
  el('optSideBlack').onclick = () => { newGameSide = 'b'; syncNewGameOptionButtons(); };
  el('optFirstWhite').onclick = () => { newGameFirst = 'w'; syncNewGameOptionButtons(); };
  el('optFirstBlack').onclick = () => { newGameFirst = 'b'; syncNewGameOptionButtons(); };

  function makeStandardFen(firstTurn) {
    return firstTurn === 'b' ? E.INITIAL_FEN.replace(' w ', ' b ') : E.INITIAL_FEN;
  }

  function disconnectPvpIfActive(forceAi = true) {
    if (pvpSession) { pvpSession.close(); pvpSession = null; }
    if (localFlipTimer) { clearTimeout(localFlipTimer); localFlipTimer = null; }
    if (forceAi) pvpMode = 'ai';
    pvpConnected = false;
    pvpSpectator = false;
    pvpSpectatorCount = 0;
    spectatorFlipped = false;
    pvpRoomCode = '';
    pvpOppAssistActive = false;
    pvpOutcome = null;
    pvpPendingOut = null;
    clearConsentBanner();
  }

  const isCustomEndgameSession = () => startFen !== E.INITIAL_FEN && startFen !== makeStandardFen('b');

  menuBtn.onclick = () => {
    if (pvpMode === 'online') {
      openPvpDialog();
      return;
    }
    gameDialog.showModal();
  };

  if (el('newGameQuickBtn')) {
    el('newGameQuickBtn').onclick = () => {
      newGameSide = playerSide;
      newGameFirst = isCustomEndgameSession() ? (E.parseFen(startFen)?.turn || 'w') : 'w';
      syncNewGameOptionButtons();
      const inEndgame = isCustomEndgameSession();
      if (el('restartEndgameBtn')) el('restartEndgameBtn').hidden = !inEndgame;
      if (el('newGameBtn')) el('newGameBtn').textContent = inEndgame ? T().editEndgameAgain : T().newGame;
      newGameDialog.showModal();
    };
  }

  if (el('restartEndgameBtn')) {
    el('restartEndgameBtn').onclick = () => {
      const parsed = E.parseFen(startFen) || E.parseFen(E.INITIAL_FEN);
      const fen = E.stateToFen({
        board: parsed.board,
        turn: newGameFirst,
        castling: parsed.castling,
        epSq: parsed.epSq,
        halfmove: parsed.halfmove || 0,
        fullmove: parsed.fullmove || 1
      });
      startFreshGame(fen, newGameSide, [], Boolean(studyReturnPoint));
      newGameDialog.close();
    };
  }

  el('newGameBtn').onclick = () => {
    const inEndgame = isCustomEndgameSession();
    newGameDialog.close();
    if (inEndgame) {
      const parsed = E.parseFen(startFen) || E.parseFen(E.INITIAL_FEN);
      enterSetupMode(parsed.board.slice(), newGameFirst);
    } else {
      startFreshGame(makeStandardFen(newGameFirst), newGameSide, []);
    }
  };

  if (el('soloAiBtn')) {
    el('soloAiBtn').onclick = () => {
      gameDialog.close();
      disconnectPvpIfActive(true);
      startFreshGame(E.INITIAL_FEN, 'w', []);
    };
  }

  function startFreshGame(fen = E.INITIAL_FEN, newSide = playerSide, initialMoves = [], keepStudyReturn = false) {
    hidePromoPicker();
    abortAllSearch();
    if (!keepStudyReturn) studyReturnPoint = null;
    mode = 'play';
    startFen = fen;
    moves = initialMoves.slice();
    cursor = moves.length;
    playerSide = newSide;
    selectedSq = -1;
    evalArrows = [];
    lastAiMs = 0;
    reviewingHistory = false;
    pvpOutcome = null;
    pvpOppAssistActive = false;
    clearConsentBanner();
    rebuildPosition();
    saveState();
    updateStatusAndButtons();
    renderBoard();
    if (pvpMode === 'local') {
      if (localOrient === 'flip') localFlipped = (state.turn === 'b');
      renderBoard();
      if (evalEnabled && !gameStatus.over) refreshEvaluation();
    } else if (pvpMode === 'ai' && !gameStatus.over && state.turn !== playerSide) {
      maybeRunAi();
    } else if (evalEnabled && !gameStatus.over) {
      refreshEvaluation();
    }
  }

  // --- Endgame Setup Mode ---
  el('endgameBtn').onclick = () => {
    gameDialog.close();
    enterSetupMode(state.board.slice(), state.turn);
  };

  function enterSetupMode(initialBoard, initialTurn) {
    hidePromoPicker();
    abortAllSearch();
    stopStudyAuto();
    mode = 'setup';
    setupBoard = initialBoard.slice();
    setupTurn = initialTurn || 'w';
    setupPlayerSide = playerSide;
    setupSelectedTray = '';
    setupSelectedSq = -1;
    el('setupHint').textContent = T().setupHint;
    el('setupHint').className = 'setup-hint';
    updateStatusAndButtons();
    renderBoard();
  }

  function renderSetupTrays() {
    const counts = {};
    for (const p of setupBoard) if (p) counts[p] = (counts[p] || 0) + 1;
    const fillTray = (container, order, cls) => {
      container.innerHTML = '';
      for (const p of order) {
        const rem = E.PIECE_LIMITS[p] - (counts[p] || 0);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tray-piece ${cls}${setupSelectedTray === p ? ' selected' : ''}`;
        btn.disabled = rem <= 0 && setupSelectedTray !== p;
        btn.setAttribute('aria-label', `${E.PIECE_SYMBOLS[p]} (${rem})`);
        const iconSvg = svgEl('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' });
        const g = svgEl('g', { transform: 'translate(20, 20)' });
        g.appendChild(createPieceSvgGroup(p, 34));
        iconSvg.appendChild(g);
        btn.appendChild(iconSvg);
        const countEl = document.createElement('span');
        countEl.className = 'tray-count';
        countEl.textContent = String(rem);
        btn.appendChild(countEl);
        btn.onclick = () => {
          setupSelectedSq = -1;
          setupSelectedTray = (setupSelectedTray === p) ? '' : p;
          renderSetupTrays();
          renderBoard();
        };
        container.appendChild(btn);
      }
    };
    fillTray(el('trayBlack'), ['k', 'q', 'r', 'b', 'n', 'p'], 'black');
    fillTray(el('trayWhite'), ['K', 'Q', 'R', 'B', 'N', 'P'], 'white-side');
  }

  function handleSetupSquareTap(sq) {
    const hint = el('setupHint');
    hint.className = 'setup-hint';
    hint.textContent = T().setupHint;

    if (setupSelectedTray) {
      if (!E.isValidSetupSquare(setupSelectedTray, sq)) return;
      if (setupBoard[sq] === setupSelectedTray) {
        setupBoard[sq] = '';
      } else {
        let used = 0;
        for (const p of setupBoard) if (p === setupSelectedTray) used++;
        if (used >= E.PIECE_LIMITS[setupSelectedTray]) return;
        setupBoard[sq] = setupSelectedTray;
        if (used + 1 >= E.PIECE_LIMITS[setupSelectedTray]) setupSelectedTray = '';
      }
      renderSetupTrays();
      renderBoard();
      return;
    }

    if (setupSelectedSq >= 0) {
      if (sq === setupSelectedSq) {
        setupBoard[sq] = '';
        setupSelectedSq = -1;
      } else {
        const moving = setupBoard[setupSelectedSq];
        if (moving && E.isValidSetupSquare(moving, sq)) {
          setupBoard[sq] = moving;
          setupBoard[setupSelectedSq] = '';
          setupSelectedSq = -1;
        } else if (setupBoard[sq]) {
          setupSelectedSq = sq;
        } else {
          setupSelectedSq = -1;
        }
      }
      renderSetupTrays();
      renderBoard();
      return;
    }

    if (setupBoard[sq]) {
      setupSelectedSq = sq;
      renderBoard();
    }
  }

  el('setupSideBtn').onclick = () => { setupPlayerSide = E.opposite(setupPlayerSide); updateStatusAndButtons(); };
  el('setupTurnBtn').onclick = () => { setupTurn = E.opposite(setupTurn); updateStatusAndButtons(); };
  el('setupClearBtn').onclick = () => {
    setupBoard = new Array(64).fill('');
    setupBoard[4] = 'k';
    setupBoard[60] = 'K';
    setupSelectedTray = '';
    setupSelectedSq = -1;
    updateStatusAndButtons();
    renderBoard();
  };
  el('setupResetBtn').onclick = () => {
    setupBoard = E.parseFen(E.INITIAL_FEN).board.slice();
    setupTurn = 'w';
    setupSelectedTray = '';
    setupSelectedSq = -1;
    updateStatusAndButtons();
    renderBoard();
  };
  el('setupCancelBtn').onclick = () => { mode = 'play'; rebuildPosition(); updateStatusAndButtons(); renderBoard(); };
  el('setupShareBtn').onclick = () => {
    const check = E.validateSetup(setupBoard, setupTurn);
    const hint = el('setupHint');
    if (!check.ok) {
      hint.className = 'setup-hint inline-status error';
      hint.textContent = T()['err_' + check.code] || T().err_invalidSquare;
      return;
    }
    const fen = E.stateToFen({ board: setupBoard, turn: setupTurn, castling: E.inferCastling(setupBoard), epSq: -1, halfmove: 0, fullmove: 1 });
    shareEndgamePosition(fen, setupTurn, setupPlayerSide, hint, null, el('setupShareBtn'));
  };
  el('setupStartBtn').onclick = () => {
    const check = E.validateSetup(setupBoard, setupTurn);
    if (!check.ok) {
      const hint = el('setupHint');
      hint.className = 'setup-hint inline-status error';
      hint.textContent = T()['err_' + check.code] || T().err_invalidSquare;
      return;
    }
    disconnectPvpIfActive(true);
    const fen = E.stateToFen({ board: setupBoard, turn: setupTurn, castling: E.inferCastling(setupBoard), epSq: -1, halfmove: 0, fullmove: 1 });
    startFreshGame(fen, setupPlayerSide, []);
  };

  // --- Study Mode (100 Classics & Replay) ---
  function rebuildStudyPosition() {
    if (!studyData) return;
    state = E.parseFen(studyData.startFen) || E.parseFen(E.INITIAL_FEN);
    lastMove = null;
    historyKeys = [E.positionKey(state)];
    const limit = studyBranch ? studyBranch.basePly : studyCursor;
    for (let i = 0; i < limit && i < studyData.moves.length; i++) {
      const m = E.uciToMove(state, studyData.moves[i]);
      if (!m) break;
      E.applyMoveInPlace(state, m);
      lastMove = m;
      historyKeys.push(E.positionKey(state));
    }
    if (studyBranch) {
      for (const uci of studyBranch.moves) {
        const m = E.uciToMove(state, uci);
        if (!m) break;
        E.applyMoveInPlace(state, m);
        lastMove = m;
        historyKeys.push(E.positionKey(state));
      }
    }
    gameStatus = E.getGameStatus(state, historyKeys);
  }

  function computeStudyMoveLabels() {
    if (!studyData) return [];
    return describeMoveList(studyData.startFen, studyData.moves);
  }

  function enterStudyMode(data, initialPly = 0) {
    hidePromoPicker();
    abortAllSearch();
    stopStudyAuto();
    mode = 'study';
    studyData = {
      id: data.id || '',
      cat: data.cat || '',
      title: data.title || T().studyCustomTitle,
      startFen: data.startFen || data.fen || E.INITIAL_FEN,
      moves: (data.moves || []).slice(),
      notes: data.notes || null,
      side: data.side || 'w'
    };
    studyMoveLabels = computeStudyMoveLabels();
    studyCursor = Math.max(0, Math.min(studyData.moves.length, Number(initialPly) || 0));
    studyFlipped = studyData.side === 'b';
    studyBranch = null;
    studyGuessMode = false;
    studyGuessHits = 0;
    studyGuessTries = 0;
    studyGuessHints = 0;
    studyGuessHintLevel = 0;
    studyGuessHintUsedAtPly = -1;
    if (studyEvalPausedByGuess) { evalEnabled = true; studyEvalPausedByGuess = false; }
    selectedSq = -1;
    evalArrows = [];
    el('studyStatus').textContent = '';
    rebuildStudyPosition();
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && !gameStatus.over) refreshEvaluation();
  }

  function renderStudyPanel() {
    if (!studyData) return;
    const t = T();
    el('studyTitle').textContent = localizedText(studyData.title);
    const noteEl = el('studyNote');
    const noteObj = (!studyBranch && studyData.notes && studyCursor > 0) ? studyData.notes[studyCursor - 1] : null;
    const noteText = localizedText(noteObj);
    noteEl.textContent = noteText;
    noteEl.hidden = !noteText;

    const listEl = el('studyMoves');
    listEl.innerHTML = '';
    const startChip = document.createElement('button');
    startChip.type = 'button';
    startChip.className = 'move-chip' + (!studyBranch && studyCursor === 0 ? ' active' : '');
    startChip.textContent = t.studyStartChip;
    startChip.onclick = () => jumpStudy(0);
    listEl.appendChild(startChip);

    let activeEl = (!studyBranch && studyCursor === 0 ? startChip : null);
    const visibleCount = studyGuessMode ? Math.min(studyCursor, studyMoveLabels.length) : studyMoveLabels.length;
    appendPairedMoves(listEl, studyMoveLabels, visibleCount, (info, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isAct = !studyBranch && studyCursor === i + 1;
      chip.className = 'move-chip' + (info.side === 'w' ? ' is-white-side' : ' is-black') + (isAct ? ' active' : '');
      const labelSpan = document.createElement('span');
      labelSpan.textContent = info.san;
      chip.appendChild(labelSpan);
      if (info.cap) {
        const cap = document.createElement('span');
        cap.className = 'cap-tag';
        cap.textContent = t.capturePrefix + E.PIECE_SYMBOLS[info.cap];
        chip.appendChild(cap);
      }
      chip.onclick = () => jumpStudy(i + 1);
      if (isAct) activeEl = chip;
      return chip;
    });
    if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest', inline: 'center' });

    const inGuess = studyGuessMode && !studyBranch;
    el('studyFirstBtn').disabled = !studyBranch && studyCursor === 0;
    el('studyPrevBtn').disabled = !studyBranch && studyCursor === 0;
    el('studyNextBtn').disabled = Boolean(studyBranch) || studyCursor >= studyData.moves.length;
    el('studyPlayBtn').setAttribute('aria-pressed', studyAutoTimer ? 'true' : 'false');
    el('studyPlayBtn').querySelector('.btn-icon').textContent = studyAutoTimer ? '⏸' : '▶';
    el('studyPlayBtn').querySelector('.btn-label').textContent = studyAutoTimer ? t.studyPause : t.studyPlay;
    el('studyEvalBtn').setAttribute('aria-pressed', (evalEnabled && !inGuess) ? 'true' : 'false');
    el('studyEvalBtn').disabled = inGuess;
    if (el('studyGuessBtn')) {
      el('studyGuessBtn').setAttribute('aria-pressed', studyGuessMode ? 'true' : 'false');
      el('studyGuessBtn').disabled = studyData.moves.length === 0;
    }
    if (el('studyHintBtn')) {
      el('studyHintBtn').hidden = !(inGuess && studyCursor < studyData.moves.length);
    }

    const retBtn = el('studyReturnBtn');
    if (studyBranch) {
      retBtn.hidden = false;
      retBtn.textContent = t.studyReturnMain.replace('{n}', String(studyBranch.basePly));
    } else {
      retBtn.hidden = true;
    }
  }

  function jumpStudy(targetPly, playAudio = false) {
    if (mode !== 'study' || !studyData) return;
    hidePromoPicker();
    stopStudyAuto();
    abortAllSearch();
    studyBranch = null;
    studyCursor = Math.max(0, Math.min(studyData.moves.length, targetPly));
    studyGuessHintLevel = 0;
    studyGuessHintUsedAtPly = -1;
    selectedSq = -1;
    evalArrows = [];
    rebuildStudyPosition();
    if (playAudio && lastMove) {
      if (gameStatus.inCheck) playSound('check');
      else if (lastMove.captured) playSound('capture');
      else playSound('move');
    }
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && !gameStatus.over && !(studyGuessMode && !studyBranch)) refreshEvaluation();
  }

  function stepStudy(delta) {
    if (mode !== 'study' || !studyData) return;
    if (studyBranch) {
      if (delta < 0) {
        studyBranch.moves.pop();
        if (studyBranch.moves.length === 0) studyBranch = null;
        abortAllSearch();
        selectedSq = -1;
        evalArrows = [];
        rebuildStudyPosition();
        updateStatusAndButtons();
        renderBoard();
        if (evalEnabled && !gameStatus.over) refreshEvaluation();
      }
      return;
    }
    const next = studyCursor + delta;
    if (next < 0 || next > studyData.moves.length) return;
    jumpStudy(next, delta > 0);
  }

  function playStudyVariationMove(move) {
    if (mode !== 'study' || !studyData) return;
    stopStudyAuto();
    abortAllSearch();
    const t = T();
    const uci = E.moveToUci(move);
    if (!studyBranch && studyCursor < studyData.moves.length && studyData.moves[studyCursor] === uci) {
      const nextPly = studyCursor + 1;
      const hitLabel = studyMoveLabels[studyCursor]?.san || uci;
      const usedHint = (studyGuessHintUsedAtPly === studyCursor);
      if (studyGuessMode) {
        studyGuessTries++;
        if (!usedHint) studyGuessHits++;
      }
      const pct = studyGuessTries > 0 ? Math.round((studyGuessHits / studyGuessTries) * 100) : 100;
      const hintSuffix = studyGuessHints > 0 ? ' · ' + t.studyGuessHintsUsed.replace('{n}', String(studyGuessHints)) : '';
      jumpStudy(nextPly, true);
      if (studyGuessMode) {
        el('studyStatus').textContent = (nextPly >= studyData.moves.length
          ? t.studyGuessDone.replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries)).replace('{pct}', String(pct))
          : t.studyGuessHit.replace('{move}', hitLabel).replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries))) + hintSuffix;
      }
      if ((studyGuessMode || studyData.cat === 'tactics') && !gameStatus.over && nextPly < studyData.moves.length) {
        const expectedStudy = studyData;
        studyReplyTimer = setTimeout(() => {
          studyReplyTimer = null;
          if (mode === 'study' && studyData === expectedStudy && !studyBranch && studyCursor === nextPly) {
            jumpStudy(nextPly + 1, true);
            if (studyGuessMode) {
              const p2 = studyGuessTries > 0 ? Math.round((studyGuessHits / studyGuessTries) * 100) : 100;
              const hs2 = studyGuessHints > 0 ? ' · ' + t.studyGuessHintsUsed.replace('{n}', String(studyGuessHints)) : '';
              el('studyStatus').textContent = ((nextPly + 1 >= studyData.moves.length)
                ? t.studyGuessDone.replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries)).replace('{pct}', String(p2))
                : t.studyGuessPrompt.replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries))) + hs2;
            }
          }
        }, 420);
      }
      return;
    }
    if (studyGuessMode && !studyBranch && studyCursor < studyData.moves.length) {
      const expectedStudy = studyData;
      const expectedPly = studyCursor;
      const fenBefore = E.stateToFen(state);
      const bookUci = studyData.moves[expectedPly];
      const bookMove = E.uciToMove(state, bookUci);
      const userSan = E.moveToSan(state, move);
      const bookSan = studyMoveLabels[expectedPly]?.san || bookUci;
      const sideMoving = state.turn;
      studyGuessTries++;
      el('studyStatus').textContent = t.studyGuessMiss.replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries));
      if (bookMove) {
        const stBook = E.parseFen(fenBefore);
        const stUser = E.parseFen(fenBefore);
        E.applyMoveInPlace(stBook, bookMove);
        E.applyMoveInPlace(stUser, move);
        Promise.all([
          AI.evaluateMovesAsync(stBook, -1, { profile: 'fast', timeMs: 120, limit: 1 }),
          AI.evaluateMovesAsync(stUser, -1, { profile: 'fast', timeMs: 120, limit: 1 })
        ]).then(([rBook, rUser]) => {
          if (mode !== 'study' || studyData !== expectedStudy || !studyGuessMode) return;
          const bookSidePct = rBook && rBook[0] ? (100 - rBook[0].winPct) : 50;
          const userSidePct = rUser && rUser[0] ? (100 - rUser[0].winPct) : 50;
          if (userSidePct >= bookSidePct - 3) {
            studyGuessHits++;
            const pct = studyGuessTries > 0 ? Math.round((studyGuessHits / studyGuessTries) * 100) : 100;
            studyBranch = null;
            jumpStudy(expectedPly + 1, true);
            el('studyStatus').textContent = t.studyGuessGood
              .replace('{move}', userSan).replace('{main}', bookSan)
              .replace('{hits}', String(studyGuessHits)).replace('{tries}', String(studyGuessTries)).replace('{pct}', String(pct));
          } else {
            saveMistakeEntry({
              id: `s-${expectedStudy.id || 'custom'}-${expectedPly}`,
              cat: 'mistakes',
              title: { en: `${localizedText(expectedStudy.title)} #${expectedPly + 1}`, 'zh-TW': `${localizedText(expectedStudy.title)} 第 ${expectedPly + 1} 步` },
              sub: { en: 'Missed guess', 'zh-TW': '猜招答錯' },
              fen: fenBefore,
              side: sideMoving,
              moves: [bookUci]
            });
          }
        }).catch(() => {});
      }
    }
    if (!studyBranch) studyBranch = { basePly: studyCursor, moves: [] };
    studyBranch.moves.push(uci);
    selectedSq = -1;
    evalArrows = [];
    const wasCapture = Boolean(move.captured);
    rebuildStudyPosition();
    if (gameStatus.inCheck) playSound('check');
    else if (wasCapture) playSound('capture');
    else playSound('move');
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && !gameStatus.over) refreshEvaluation();
  }

  function buildStudyShareUrl(customStartFen = null, customMoves = null, customPly = null, customId = null, isChallenge = false) {
    const id = customId !== null ? customId : (studyData && !studyBranch ? studyData.id : '');
    const ply = customPly !== null ? customPly : (studyBranch ? studyBranch.basePly + studyBranch.moves.length : studyCursor);
    const ch = isChallenge || Boolean(el('shareChallengeCheck')?.checked && mode === 'study');
    const chSuffix = ch ? '&challenge=1' : '';
    if (id && !customMoves) return `${PUBLIC_URL}#study=${encodeURIComponent(id)}&ply=${ply}${chSuffix}`;
    const sFen = customStartFen || (studyData ? studyData.startFen : startFen);
    const mList = customMoves || (studyBranch
      ? studyData.moves.slice(0, studyBranch.basePly).concat(studyBranch.moves)
      : (studyData ? studyData.moves : moves.slice(0, cursor)));
    const parts = ['study=1'];
    if (sFen && sFen !== E.INITIAL_FEN) parts.push(`fen=${compactFenForUrl(sFen)}`);
    if (mList.length > 0) parts.push(`moves=${mList.join(',')}`);
    if (ply > 0) parts.push(`ply=${ply}`);
    if (ch) parts.push('challenge=1');
    return `${PUBLIC_URL}#${parts.join('&')}`;
  }

  el('studyFirstBtn').onclick = () => jumpStudy(0);
  el('studyPrevBtn').onclick = () => stepStudy(-1);
  el('studyNextBtn').onclick = () => stepStudy(1);
  el('studyPlayBtn').onclick = () => {
    if (mode !== 'study' || !studyData) return;
    if (studyAutoTimer) { stopStudyAuto(); updateStatusAndButtons(); return; }
    if (studyBranch) studyBranch = null;
    if (studyCursor >= studyData.moves.length) studyCursor = 0;
    rebuildStudyPosition();
    updateStatusAndButtons();
    renderBoard();
    studyAutoTimer = setInterval(() => {
      if (mode !== 'study' || !studyData || studyCursor >= studyData.moves.length) {
        stopStudyAuto();
        updateStatusAndButtons();
        return;
      }
      studyCursor++;
      selectedSq = -1;
      evalArrows = [];
      rebuildStudyPosition();
      if (lastMove) {
        if (gameStatus.inCheck) playSound('check');
        else if (lastMove.captured) playSound('capture');
        else playSound('move');
      }
      updateStatusAndButtons();
      renderBoard();
      if (studyCursor >= studyData.moves.length) {
        stopStudyAuto();
        updateStatusAndButtons();
        if (evalEnabled && !gameStatus.over) refreshEvaluation();
      }
    }, 1450);
    updateStatusAndButtons();
  };
  el('studyEvalBtn').onclick = () => {
    if (mode !== 'study' || (studyGuessMode && !studyBranch)) return;
    evalEnabled = !evalEnabled;
    updateStatusAndButtons();
    if (evalEnabled) refreshEvaluation();
    else { if (evalAbort) { evalAbort.aborted = true; evalAbort = null; } evalArrows = []; renderBoard(); }
  };
  if (el('studyGuessBtn')) {
    el('studyGuessBtn').onclick = () => {
      if (mode !== 'study' || !studyData || studyData.moves.length === 0) return;
      stopStudyAuto();
      studyGuessMode = !studyGuessMode;
      studyGuessHintLevel = 0;
      studyGuessHintUsedAtPly = -1;
      if (studyGuessMode) {
        if (evalEnabled) {
          studyEvalPausedByGuess = true;
          evalEnabled = false;
        }
        if (evalAbort) { evalAbort.aborted = true; evalAbort = null; }
        evalArrows = [];
        studyGuessHits = 0;
        studyGuessTries = 0;
        studyGuessHints = 0;
        if (studyBranch) studyBranch = null;
        if (studyCursor >= studyData.moves.length) studyCursor = 0;
        rebuildStudyPosition();
        el('studyStatus').textContent = T().studyGuessPrompt.replace('{hits}', '0').replace('{tries}', '0');
      } else {
        if (studyEvalPausedByGuess) {
          evalEnabled = true;
          studyEvalPausedByGuess = false;
        }
        el('studyStatus').textContent = '';
      }
      updateStatusAndButtons();
      renderBoard();
      if (!studyGuessMode && evalEnabled && !gameStatus.over) refreshEvaluation();
    };
  }
  if (el('studyHintBtn')) {
    el('studyHintBtn').onclick = () => {
      if (mode !== 'study' || !studyGuessMode || studyBranch || !studyData || studyCursor >= studyData.moves.length) return;
      const hintMove = E.uciToMove(state, studyData.moves[studyCursor]);
      if (!hintMove) return;
      if (studyGuessHintUsedAtPly !== studyCursor) {
        studyGuessHints++;
        studyGuessHintUsedAtPly = studyCursor;
      }
      studyGuessHintLevel = Math.min(2, studyGuessHintLevel + 1);
      const t = T();
      const sqName = E.sqToAlg(hintMove.from);
      const sanName = studyMoveLabels[studyCursor]?.san || studyData.moves[studyCursor];
      el('studyStatus').textContent = studyGuessHintLevel === 1
        ? t.studyHintPiece.replace('{sq}', sqName)
        : t.studyHintMove.replace('{move}', sanName);
      renderBoard();
    };
  }
  el('studyReturnBtn').onclick = () => { if (studyBranch) jumpStudy(studyBranch.basePly); };
  el('studyTakeoverBtn').onclick = () => {
    if (mode !== 'study' || !studyData) return;
    stopStudyAuto();
    if (studyEvalPausedByGuess) { evalEnabled = true; studyEvalPausedByGuess = false; }
    studyGuessMode = false;
    studyGuessHintLevel = 0;
    studyGuessHintUsedAtPly = -1;
    disconnectPvpIfActive(true);
    level = MAX_LEVEL;
    levelSelect.value = String(level);
    studyReturnPoint = { data: studyData, ply: studyBranch ? studyBranch.basePly : studyCursor, flipped: studyFlipped };
    startFreshGame(E.stateToFen(state), state.turn, [], true);
  };
  el('backToStudyBtn').onclick = () => {
    if (!studyReturnPoint) return;
    const saved = studyReturnPoint;
    studyReturnPoint = null;
    enterStudyMode(saved.data, saved.ply);
    studyFlipped = saved.flipped;
    renderBoard();
  };
  el('studyFlipBtn').onclick = () => { if (mode === 'study') { studyFlipped = !studyFlipped; renderBoard(); } };
  el('studyShareBtn').onclick = () => copyText(buildStudyShareUrl(), el('studyStatus'), T().copiedStudyUrl, el('studyShareBtn'));
  el('studyListBtn').onclick = () => { stopStudyAuto(); openStudyLibrary(); };
  el('studyExitBtn').onclick = () => {
    stopStudyAuto();
    abortAllSearch();
    if (studyEvalPausedByGuess) { evalEnabled = true; studyEvalPausedByGuess = false; }
    studyGuessMode = false;
    studyGuessHintLevel = 0;
    studyGuessHintUsedAtPly = -1;
    mode = 'play';
    selectedSq = -1;
    evalArrows = [];
    rebuildPosition();
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && state.turn === playerSide && !gameStatus.over) refreshEvaluation();
  };

  function renderStudyLibrary() {
    const t = T();
    const mistakes = loadMistakes();
    const cats = [
      ['all', t.cat_all],
      ['ancient', t.cat_ancient],
      ['opening', t.cat_opening],
      ['tactics', t.cat_tactics],
      ['trap', t.cat_trap],
      ['endgame', t.cat_endgame],
      ['mistakes', t.cat_mistakes]
    ];
    const catsEl = el('studyCats');
    catsEl.innerHTML = '';
    for (const [key, label] of cats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn';
      btn.setAttribute('aria-pressed', studyCat === key ? 'true' : 'false');
      const count = key === 'all' ? C.GAMES.length : (key === 'mistakes' ? mistakes.length : C.GAMES.filter(g => g.cat === key).length);
      btn.textContent = `${label} (${count})`;
      btn.onclick = () => { studyCat = key; renderStudyLibrary(); };
      catsEl.appendChild(btn);
    }
    const q = studyQuery.trim().toLowerCase();
    const pool = studyCat === 'mistakes' ? mistakes : C.GAMES;
    const filtered = pool.filter(g => {
      if (studyCat !== 'all' && studyCat !== 'mistakes' && g.cat !== studyCat) return false;
      if (!q) return true;
      const hay = `${g.title?.['zh-TW'] || ''} ${g.title?.['zh-CN'] || ''} ${g.title?.en || ''} ${g.sub?.['zh-TW'] || ''} ${g.sub?.en || ''}`.toLowerCase();
      return hay.includes(q);
    });
    const listEl = el('studyList');
    listEl.innerHTML = '';
    if (studyCat === 'mistakes' && filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = t.mistakesEmpty;
      listEl.appendChild(empty);
      return;
    }
    for (const g of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'study-item';
      const ts = document.createElement('strong');
      ts.textContent = localizedText(g.title);
      const ss = document.createElement('span');
      ss.textContent = `${localizedText(g.sub)} · ${g.moves.length} ${t.studyPliesUnit}`;
      btn.append(ts, ss);
      btn.onclick = () => { studyDialog.close(); enterStudyMode(g, 0); };
      listEl.appendChild(btn);
    }
  }

  function openStudyLibrary() {
    el('studySearch').placeholder = T().studySearchPlaceholder;
    el('studySearch').value = studyQuery;
    renderStudyLibrary();
    studyDialog.showModal();
  }
  el('studyLibraryBtn').onclick = () => { gameDialog.close(); openStudyLibrary(); };
  el('studySearch').oninput = () => { studyQuery = el('studySearch').value; renderStudyLibrary(); };

  document.addEventListener('keydown', ev => {
    const tag = ev.target && ev.target.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    const hasOpenDialog = Boolean(document.querySelector('dialog[open]'));
    if (ev.key === 'Escape' && !hasOpenDialog) {
      if (pendingPromo) { hidePromoPicker(); ev.preventDefault(); return; }
      const fbRow = el('copyFallbackRow');
      if (fbRow && !fbRow.hidden) { fbRow.hidden = true; ev.preventDefault(); return; }
    }
    if (!hasOpenDialog && !isTyping && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key === '?') {
      ev.preventDefault();
      el('copyUrlStatus').textContent = '';
      updateStartupStatus();
      helpDialog.showModal();
      return;
    }
    if (mode !== 'study' || !studyData) return;
    if (hasOpenDialog || isTyping) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepStudy(-1); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); stepStudy(1); }
    else if (ev.key === 'Home') { ev.preventDefault(); jumpStudy(0); }
    else if (ev.key === 'End') { ev.preventDefault(); jumpStudy(studyData.moves.length); }
    else if (ev.key === ' ') { ev.preventDefault(); el('studyPlayBtn').click(); }
  });

  // --- Notation & Share ---
  function getExportSnapshot() {
    if (mode === 'setup') {
      const fen = E.stateToFen({
        board: setupBoard,
        turn: setupTurn,
        castling: E.inferCastling(setupBoard),
        epSq: -1,
        halfmove: 0,
        fullmove: 1
      });
      return {
        state: E.parseFen(fen),
        board: setupBoard.slice(),
        turn: setupTurn,
        fen,
        startFen: fen,
        moves: [],
        shareSide: setupPlayerSide,
        studyId: ''
      };
    }
    if (mode === 'study' && studyData) {
      const st = E.parseFen(studyData.startFen) || E.parseFen(E.INITIAL_FEN);
      const uciList = studyBranch
        ? studyData.moves.slice(0, studyBranch.basePly).concat(studyBranch.moves)
        : studyData.moves.slice(0, studyCursor);
      const activeMoves = [];
      for (const uci of uciList) {
        const m = E.uciToMove(st, uci);
        if (!m) break;
        activeMoves.push(m);
        E.applyMoveInPlace(st, m);
      }
      return {
        state: st,
        board: st.board,
        turn: st.turn,
        fen: E.stateToFen(st),
        startFen: studyData.startFen,
        moves: activeMoves,
        shareSide: st.turn,
        studyId: studyBranch ? '' : (studyData.id || '')
      };
    }
    const useBeforeAi = exportMoment === 'beforeAi' && pvpMode === 'ai' && cursor > 0 && state.turn === playerSide;
    const targetPly = useBeforeAi ? (cursor - 1) : cursor;
    const st = E.parseFen(startFen) || E.parseFen(E.INITIAL_FEN);
    const activeMoves = [];
    for (let i = 0; i < targetPly; i++) {
      const m = E.uciToMove(st, moves[i]);
      if (!m) break;
      activeMoves.push(m);
      E.applyMoveInPlace(st, m);
    }
    return {
      state: st,
      board: st.board,
      turn: st.turn,
      fen: E.stateToFen(st),
      startFen,
      moves: activeMoves,
      shareSide: useBeforeAi ? st.turn : (pvpMode === 'local' ? st.turn : playerSide),
      studyId: ''
    };
  }

  function syncExportMomentUI() {
    const canBeforeAi = mode === 'play' && pvpMode === 'ai' && cursor > 0 && state.turn === playerSide;
    el('exportMomentRow').hidden = !canBeforeAi;
    if (!canBeforeAi) exportMoment = 'current';
    el('momentCurrentBtn').setAttribute('aria-pressed', exportMoment === 'current' ? 'true' : 'false');
    el('momentBeforeAiBtn').setAttribute('aria-pressed', exportMoment === 'beforeAi' ? 'true' : 'false');
    if (qrDialog && qrDialog.open) {
      const snap = getExportSnapshot();
      renderQrInto(el('qrBox'), buildShareUrl(true, snap.fen, snap.shareSide));
    }
  }
  el('momentCurrentBtn').onclick = () => { exportMoment = 'current'; syncExportMomentUI(); };
  el('momentBeforeAiBtn').onclick = () => { exportMoment = 'beforeAi'; syncExportMomentUI(); };

  function openNotationDialog(view = 'notation') {
    const isShare = view === 'share';
    el('exportStatus').textContent = '';
    el('importStatus').textContent = '';
    el('photoPromptStatus').textContent = '';
    if (el('copyFallbackRow')) el('copyFallbackRow').hidden = true;
    const titleEl = el('notationDialogTitle');
    if (titleEl) {
      titleEl.dataset.text = isShare ? 'shareExportTitle' : 'notationTitle';
      titleEl.textContent = T()[isShare ? 'shareExportTitle' : 'notationTitle'];
    }
    if (el('exportShareGroup')) el('exportShareGroup').hidden = !isShare;
    if (el('exportNotationGroup')) el('exportNotationGroup').hidden = isShare;
    if (el('importSection')) el('importSection').hidden = isShare;
    if (el('shareChallengeRow')) {
      el('shareChallengeRow').hidden = !(isShare && mode === 'study' && studyData && studyData.moves.length > 0);
      if (el('shareChallengeCheck') && !isShare) el('shareChallengeCheck').checked = false;
    }
    const roomBox = el('exportRoomBox');
    if (roomBox) {
      const inOnline = isShare && pvpMode === 'online' && Boolean(pvpRoomCode);
      roomBox.hidden = !inOnline;
      if (inOnline) {
        const t = T();
        const labelEl = el('exportRoomLabel');
        if (labelEl) {
          let txt = t.pvpRoomBadge.replace('{code}', pvpRoomCode);
          if (pvpSpectatorCount > 0) txt += ' · ' + t.pvpSpectatorCount.replace('{n}', String(pvpSpectatorCount));
          labelEl.textContent = txt;
        }
        const linkBtn = el('exportRoomLinkBtn');
        if (linkBtn) {
          linkBtn.textContent = (pvpConnected || pvpSpectator) ? t.pvpCopySpectate : t.pvpCopyInvite;
        }
      }
    }
    exportMoment = 'current';
    syncExportMomentUI();
    notationDialog.showModal();
  }

  el('notationBtn').onclick = () => {
    gameDialog.close();
    openNotationDialog('notation');
  };

  if (el('quickShareBtn')) {
    el('quickShareBtn').onclick = () => {
      openNotationDialog('share');
    };
  }

  if (el('exportRoomLinkBtn')) {
    el('exportRoomLinkBtn').onclick = () => {
      if (!pvpRoomCode) return;
      copyText(buildRoomInviteUrl(pvpRoomCode), el('exportStatus'), T().pvpInviteCopied.replace('{code}', pvpRoomCode), el('exportRoomLinkBtn'));
    };
  }
  if (el('exportRoomQrBtn')) {
    el('exportRoomQrBtn').onclick = () => {
      if (!pvpRoomCode || !qrDialog) return;
      const url = buildRoomInviteUrl(pvpRoomCode);
      renderQrInto(el('qrBox'), url);
      if (el('qrDialogTitle')) el('qrDialogTitle').textContent = T().pvpRoomBadge.replace('{code}', pvpRoomCode);
      if (el('qrDialogHint')) el('qrDialogHint').textContent = url;
      qrDialog.showModal();
    };
  }

  function currentPgnText() {
    const snap = getExportSnapshot();
    const t = T();
    const res = mode === 'play' && gameStatus.over && exportMoment === 'current'
      ? (gameStatus.winner === 'w' ? '1-0' : (gameStatus.winner === 'b' ? '0-1' : '1/2-1/2'))
      : (pvpOutcome ? (pvpOutcome.reason === 'draw' ? '1/2-1/2' : (pvpOutcome.winner === 'w' ? '1-0' : '0-1')) : '*');
    const whiteName = pvpMode === 'ai'
      ? (playerSide === 'w' ? t.playerLabel : `${t.aiLabel} (${t['level' + level]})`)
      : t.sideWhite;
    const blackName = pvpMode === 'ai'
      ? (playerSide === 'b' ? t.playerLabel : `${t.aiLabel} (${t['level' + level]})`)
      : t.sideBlack;
    return E.exportPgn(snap.startFen, snap.moves, res, {
      white: whiteName,
      black: blackName
    });
  }

  function currentFenText() {
    return getExportSnapshot().fen;
  }

  let toastTimer = null;
  let toastSeq = 0;
  function showToast(msg, anchorEl = null) {
    const toast = el('appToast');
    if (!toast || !msg) return;
    const seq = ++toastSeq;
    toast.textContent = msg;
    const trigger = anchorEl || (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);
    toast.classList.remove('is-anchored', 'show');
    toast.style.left = '';
    toast.style.top = '';
    toast.hidden = false;
    try {
      if (typeof toast.showPopover === 'function') {
        if (toast.matches(':popover-open')) toast.hidePopover();
        toast.showPopover();
      }
    } catch {}
    if (trigger && typeof trigger.getBoundingClientRect === 'function') {
      const r = trigger.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        toast.classList.add('is-anchored');
        const tw = toast.offsetWidth || 180;
        const th = toast.offsetHeight || 36;
        const margin = 12;
        const cx = Math.max(margin + tw / 2, Math.min(window.innerWidth - margin - tw / 2, r.left + r.width / 2));
        const topAbove = r.top - th - 10;
        const y = topAbove >= margin ? topAbove : Math.min(window.innerHeight - th - margin, r.bottom + 10);
        toast.style.left = `${Math.round(cx)}px`;
        toast.style.top = `${Math.round(y)}px`;
      }
    }
    void toast.offsetWidth;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (seq !== toastSeq) return;
      toast.classList.remove('show');
      setTimeout(() => {
        if (seq !== toastSeq) return;
        try { if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) toast.hidePopover(); } catch {}
        toast.hidden = true;
      }, 200);
    }, 1800);
  }

  function tryCopySync(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
      const host = document.querySelector('dialog[open]') || document.body;
      host.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch { return false; }
  }

  async function copyText(text, statusNode, okMsg, anchorEl = null) {
    const fbRow = el('copyFallbackRow');
    if (fbRow) fbRow.hidden = true;
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {}
    }
    if (!copied) copied = tryCopySync(text);
    if (copied) {
      if (statusNode) { statusNode.className = 'inline-status'; statusNode.textContent = okMsg; }
      showToast(okMsg, anchorEl);
      return true;
    }
    const ta = el('copyFallbackInput');
    if (fbRow && ta && notationDialog && notationDialog.open) {
      ta.value = text;
      fbRow.hidden = false;
      ta.focus();
      ta.select();
      if (statusNode) { statusNode.className = 'inline-status'; statusNode.textContent = T().copyFallbackShown; }
      return false;
    }
    const cfDlg = el('copyFallbackDialog');
    const cfInp = el('copyFallbackDialogInput');
    if (cfDlg && cfInp) {
      if (el('copyFallbackDialogMsg')) el('copyFallbackDialogMsg').textContent = okMsg || T().copyFallbackShown;
      cfInp.value = text;
      cfDlg.showModal();
      cfInp.focus();
      cfInp.select();
      return false;
    }
    showToast(T().copyFallbackShown, anchorEl);
    return false;
  }

  function renderQrInto(container, url) {
    container.innerHTML = '';
    if (typeof QrEncode !== 'function') return false;
    const grid = QrEncode(url, 'raw', { border: 3, scale: 1 });
    let path = '';
    grid.forEach((row, y) => row.forEach((bit, x) => { if (bit) path += `M${x} ${y}h1v1h-1z`; }));
    const svg = svgEl('svg', { viewBox: `0 0 ${grid.length} ${grid.length}`, 'shape-rendering': 'crispEdges' });
    svg.appendChild(svgEl('path', { fill: '#1f2b26', d: path }));
    container.appendChild(svg);
    return true;
  }

  el('showQrBtn').onclick = () => {
    const snap = getExportSnapshot();
    const url = buildShareUrl(true, snap.fen, snap.shareSide);
    renderQrInto(el('qrBox'), url);
    if (el('qrDialogTitle')) el('qrDialogTitle').textContent = T().showQr;
    if (el('qrDialogHint')) el('qrDialogHint').textContent = T().qrCaption;
    if (qrDialog) qrDialog.showModal();
  };

  async function renderCleanSharePng(captionText, customBoard = null) {
    try {
      let clone;
      if (customBoard) {
        const savedBoard = state.board;
        const savedLast = lastMove;
        const savedEval = evalEnabled;
        const savedSel = selectedSq;
        try {
          state.board = customBoard;
          lastMove = null;
          evalEnabled = false;
          selectedSq = -1;
          renderBoard();
          clone = boardSvg.cloneNode(true);
        } finally {
          state.board = savedBoard;
          lastMove = savedLast;
          evalEnabled = savedEval;
          selectedSq = savedSel;
          renderBoard();
        }
      } else {
        clone = boardSvg.cloneNode(true);
      }
      clone.setAttribute('xmlns', SVG_NS);
      clone.setAttribute('width', '960');
      clone.setAttribute('height', '960');
      for (const node of clone.querySelectorAll('[data-share-omit]')) node.remove();
      const svgText = new XMLSerializer().serializeToString(clone);
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      try {
        const img = await new Promise((resolve, reject) => {
          const elImg = new Image();
          elImg.onload = () => resolve(elImg);
          elImg.onerror = reject;
          elImg.setAttribute('src', svgUrl);
        });
        const footerH = 66;
        const canvas = document.createElement('canvas');
        canvas.width = 960;
        canvas.height = 960 + footerH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#f4f1e8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, 960, 960);
        ctx.fillStyle = '#e7e0cf';
        ctx.fillRect(0, 960, 960, footerH);
        ctx.fillStyle = '#2c2a26';
        ctx.font = '600 28px system-ui, -apple-system, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(captionText || T().appTitle, 28, 960 + footerH / 2);
        ctx.fillStyle = '#6c655a';
        ctx.font = '500 24px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(CFG.shortUrlLabel, 932, 960 + footerH / 2);
        const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!pngBlob) return null;
        return new File([pngBlob], CFG.downloadPrefix + '-endgame.png', { type: 'image/png' });
      } finally {
        URL.revokeObjectURL(svgUrl);
      }
    } catch { return null; }
  }

  function triggerFileDownload(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function shareEndgamePosition(fen, turnToMove, sideForShare, statusNode, customBoard = null, anchorEl = null) {
    const t = T();
    const url = buildShareUrl(true, fen, sideForShare);
    const turnLabel = turnToMove === 'w' ? t.whiteFirst : t.blackFirst;
    const text = t.shareEndgameText.replace('{turn}', turnLabel);
    const sharePayload = `${text}\n${url}`;
    const preCopied = tryCopySync(sharePayload);
    const pngFile = await renderCleanSharePng(`${t.appTitle} · ${turnLabel}`, customBoard);

    if (navigator.share) {
      try {
        if (pngFile && navigator.canShare && navigator.canShare({ files: [pngFile] })) {
          await navigator.share({ title: t.shareEndgameTitle, text: sharePayload, files: [pngFile] });
        } else {
          await navigator.share({ title: t.shareEndgameTitle, text, url });
        }
        if (statusNode) { statusNode.className = 'inline-status'; statusNode.textContent = t.sharedEndgame; }
        showToast(t.sharedEndgame, anchorEl);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (pngFile) triggerFileDownload(pngFile);
    const okMsg = pngFile ? t.savedEndgameImgAndCopied : t.copiedEndgameShare;
    if (preCopied) {
      if (statusNode) { statusNode.className = 'inline-status'; statusNode.textContent = okMsg; }
      showToast(okMsg, anchorEl);
    } else {
      await copyText(sharePayload, statusNode, okMsg, anchorEl);
    }
  }

  el('shareEndgameBtn').onclick = () => {
    const snap = getExportSnapshot();
    shareEndgamePosition(snap.fen, snap.turn, snap.shareSide, el('exportStatus'), exportMoment === 'beforeAi' ? snap.board : null, el('shareEndgameBtn'));
  };
  el('downloadPgnBtn').onclick = () => {
    const blob = new Blob([currentPgnText()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.setAttribute('href', url);
    a.download = `${CFG.downloadPrefix}-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    el('exportStatus').textContent = T().downloadedPgn;
    showToast(T().downloadedPgn, el('downloadPgnBtn'));
  };
  el('copyPgnBtn').onclick = () => copyText(currentPgnText(), el('exportStatus'), T().copiedPgn, el('copyPgnBtn'));
  el('copyFenBtn').onclick = () => copyText(currentFenText(), el('exportStatus'), T().copiedFen, el('copyFenBtn'));
  el('copyShareUrlBtn').onclick = () => {
    const snap = getExportSnapshot();
    copyText(buildShareUrl(true, snap.fen, snap.shareSide), el('exportStatus'), T().copiedUrl, el('copyShareUrlBtn'));
  };
  el('copyStudyUrlBtn').onclick = () => {
    const snap = getExportSnapshot();
    const uciMoves = snap.moves.map(m => E.moveToUci(m));
    copyText(buildStudyShareUrl(snap.startFen, uciMoves, uciMoves.length, snap.studyId), el('exportStatus'), T().copiedStudyUrl, el('copyStudyUrlBtn'));
  };
  if (el('shareAppBtn')) {
    el('shareAppBtn').onclick = async () => {
      const t = T();
      const url = PUBLIC_URL;
      const anchor = el('shareAppBtn');
      const statusNode = el('exportStatus');
      if (navigator.share) {
        try {
          await navigator.share({ title: t.appTitle, text: t.shareAppDesc || t.appTitle, url });
          if (statusNode) { statusNode.className = 'inline-status'; statusNode.textContent = t.shareAppCopied || t.copiedUrl; }
          showToast(t.shareAppCopied || t.copiedUrl, anchor);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      await copyText(url, statusNode, t.shareAppCopied || t.copiedUrl, anchor);
    };
  }
  el('importFile').onchange = async ev => {
    const file = ev.target.files?.[0];
    if (!file) return;
    el('importInput').value = await file.text();
    ev.target.value = '';
  };
  el('copyPhotoPromptBtn').onclick = () => copyText(T().photoPromptText, el('photoPromptStatus'), T().copiedPhotoPrompt, el('copyPhotoPromptBtn'));

  el('importToSetupBtn').onclick = () => {
    const status = el('importStatus');
    const raw = el('importInput').value;
    if (!raw.trim()) { status.className = 'inline-status error'; status.textContent = T().err_empty; return; }
    const extracted = E.extractFenFromText(raw);
    if (extracted) {
      notationDialog.close();
      enterSetupMode(extracted.board, extracted.turn);
      const check = E.validateSetup(extracted.board, extracted.turn);
      if (!check.ok) {
        const hint = el('setupHint');
        hint.className = 'setup-hint inline-status error';
        hint.textContent = T()['err_' + check.code] || T().err_invalidSquare;
      }
      return;
    }
    const res = E.importGameOrFen(raw);
    if (!res.ok) { status.className = 'inline-status error'; status.textContent = T()['err_' + res.error] || T().err_unrecognized; return; }
    const st = E.parseFen(res.startFen);
    for (const m of res.moves) E.applyMoveInPlace(st, m);
    notationDialog.close();
    enterSetupMode(st.board, st.turn);
  };

  el('importToStudyBtn').onclick = () => {
    const status = el('importStatus');
    const res = E.importGameOrFen(el('importInput').value);
    if (!res.ok) {
      status.className = 'inline-status error';
      status.textContent = res.error === 'invalidMove'
        ? T().err_invalidMove.replace('{ply}', String(res.ply)).replace('{tok}', res.token)
        : (T()['err_' + res.error] || T().err_unrecognized);
      return;
    }
    notationDialog.close();
    enterStudyMode({ title: T().studyCustomTitle, startFen: res.startFen, moves: res.moves.map(m => E.moveToUci(m)) }, 0);
  };

  el('applyImportBtn').onclick = () => {
    const status = el('importStatus');
    const res = E.importGameOrFen(el('importInput').value);
    if (!res.ok) {
      status.className = 'inline-status error';
      status.textContent = res.error === 'invalidMove'
        ? T().err_invalidMove.replace('{ply}', String(res.ply)).replace('{tok}', res.token)
        : (T()['err_' + res.error] || T().err_unrecognized);
      return;
    }
    disconnectPvpIfActive(true);
    const parsedStart = E.parseFen(res.startFen);
    startFreshGame(res.startFen, parsedStart.turn, res.moves.map(m => E.moveToUci(m)));
    notationDialog.close();
  };

  // --- URL Parameters & Shortcuts ---
  function compactFenForUrl(fen) {
    const parts = fen.trim().split(/\s+/);
    return `${parts[0] || ''}_${parts[1] || 'w'}_${parts[2] || '-'}`;
  }

  function buildShareUrl(includeFen, customFen = null, customSide = null) {
    const useSide = customSide || playerSide;
    const parts = [`level=${level}`, `side=${useSide === 'w' ? 'white' : 'black'}`];
    if (includeFen) parts.push(`fen=${compactFenForUrl(customFen || currentFenText())}`);
    return `${PUBLIC_URL}#${parts.join('&')}`;
  }

  el('copySettingsUrlBtn').onclick = () => copyText(buildShareUrl(false), el('copyUrlStatus'), T().copiedUrl, el('copySettingsUrlBtn'));

  let pendingUrlLaunch = null;
  let pendingUrlEdit = null;
  function checkHashLaunch() {
    const searchParams = new URLSearchParams(location.search);
    const qRoom = searchParams.get('room');
    const rawHash = location.hash.replace(/^#/, '');
    const params = new URLSearchParams(rawHash);
    const hRoom = qRoom || params.get('room');
    if (hRoom && PVP) {
      const cleanCode = PVP.sanitizeRoomCode(hRoom);
      if (cleanCode.length >= 4) {
        if (location.protocol !== 'file:') {
          const cleanUrl = new URL(location.href);
          cleanUrl.searchParams.delete('room');
          if (cleanUrl.hash.includes('room=')) cleanUrl.hash = '';
          history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
        }
        openPvpDialog('join', cleanCode);
        startOnlineGuest(cleanCode);
        return;
      }
    }
    if (!rawHash) return;
    const hLevel = Number(params.get('level'));
    const hSide = params.get('side');
    const hMode = params.get('mode');
    const hFen = params.get('fen');
    const hStudy = params.get('study');
    const hMoves = params.get('moves');
    const hPly = Number(params.get('ply')) || 0;

    if (hStudy) {
      const classic = C.byId(hStudy);
      let payload = null;
      if (classic) {
        payload = classic;
      } else {
        let sFen = E.INITIAL_FEN;
        if (hFen) {
          const parsed = E.parseFen(hFen.replaceAll('_', ' '));
          if (parsed && E.validateSetup(parsed.board, parsed.turn).ok) sFen = E.stateToFen(parsed);
        }
        const rawMoves = hMoves ? hMoves.split(',').map(s => s.trim()).filter(Boolean) : [];
        const st = E.parseFen(sFen);
        const validMoves = [];
        for (const u of rawMoves) {
          const m = E.uciToMove(st, u);
          if (!m) break;
          validMoves.push(u);
          E.applyMoveInPlace(st, m);
        }
        payload = { title: T().studySharedTitle, startFen: sFen, moves: validMoves };
      }
      enterStudyMode(payload, hPly);
      if (params.get('challenge') === '1' && studyData && studyData.moves.length > 0) {
        studyGuessMode = true;
        if (evalEnabled) { studyEvalPausedByGuess = true; evalEnabled = false; }
        evalArrows = [];
        updateStatusAndButtons();
        renderBoard();
      }
      if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
      return;
    }

    const nextLevel = (Number.isInteger(hLevel) && hLevel >= 1 && hLevel <= MAX_LEVEL) ? hLevel : null;
    const nextSide = (hSide === 'white' || hSide === 'w') ? 'w' : ((hSide === 'black' || hSide === 'b') ? 'b' : null);
    let validFen = null;
    if (hFen) {
      const parsed = E.parseFen(hFen.replaceAll('_', ' '));
      if (parsed && E.validateSetup(parsed.board, parsed.turn).ok) validFen = E.stateToFen(parsed);
    }
    if (!nextLevel && !nextSide && !validFen && hMode !== 'endgame') return;

    const applyLaunch = () => {
      if (nextLevel) { level = nextLevel; levelSelect.value = String(level); }
      if (validFen) {
        const p = E.parseFen(validFen);
        startFreshGame(validFen, nextSide || p.turn, []);
      } else if (hMode === 'endgame') {
        enterSetupMode(state.board.slice(), state.turn);
      } else if (nextSide && nextSide !== playerSide) {
        playerSide = nextSide;
        saveState();
        updateStatusAndButtons();
        renderBoard();
        if (!gameStatus.over && state.turn !== playerSide) maybeRunAi();
      }
      if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
    };
    const applyEdit = () => {
      if (nextLevel) { level = nextLevel; levelSelect.value = String(level); }
      if (validFen) {
        const p = E.parseFen(validFen);
        if (nextSide) playerSide = nextSide;
        enterSetupMode(p.board, p.turn);
      } else {
        enterSetupMode(state.board.slice(), state.turn);
      }
      if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
    };

    const hasProgress = cursor > 0 || startFen !== E.INITIAL_FEN;
    if (hasProgress && (validFen || hMode === 'endgame')) {
      pendingUrlLaunch = applyLaunch;
      pendingUrlEdit = applyEdit;
      el('urlConfirmSummary').textContent = validFen ? T().urlConfirmFen : T().urlConfirmEndgame;
      urlConfirmDialog.showModal();
    } else {
      applyLaunch();
    }
  }

  el('urlKeepBtn').onclick = () => {
    pendingUrlLaunch = pendingUrlEdit = null;
    if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
    urlConfirmDialog.close();
  };
  el('urlEditBtn').onclick = () => { const fn = pendingUrlEdit; pendingUrlLaunch = pendingUrlEdit = null; urlConfirmDialog.close(); if (fn) fn(); };
  el('urlApplyBtn').onclick = () => { const fn = pendingUrlLaunch; pendingUrlLaunch = pendingUrlEdit = null; urlConfirmDialog.close(); if (fn) fn(); };

  // --- Help & Preferences ---
  const soundToggle = el('soundToggle');
  const evalProfileSelect = el('evalProfileSelect');
  const evalSelfSelect = el('evalSelfSelect');
  const evalOpponentSelect = el('evalOpponentSelect');
  soundToggle.checked = prefs.sound;
  soundToggle.onchange = () => { prefs.sound = soundToggle.checked; savePrefs(); };
  evalProfileSelect.value = prefs.evalProfile;
  evalProfileSelect.onchange = () => {
    const v = evalProfileSelect.value;
    prefs.evalProfile = (v === 'fast' || v === 'ultra') ? v : 'deep';
    savePrefs();
    if (evalEnabled && (mode === 'play' || mode === 'study')) refreshEvaluation();
  };
  if (evalSelfSelect) {
    evalSelfSelect.onchange = () => {
      prefs.evalSelf = Math.max(1, Math.min(MAX_LEVEL, Number(evalSelfSelect.value) || MAX_LEVEL));
      savePrefs();
      if (evalEnabled && (mode === 'play' || mode === 'study')) refreshEvaluation();
    };
  }
  if (evalOpponentSelect) {
    evalOpponentSelect.onchange = () => {
      const v = evalOpponentSelect.value;
      prefs.evalOpponent = v === 'auto' ? 'auto' : Math.max(1, Math.min(MAX_LEVEL, Number(v) || MAX_LEVEL));
      savePrefs();
      if (evalEnabled && (mode === 'play' || mode === 'study')) refreshEvaluation();
    };
  }

  function updateStartupStatus() {}

  window.chessCanApplyUpdate = () => (
    mode === 'play' &&
    pvpMode === 'ai' &&
    cursor === 0 &&
    moves.length === 0 &&
    startFen === E.INITIAL_FEN &&
    !aiThinking
  );

  // --- Translation ---
  el('version').textContent = RELEASE;
  languageEl.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) languageEl.add(new Option(text.name, code));

  function populateLevels() {
    const t = T();
    levelSelect.innerHTML = '';
    for (const i of CFG.levels) levelSelect.add(new Option(`${i}. ${t['level' + i]}`, String(i)));
    levelSelect.value = String(level);
    if (evalSelfSelect) {
      evalSelfSelect.innerHTML = '';
      for (const i of CFG.levels) evalSelfSelect.add(new Option(t['level' + i], String(i)));
      evalSelfSelect.value = String(prefs.evalSelf);
      evalSelfSelect.title = t.evalSelfLabel;
    }
    if (evalOpponentSelect) {
      evalOpponentSelect.innerHTML = '';
      for (const i of CFG.levels) evalOpponentSelect.add(new Option(t['level' + i], String(i)));
      const oppVal = prefs.evalOpponent === 'auto' ? MAX_LEVEL : (Number(prefs.evalOpponent) || MAX_LEVEL);
      evalOpponentSelect.value = String(oppVal);
      evalOpponentSelect.title = t.evalOppLabel;
    }
  }

  function translate() {
    const code = currentLang();
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appTitle;
    languageEl.options[0].textContent = t.auto;
    languageEl.value = langChoice || 'auto';
    for (const id of ['language', 'help', 'close']) if (el(id)) el(id).setAttribute('aria-label', t[id]);
    if (el('quickShareBtn')) {
      el('quickShareBtn').setAttribute('aria-label', t.quickShare || 'Share');
      el('quickShareBtn').setAttribute('title', t.quickShare || 'Share');
    }
    if (el('errorFallbackMsg') && t.errorFallbackMsg) el('errorFallbackMsg').textContent = t.errorFallbackMsg;
    if (el('errorReloadBtn') && t.errorReload) el('errorReloadBtn').textContent = t.errorReload;
    if (el('errorResetBtn') && t.errorReset) el('errorResetBtn').textContent = t.errorReset;
    levelSelect.setAttribute('aria-label', t.difficultyLabel);
    for (const node of document.querySelectorAll('[data-text]')) {
      const val = t[node.dataset.text];
      if (val !== undefined) node.textContent = val;
    }
    for (const node of document.querySelectorAll('[data-html]')) {
      const val = t[node.dataset.html];
      if (val !== undefined) node.innerHTML = val;
    }
    populateLevels();
    updateStartupStatus();
    updateStatusAndButtons();
    renderBoard();
  }

  languageEl.onchange = () => {
    langChoice = matchLanguage(languageEl.value);
    if (langChoice) safeStorageSet(LANG_KEY, langChoice);
    else safeStorageRemove(LANG_KEY);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => { if (!langChoice) translate(); });
  window.addEventListener('hashchange', checkHashLaunch);
  el('help').onclick = () => {
    el('copyUrlStatus').textContent = '';
    updateStartupStatus();
    helpDialog.showModal();
  };

  if (location.protocol !== 'file:') {
    const u = new URL(location.href);
    if (u.searchParams.has('from')) {
      u.searchParams.delete('from');
      history.replaceState(null, '', u.href);
    }
  }

  // --- Two-Player (Online P2P & Same-Device Tabletop) ---
  function formatRulesSummary(r) {
    const t = T();
    const undoStr = r.undo === 'none' ? t.pvpUndoNone : t.pvpUndoConsent;
    const astStr = r.assist === 'off' ? t.pvpAssistOff
      : (r.assist === 'both' ? t.pvpAssistBoth
        : (r.assist === 'red' ? t.pvpAssistWhite : t.pvpAssistBlack));
    return `${undoStr} · ${astStr}`;
  }

  function buildRoomInviteUrl(code) {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return `${location.origin}${location.pathname}?room=${code}`;
    }
    return `${PUBLIC_URL}?room=${code}`;
  }

  function renderPvpQr(code) {
    const box = el('pvpQrBox');
    if (!box) return;
    renderQrInto(box, buildRoomInviteUrl(code));
  }

  function syncLobbyButtons() {
    el('pvpSideW').setAttribute('aria-pressed', lobbyHostSide === 'w' ? 'true' : 'false');
    el('pvpSideB').setAttribute('aria-pressed', lobbyHostSide === 'b' ? 'true' : 'false');
    el('pvpSideRand').setAttribute('aria-pressed', lobbyHostSide === 'rand' ? 'true' : 'false');
    el('pvpUndoConsent').setAttribute('aria-pressed', lobbyRules.undo === 'consent' ? 'true' : 'false');
    el('pvpUndoNone').setAttribute('aria-pressed', lobbyRules.undo === 'none' ? 'true' : 'false');
    if (el('pvpAssistSelect')) el('pvpAssistSelect').value = lobbyRules.assist || 'off';
    if (el('pvpStartPosSelect') && el('pvpStartFenRow')) {
      el('pvpStartFenRow').hidden = el('pvpStartPosSelect').value !== 'fen';
    }
    if (el('pvpLocalStartPosSelect') && el('pvpLocalStartFenRow')) {
      el('pvpLocalStartFenRow').hidden = el('pvpLocalStartPosSelect').value !== 'fen';
    }
  }

  function setPvpLobbyBusy(busy) {
    if (el('pvpCreateBtn')) el('pvpCreateBtn').disabled = busy;
    if (el('pvpJoinBtn')) el('pvpJoinBtn').disabled = busy;
  }

  function sendPvpRequest(kind, payload = {}) {
    if (!pvpConnected || !pvpSession || pvpSpectator) return null;
    const reqId = `${pvpSession.role || 'p'}_${++pvpReqSeq}`;
    pvpPendingOut = { type: kind, reqId };
    pvpSession.send({ type: 'req_' + kind, reqId, ...payload });
    return reqId;
  }

  function handleIncomingPvpReq(req, text) {
    if (pvpPendingOut) {
      if (pvpSession && pvpSession.role === 'host') {
        pvpSession.send({ type: 'res_' + req.type, ok: false, reqId: req.reqId });
        return;
      }
      pvpPendingOut = null;
    }
    showConsentBanner(req, text);
  }

  function acceptMatchingRes(kind, msg) {
    if (!pvpPendingOut || pvpPendingOut.type !== kind) return false;
    if (msg.reqId && pvpPendingOut.reqId && msg.reqId !== pvpPendingOut.reqId) return false;
    pvpPendingOut = null;
    return true;
  }

  function setPvpLobbyTab(tab) {
    el('pvpTabCreate').setAttribute('aria-pressed', tab === 'create' ? 'true' : 'false');
    el('pvpTabJoin').setAttribute('aria-pressed', tab === 'join' ? 'true' : 'false');
    el('pvpTabLocal').setAttribute('aria-pressed', tab === 'local' ? 'true' : 'false');
    el('pvpPaneCreate').hidden = tab !== 'create';
    el('pvpPaneJoin').hidden = tab !== 'join';
    el('pvpPaneLocal').hidden = tab !== 'local';
  }

  function openPvpDialog(tab = 'create', prefillCode = '') {
    if (!pvpDialog) return;
    el('pvpLobbyStatus').textContent = '';
    el('pvpActiveStatus').textContent = '';
    const inOnline = pvpMode === 'online' && Boolean(pvpSession);
    el('pvpLobbyPanel').hidden = inOnline;
    el('pvpActivePanel').hidden = !inOnline;
    if (inOnline) {
      const t = T();
      let info = t.pvpRoomBadge.replace('{code}', pvpRoomCode);
      if (pvpSpectator) info += ' · ' + t.modeTagSpectator;
      else if (pvpSpectatorCount > 0) info += ' · ' + t.pvpSpectatorCount.replace('{n}', String(pvpSpectatorCount));
      el('pvpActiveInfo').textContent = info;
      const copyBtn = el('pvpActiveCopyBtn');
      if (copyBtn) copyBtn.textContent = (pvpConnected || pvpSpectator) ? t.pvpCopySpectate : t.pvpCopyInvite;
      if (el('pvpActiveRulesBox')) el('pvpActiveRulesBox').hidden = pvpSpectator;
      if (el('pvpActiveActionRow')) el('pvpActiveActionRow').hidden = pvpSpectator;
      el('pvpMidUndo').value = pvpRules.undo;
      el('pvpMidAssist').value = pvpRules.assist;
    } else {
      setPvpLobbyBusy(false);
      syncLobbyButtons();
      el('pvpCreatedBox').hidden = true;
      setPvpLobbyTab(tab);
      if (prefillCode) el('pvpJoinInput').value = prefillCode;
    }
    if (!pvpDialog.open) pvpDialog.showModal();
  }

  function clearConsentBanner() {
    pvpIncomingReq = null;
    el('pvpConsentBanner').hidden = true;
    el('pvpDrawResignBar').hidden = true;
  }

  function showConsentBanner(req, text) {
    pvpIncomingReq = req;
    el('pvpConsentText').textContent = text;
    el('pvpConsentBanner').hidden = false;
  }

  function broadcastSpectatorSync() {
    if (pvpMode !== 'online' || !pvpSession || pvpSession.role !== 'host') return;
    if (typeof pvpSession.sendToSpectators === 'function') {
      pvpSession.sendToSpectators({
        type: 'sync',
        hostSide: playerSide,
        startFen,
        moves,
        cursor,
        rules: pvpRules,
        outcome: pvpOutcome,
        spectators: pvpSpectatorCount
      });
    }
  }

  function leavePvpToAi() {
    disconnectPvpIfActive(true);
    setPvpLobbyBusy(false);
    if (pvpDialog && pvpDialog.open) pvpDialog.close();
    updateStatusAndButtons();
    renderBoard();
    if (!gameStatus.over && state.turn !== playerSide) maybeRunAi();
  }

  function handlePvpMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    const t = T();
    const isHost = Boolean(pvpSession && pvpSession.role === 'host');
    if (msg.type === 'hello' || msg.type === 'sync') {
      if (isHost) return;
      pvpRules = PVP.normalizeRules(msg.rules);
      if (msg.role === 'spectator') {
        pvpSpectator = true;
        playerSide = 'w';
      } else if (msg.type === 'hello') {
        pvpSpectator = false;
        playerSide = msg.hostSide === 'w' ? 'b' : 'w';
      }
      if (typeof msg.spectators === 'number') pvpSpectatorCount = msg.spectators;
      startFen = (typeof msg.startFen === 'string' && E.parseFen(msg.startFen)) ? msg.startFen : E.INITIAL_FEN;
      moves = Array.isArray(msg.moves) ? msg.moves.filter(u => typeof u === 'string') : [];
      cursor = Number.isInteger(msg.cursor) ? Math.max(0, Math.min(moves.length, msg.cursor)) : moves.length;
      pvpOutcome = msg.outcome || null;
      pvpOppAssistActive = false;
      pvpPendingOut = null;
      clearConsentBanner();
      if (!pvpSpectator) evalEnabled = false;
      evalArrows = [];
      selectedSq = -1;
      mode = 'play';
      rebuildPosition();
      updateStatusAndButtons();
      renderBoard();
      if (pvpDialog && pvpDialog.open) pvpDialog.close();
      if (evalEnabled && pvpSpectator && !gameStatus.over && !pvpOutcome) refreshEvaluation();
    } else if (msg.type === 'req_sync') {
      if (isHost && pvpSession) {
        pvpSession.send({
          type: 'sync',
          hostSide: playerSide,
          startFen,
          moves,
          cursor,
          rules: pvpRules,
          outcome: pvpOutcome,
          spectators: pvpSpectatorCount
        });
      }
    } else if (msg.type === 'spectators') {
      pvpSpectatorCount = Math.max(0, Number(msg.count) || 0);
      updateStatusAndButtons();
    } else if (msg.type === 'move' && typeof msg.uci === 'string') {
      if (pvpSpectator || pvpOutcome || gameStatus.over) return;
      if (state.turn === playerSide) return;
      if (Number.isInteger(msg.ply) && msg.ply !== cursor + 1) {
        if (!isHost && pvpSession) pvpSession.send({ type: 'req_sync' });
        return;
      }
      const m = E.uciToMove(state, msg.uci);
      if (!m) {
        if (!isHost && pvpSession) pvpSession.send({ type: 'req_sync' });
        return;
      }
      commitMove(m, false);
      if (typeof msg.hash === 'string' && msg.hash !== E.positionKey(state)) {
        if (!isHost && pvpSession) pvpSession.send({ type: 'req_sync' });
      }
    } else if (msg.type === 'req_undo') {
      if (pvpSpectator || pvpRules.undo === 'none') return;
      const targetPly = Math.max(0, Math.min(cursor, Number(msg.targetPly) || 0));
      handleIncomingPvpReq({ type: 'undo', targetPly, reqId: msg.reqId }, t.pvpReqUndoIncoming.replace('{n}', String(targetPly)));
    } else if (msg.type === 'res_undo') {
      if (pvpSpectator || !acceptMatchingRes('undo', msg)) return;
      if (msg.ok) {
        abortAllSearch();
        cursor = Math.max(0, Math.min(moves.length, Number(msg.targetPly) || 0));
        moves = moves.slice(0, cursor);
        selectedSq = -1;
        evalArrows = [];
        pvpOutcome = null;
        rebuildPosition();
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else {
        statusText.textContent = t.pvpDeclined;
      }
    } else if (msg.type === 'req_swap') {
      if (pvpSpectator) return;
      handleIncomingPvpReq({ type: 'swap', reqId: msg.reqId }, t.pvpReqSwapIncoming);
    } else if (msg.type === 'res_swap') {
      if (pvpSpectator || !acceptMatchingRes('swap', msg)) return;
      if (msg.ok) {
        playerSide = E.opposite(playerSide);
        selectedSq = -1;
        evalArrows = [];
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else {
        statusText.textContent = t.pvpDeclined;
      }
    } else if (msg.type === 'req_rules' && msg.rules) {
      if (pvpSpectator) return;
      const proposed = PVP.normalizeRules(msg.rules);
      handleIncomingPvpReq({ type: 'rules', rules: proposed, reqId: msg.reqId }, t.pvpReqRulesIncoming.replace('{summary}', formatRulesSummary(proposed)));
    } else if (msg.type === 'res_rules') {
      if (pvpSpectator || !acceptMatchingRes('rules', msg)) return;
      if (msg.ok && msg.rules) {
        pvpRules = PVP.normalizeRules(msg.rules);
        if (!PVP.canUseAssist(pvpRules, playerSide)) { evalEnabled = false; evalArrows = []; }
        broadcastSpectatorSync();
        if (pvpDialog && pvpDialog.open) pvpDialog.close();
        updateStatusAndButtons();
        renderBoard();
        showToast(t.pvpAccepted);
      } else {
        if (el('pvpActiveStatus')) el('pvpActiveStatus').textContent = t.pvpDeclined;
        statusText.textContent = t.pvpDeclined;
        showToast(t.pvpDeclined);
      }
    } else if (msg.type === 'req_draw') {
      if (pvpSpectator) return;
      handleIncomingPvpReq({ type: 'draw', reqId: msg.reqId }, t.pvpReqDrawIncoming);
    } else if (msg.type === 'res_draw') {
      if (pvpSpectator || !acceptMatchingRes('draw', msg)) return;
      if (msg.ok) {
        pvpOutcome = { reason: 'draw', winner: null };
        evalEnabled = false;
        evalArrows = [];
        broadcastSpectatorSync();
        if (pvpDialog && pvpDialog.open) pvpDialog.close();
        updateStatusAndButtons();
        renderBoard();
        showToast(t.pvpDrawAgreed);
      } else {
        statusText.textContent = t.pvpDeclined;
        showToast(t.pvpDeclined);
      }
    } else if (msg.type === 'req_rematch') {
      if (pvpSpectator) return;
      handleIncomingPvpReq({ type: 'rematch', reqId: msg.reqId }, t.pvpReqRematchIncoming);
    } else if (msg.type === 'res_rematch') {
      if (pvpSpectator || !acceptMatchingRes('rematch', msg)) return;
      if (msg.ok) {
        playerSide = E.opposite(playerSide);
        pvpOutcome = null;
        pvpOppAssistActive = false;
        moves = [];
        cursor = 0;
        selectedSq = -1;
        evalArrows = [];
        rebuildPosition();
        broadcastSpectatorSync();
        if (pvpDialog && pvpDialog.open) pvpDialog.close();
        updateStatusAndButtons();
        renderBoard();
        showToast(t.pvpAccepted);
      } else {
        statusText.textContent = t.pvpDeclined;
        showToast(t.pvpDeclined);
      }
    } else if (msg.type === 'resign') {
      if (pvpSpectator) return;
      pvpOutcome = { reason: 'resign', winner: playerSide };
      evalEnabled = false;
      evalArrows = [];
      broadcastSpectatorSync();
      updateStatusAndButtons();
      renderBoard();
    } else if (msg.type === 'assist_state') {
      if (pvpSpectator) return;
      pvpOppAssistActive = Boolean(msg.active);
      updateStatusAndButtons();
    }
  }

  function resolvePvpStartFen(selectId, inputId) {
    const modeVal = el(selectId) ? el(selectId).value : 'standard';
    if (modeVal === 'current') {
      return { ok: true, fen: E.stateToFen(state) };
    }
    if (modeVal === 'fen') {
      const raw = el(inputId) ? el(inputId).value.trim() : '';
      const parsed = E.extractFenFromText(raw) || E.parseFen(raw);
      if (!parsed) return { ok: false, error: T().err_invalidFen };
      const check = E.validateSetup(parsed.board, parsed.turn);
      if (!check.ok) return { ok: false, error: T()['err_' + check.code] || T().err_invalidFen };
      return { ok: true, fen: E.stateToFen(parsed) };
    }
    return { ok: true, fen: E.INITIAL_FEN };
  }

  function startOnlineHost(customCode) {
    if (!PVP) return;
    const fenRes = resolvePvpStartFen('pvpStartPosSelect', 'pvpStartFenInput');
    if (!fenRes.ok) {
      el('pvpLobbyStatus').textContent = fenRes.error;
      return;
    }
    if (pvpSession) { pvpSession.close(); pvpSession = null; }
    abortAllSearch();
    setPvpLobbyBusy(true);
    const code = customCode || PVP.generateRoomCode();
    pvpMode = 'online';
    pvpRoomCode = code;
    pvpConnected = false;
    pvpSpectator = false;
    pvpSpectatorCount = 0;
    spectatorFlipped = false;
    pvpPendingOut = null;
    clearConsentBanner();
    pvpRules = PVP.normalizeRules(lobbyRules);
    pvpOutcome = null;
    pvpOppAssistActive = false;
    playerSide = lobbyHostSide === 'rand' ? (Math.random() < 0.5 ? 'w' : 'b') : lobbyHostSide;
    startFen = fenRes.fen;
    moves = [];
    cursor = 0;
    selectedSq = -1;
    evalEnabled = false;
    evalArrows = [];
    mode = 'play';
    rebuildPosition();

    el('pvpCreatedCode').textContent = code;
    el('pvpCreatedBox').hidden = false;
    renderPvpQr(code);

    pvpSession = PVP.createRoom('chess', code, {
      onStatus(st, detail) {
        const t = T();
        if (st === 'signaling') el('pvpLobbyStatus').textContent = t.pvpStatusSignaling;
        else if (st === 'waiting') {
          setPvpLobbyBusy(false);
          el('pvpLobbyStatus').textContent = t.pvpStatusWaiting.replace('{code}', code);
        } else if (st === 'connecting') el('pvpLobbyStatus').textContent = t.pvpStatusConnecting;
        else if (st === 'connected') {
          setPvpLobbyBusy(false);
          pvpConnected = true;
          pvpSession.send({
            type: 'hello',
            role: 'player',
            hostSide: playerSide,
            startFen,
            moves,
            cursor,
            rules: pvpRules,
            outcome: pvpOutcome,
            spectators: pvpSpectatorCount
          });
          if (pvpDialog && pvpDialog.open) pvpDialog.close();
          updateStatusAndButtons();
          renderBoard();
        } else if (st === 'disconnected') {
          setPvpLobbyBusy(false);
          pvpConnected = false;
          pvpOppAssistActive = false;
          pvpPendingOut = null;
          clearConsentBanner();
          updateStatusAndButtons();
          statusText.textContent = t.pvpStatusDisconnected;
        } else if (st === 'error') {
          setPvpLobbyBusy(false);
          if (detail === 'roomTaken') {
            el('pvpLobbyStatus').textContent = t.pvpErrTaken;
            startOnlineHost(PVP.generateRoomCode());
          } else {
            el('pvpLobbyStatus').textContent = detail === 'unsupported' ? t.pvpErrUnsupported : t.pvpErrNetwork;
          }
        }
      },
      onMessage: handlePvpMessage,
      onSpectator(ev, count, sendOne) {
        pvpSpectatorCount = count;
        if (ev === 'joined' && typeof sendOne === 'function') {
          sendOne({
            type: 'hello',
            role: 'spectator',
            hostSide: playerSide,
            startFen,
            moves,
            cursor,
            rules: pvpRules,
            outcome: pvpOutcome,
            spectators: count
          });
        }
        if (pvpConnected && pvpSession) {
          pvpSession.send({ type: 'spectators', count });
        }
        broadcastSpectatorSync();
        updateStatusAndButtons();
      }
    });
    updateStatusAndButtons();
    renderBoard();
  }

  function startOnlineGuest(rawCode) {
    if (!PVP) return;
    const code = PVP.sanitizeRoomCode(rawCode);
    if (code.length < 4) {
      el('pvpLobbyStatus').textContent = T().pvpErrInvalid;
      return;
    }
    if (pvpSession) { pvpSession.close(); pvpSession = null; }
    abortAllSearch();
    setPvpLobbyBusy(true);
    pvpMode = 'online';
    pvpRoomCode = code;
    pvpConnected = false;
    pvpSpectator = false;
    pvpSpectatorCount = 0;
    spectatorFlipped = false;
    pvpPendingOut = null;
    clearConsentBanner();
    pvpOutcome = null;
    pvpOppAssistActive = false;
    mode = 'play';

    pvpSession = PVP.joinRoom('chess', code, {
      onStatus(st, detail) {
        const t = T();
        if (st === 'signaling') el('pvpLobbyStatus').textContent = t.pvpStatusSignaling;
        else if (st === 'connecting') el('pvpLobbyStatus').textContent = t.pvpStatusConnecting;
        else if (st === 'connected') {
          setPvpLobbyBusy(false);
          pvpConnected = true;
          el('pvpLobbyStatus').textContent = t.pvpStatusConnected.replace('{code}', code);
          updateStatusAndButtons();
        } else if (st === 'disconnected') {
          setPvpLobbyBusy(false);
          pvpConnected = false;
          pvpOppAssistActive = false;
          pvpPendingOut = null;
          clearConsentBanner();
          updateStatusAndButtons();
          statusText.textContent = t.pvpStatusDisconnected;
        } else if (st === 'error') {
          setPvpLobbyBusy(false);
          if (pvpSession) { pvpSession.close(); pvpSession = null; }
          pvpMode = 'ai';
          pvpConnected = false;
          pvpSpectator = false;
          pvpRoomCode = '';
          el('pvpLobbyStatus').textContent = detail === 'roomNotFound' ? t.pvpErrNotFound
            : (detail === 'unsupported' ? t.pvpErrUnsupported : t.pvpErrNetwork);
          updateStatusAndButtons();
        }
      },
      onMessage: handlePvpMessage
    });
    updateStatusAndButtons();
  }

  function startLocalMatch(orient) {
    const fenRes = resolvePvpStartFen('pvpLocalStartPosSelect', 'pvpLocalStartFenInput');
    if (!fenRes.ok) {
      el('pvpLobbyStatus').textContent = fenRes.error;
      return;
    }
    disconnectPvpIfActive(false);
    abortAllSearch();
    pvpMode = 'local';
    pvpConnected = false;
    pvpOutcome = null;
    pvpOppAssistActive = false;
    localOrient = (orient === 'same' || orient === 'flip') ? orient : 'face';
    startFen = fenRes.fen;
    moves = [];
    cursor = 0;
    selectedSq = -1;
    evalArrows = [];
    mode = 'play';
    rebuildPosition();
    localFlipped = localOrient === 'flip' ? (state.turn === 'b') : false;
    if (pvpDialog && pvpDialog.open) pvpDialog.close();
    updateStatusAndButtons();
    renderBoard();
    if (evalEnabled && !gameStatus.over) refreshEvaluation();
  }

  if (el('pvpBtn')) el('pvpBtn').onclick = () => { gameDialog.close(); openPvpDialog('create'); };
  if (el('pvpRulesBtn')) el('pvpRulesBtn').onclick = () => openPvpDialog();
  if (el('pvpTabCreate')) el('pvpTabCreate').onclick = () => setPvpLobbyTab('create');
  if (el('pvpTabJoin')) el('pvpTabJoin').onclick = () => setPvpLobbyTab('join');
  if (el('pvpTabLocal')) el('pvpTabLocal').onclick = () => setPvpLobbyTab('local');

  if (el('pvpSideW')) el('pvpSideW').onclick = () => { lobbyHostSide = 'w'; syncLobbyButtons(); };
  if (el('pvpSideB')) el('pvpSideB').onclick = () => { lobbyHostSide = 'b'; syncLobbyButtons(); };
  if (el('pvpSideRand')) el('pvpSideRand').onclick = () => { lobbyHostSide = 'rand'; syncLobbyButtons(); };
  if (el('pvpUndoConsent')) el('pvpUndoConsent').onclick = () => { lobbyRules.undo = 'consent'; syncLobbyButtons(); };
  if (el('pvpUndoNone')) el('pvpUndoNone').onclick = () => { lobbyRules.undo = 'none'; syncLobbyButtons(); };
  if (el('pvpAssistSelect')) el('pvpAssistSelect').onchange = () => { lobbyRules.assist = el('pvpAssistSelect').value; };
  if (el('pvpStartPosSelect')) el('pvpStartPosSelect').onchange = syncLobbyButtons;
  if (el('pvpLocalStartPosSelect')) el('pvpLocalStartPosSelect').onchange = syncLobbyButtons;

  if (el('pvpCreateBtn')) el('pvpCreateBtn').onclick = () => startOnlineHost();
  if (el('pvpJoinBtn')) el('pvpJoinBtn').onclick = () => startOnlineGuest(el('pvpJoinInput').value);
  if (el('pvpStartLocalBtn')) el('pvpStartLocalBtn').onclick = () => startLocalMatch(el('pvpLocalOrientInit').value);

  const copyRoomInvite = (statusElId, anchorEl) => {
    const inviteUrl = buildRoomInviteUrl(pvpRoomCode);
    copyText(inviteUrl, el(statusElId), T().pvpInviteCopied.replace('{code}', pvpRoomCode), anchorEl);
  };
  if (el('pvpCopyInviteBtn')) el('pvpCopyInviteBtn').onclick = () => copyRoomInvite('pvpLobbyStatus', el('pvpCopyInviteBtn'));
  if (el('pvpActiveCopyBtn')) el('pvpActiveCopyBtn').onclick = () => copyRoomInvite('pvpActiveStatus', el('pvpActiveCopyBtn'));
  if (el('pvpActiveNotationBtn')) {
    el('pvpActiveNotationBtn').onclick = () => {
      if (pvpDialog && pvpDialog.open) pvpDialog.close();
      openNotationDialog('notation');
    };
  }

  if (el('localOrientSelect')) {
    el('localOrientSelect').onchange = () => {
      if (localFlipTimer) { clearTimeout(localFlipTimer); localFlipTimer = null; }
      localOrient = el('localOrientSelect').value;
      localFlipped = localOrient === 'flip' ? (state.turn === 'b') : false;
      renderBoard();
    };
  }
  if (el('pvpProposeRulesBtn')) {
    el('pvpProposeRulesBtn').onclick = () => {
      if (pvpSpectator || !pvpConnected || !pvpSession) return;
      const proposed = PVP.normalizeRules({
        undo: el('pvpMidUndo').value,
        assist: el('pvpMidAssist').value
      });
      sendPvpRequest('rules', { rules: proposed });
      el('pvpActiveStatus').textContent = T().pvpProposeSent;
      showToast(T().pvpProposeSent, el('pvpProposeRulesBtn'));
    };
  }

  const sendDrawOffer = () => {
    if (pvpSpectator || !pvpConnected || !pvpSession) return;
    sendPvpRequest('draw');
    el('pvpDrawResignBar').hidden = true;
    if (pvpDialog && pvpDialog.open) pvpDialog.close();
    statusText.textContent = T().pvpProposeSent;
    showToast(T().pvpProposeSent);
  };
  const sendResign = () => {
    if (pvpSpectator || !pvpConnected || !pvpSession) return;
    pvpSession.send({ type: 'resign', side: playerSide });
    pvpOutcome = { reason: 'resign', winner: E.opposite(playerSide) };
    evalEnabled = false;
    evalArrows = [];
    el('pvpDrawResignBar').hidden = true;
    if (pvpDialog && pvpDialog.open) pvpDialog.close();
    broadcastSpectatorSync();
    updateStatusAndButtons();
    renderBoard();
  };
  if (el('pvpBarDrawBtn')) el('pvpBarDrawBtn').onclick = sendDrawOffer;
  if (el('pvpActiveDrawBtn')) el('pvpActiveDrawBtn').onclick = sendDrawOffer;
  let resignConfirmTimer = null;
  let resignArmed = false;
  const confirmAndResign = btn => {
    if (pvpSpectator || !pvpConnected || !pvpSession) return;
    if (!resignArmed) {
      resignArmed = true;
      showToast(T().pvpResignConfirm, btn);
      if (resignConfirmTimer) clearTimeout(resignConfirmTimer);
      resignConfirmTimer = setTimeout(() => { resignArmed = false; resignConfirmTimer = null; }, 3000);
      return;
    }
    if (resignConfirmTimer) { clearTimeout(resignConfirmTimer); resignConfirmTimer = null; }
    resignArmed = false;
    sendResign();
  };
  if (el('pvpBarResignBtn')) el('pvpBarResignBtn').onclick = () => confirmAndResign(el('pvpBarResignBtn'));
  if (el('pvpActiveResignBtn')) el('pvpActiveResignBtn').onclick = () => confirmAndResign(el('pvpActiveResignBtn'));
  if (el('pvpBarCancelBtn')) el('pvpBarCancelBtn').onclick = () => { el('pvpDrawResignBar').hidden = true; };
  if (el('pvpActiveRematchBtn')) {
    el('pvpActiveRematchBtn').onclick = () => {
      if (pvpSpectator || !pvpConnected || !pvpSession) return;
      sendPvpRequest('rematch');
      el('pvpActiveStatus').textContent = T().pvpProposeSent;
      showToast(T().pvpProposeSent, el('pvpActiveRematchBtn'));
    };
  }
  if (el('pvpLeaveBtn')) el('pvpLeaveBtn').onclick = leavePvpToAi;

  if (el('pvpAcceptBtn')) {
    el('pvpAcceptBtn').onclick = () => {
      const req = pvpIncomingReq;
      clearConsentBanner();
      if (!req || !pvpSession) return;
      if (req.type === 'undo') {
        pvpSession.send({ type: 'res_undo', ok: true, targetPly: req.targetPly, reqId: req.reqId });
        abortAllSearch();
        cursor = Math.max(0, Math.min(moves.length, req.targetPly));
        moves = moves.slice(0, cursor);
        selectedSq = -1;
        evalArrows = [];
        pvpOutcome = null;
        rebuildPosition();
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else if (req.type === 'swap') {
        pvpSession.send({ type: 'res_swap', ok: true, reqId: req.reqId });
        playerSide = E.opposite(playerSide);
        selectedSq = -1;
        evalArrows = [];
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else if (req.type === 'rules') {
        pvpSession.send({ type: 'res_rules', ok: true, rules: req.rules, reqId: req.reqId });
        pvpRules = PVP.normalizeRules(req.rules);
        if (!PVP.canUseAssist(pvpRules, playerSide)) { evalEnabled = false; evalArrows = []; }
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else if (req.type === 'draw') {
        pvpSession.send({ type: 'res_draw', ok: true, reqId: req.reqId });
        pvpOutcome = { reason: 'draw', winner: null };
        evalEnabled = false;
        evalArrows = [];
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      } else if (req.type === 'rematch') {
        pvpSession.send({ type: 'res_rematch', ok: true, reqId: req.reqId });
        playerSide = E.opposite(playerSide);
        pvpOutcome = null;
        pvpOppAssistActive = false;
        moves = [];
        cursor = 0;
        selectedSq = -1;
        evalArrows = [];
        rebuildPosition();
        broadcastSpectatorSync();
        updateStatusAndButtons();
        renderBoard();
      }
    };
  }
  if (el('pvpDeclineBtn')) {
    el('pvpDeclineBtn').onclick = () => {
      const req = pvpIncomingReq;
      clearConsentBanner();
      if (!req || !pvpSession) return;
      pvpSession.send({ type: 'res_' + req.type, ok: false, reqId: req.reqId });
    };
  }

  for (const sw of document.querySelectorAll('.bg-swatch')) {
    sw.onclick = () => {
      const k = sw.dataset.bgTheme;
      if (k && Object.hasOwn(BG_PRESETS, k)) {
        prefs.bgTheme = k;
        savePrefs();
        applyBgTheme(prefs.bgTheme, prefs.bgCustom);
      }
    };
  }
  if (el('bgColorPicker')) {
    el('bgColorPicker').oninput = () => {
      const v = el('bgColorPicker').value;
      if (/^#[0-9a-f]{6}$/i.test(v)) {
        prefs.bgTheme = 'custom';
        prefs.bgCustom = v;
        savePrefs();
        applyBgTheme('custom', v);
      }
    };
  }
  if (el('reviewMistakesBtn')) el('reviewMistakesBtn').onclick = runPostgameReview;
  if (el('reviewCloseBtn')) {
    el('reviewCloseBtn').onclick = () => {
      if (el('reviewResults')) el('reviewResults').hidden = true;
      el('reviewCloseBtn').hidden = true;
    };
  }
  window.addEventListener('resize', syncEvalBar);

  // --- Boot ---
  applyBgTheme(prefs.bgTheme, prefs.bgCustom);
  loadState();
  rebuildPosition();
  translate();
  checkHashLaunch();
  if (mode === 'play' && pvpMode === 'ai' && !gameStatus.over && state.turn !== playerSide) maybeRunAi();
})();
