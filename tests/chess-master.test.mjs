import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const E = req('../engine.js');
const AI = req('../ai.js');
const C = req('../classics.js');

after(async () => {
  await AI.shutdown();
});

test('Stockfish 19 WASM plays legal moves across levels 1-6', async () => {
  const st = E.parseFen(E.INITIAL_FEN);
  for (const lv of [1, 3, 6]) {
    const res = await AI.chooseMoveAsync(st, lv, { timeMs: 180 });
    assert.ok(res && res.move, 'Expected legal move for level ' + lv);
    assert.ok(res.depth >= 1);
  }
});

test('Stockfish 19 WASM MultiPV evaluation finds forced mate-in-1 (Re8#) with mate score', async () => {
  const mateSt = E.parseFen('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1');
  const top = await AI.evaluateMovesAsync(mateSt, -1, { profile: 'fast', timeMs: 300 });
  assert.ok(Array.isArray(top) && top.length > 0);
  assert.equal(E.moveToUci(top[0].move), 'e1e8');
  assert.equal(top[0].winPct, 99);
  assert.equal(top[0].mate, 1);
});

test('Stockfish 19 WASM single-piece searchmoves filters to selected square', async () => {
  const st = E.parseFen(E.INITIAL_FEN);
  const g1 = E.algToSq('g1');
  const top = await AI.evaluateMovesAsync(st, g1, { profile: 'fast', timeMs: 250 });
  assert.ok(top.length >= 2);
  for (const item of top) assert.equal(item.move.from, g1);
});

test('synced 100 built-in classic studies are present and 100% engine-valid', () => {
  assert.equal(C.GAMES.length, 100);
  for (const g of C.GAMES) {
    const st = E.parseFen(g.fen || E.INITIAL_FEN);
    for (const uci of g.moves) {
      const m = E.uciToMove(st, uci);
      assert.ok(m, `Illegal move ${uci} in ${g.id}`);
      E.applyMoveInPlace(st, m);
    }
    if (g.mate) {
      const status = E.getGameStatus(st);
      assert.equal(status.over, true, `Expected mate ending for ${g.id}`);
      assert.equal(status.reason, 'checkmate', `Expected checkmate reason for ${g.id}`);
    }
  }
  const fischer = C.GAMES.find(g => g.id === 'cls-game-of-century');
  assert.equal(fischer.moves.length, 82);
  assert.equal(fischer.mate, true);
  const kasparov = C.GAMES.find(g => g.id === 'cls-kasparov-topalov');
  assert.equal(kasparov.moves.length, 87);
  const carlsen = C.GAMES.find(g => g.id === 'cls-carlsen-anand');
  assert.equal(carlsen.moves.length, 115);
});

test('v006 fixes: guess anti-leak+hint, paired move log, honest SF19 wording, default Lv.2', () => {
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const cfg = readFileSync(new URL('../config.js', import.meta.url), 'utf8');
  const loc = readFileSync(new URL('../locales.js', import.meta.url), 'utf8');

  assert.match(cfg, /defaultLevel:\s*2\b/);
  assert.doesNotMatch(loc, /3400\+\s*ELO/i);
  assert.match(loc, /"studyHint":/);
  assert.match(loc, /"studyGuessHintsUsed":/);
  assert.match(html, /id="studyHintBtn"/);
  assert.match(appJs, /studyEvalPausedByGuess/);
  assert.match(appJs, /hideEvalForGuess/);
  assert.match(appJs, /function appendPairedMoves/);
  assert.match(css, /\.move-pair\s*\{/);
  assert.match(css, /\.move-num\s*\{/);
});

test('study moves renderer reads san/cap fields and UI fixes stay wired', () => {
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

  assert.match(appJs, /info\.san/);
  assert.match(appJs, /info\.cap/);
  assert.doesNotMatch(appJs, /info\.label|info\.captured|studyMoveLabels\[studyCursor\]\?\.label/);
  assert.match(appJs, /' is-future'/);
  assert.match(appJs, /window\.chessCanApplyUpdate\s*=/);
  assert.match(appJs, /SF19 d\$\{evalDepth\}/);

  assert.match(html, /id="pvpActiveRulesBox"/);
  assert.match(html, /id="pvpActiveActionRow"/);
  assert.match(html, /<dialog id="helpDialog"[\s\S]*?id="language"[\s\S]*?<\/dialog>/);
  assert.match(css, /\.piece-tray\s*\{[\s\S]*?repeat\(6,\s*1fr\)/);
});
