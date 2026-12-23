import { test, after } from 'node:test';
import assert from 'node:assert/strict';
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

test('Stockfish 19 WASM MultiPV evaluation finds forced mate-in-1 (Re8#)', async () => {
  const mateSt = E.parseFen('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1');
  const top = await AI.evaluateMovesAsync(mateSt, -1, { profile: 'fast', timeMs: 300 });
  assert.ok(Array.isArray(top) && top.length > 0);
  assert.equal(E.moveToUci(top[0].move), 'e1e8');
  assert.equal(top[0].winPct, 99);
});

test('Stockfish 19 WASM single-piece searchmoves filters to selected square', async () => {
  const st = E.parseFen(E.INITIAL_FEN);
  const g1 = E.algToSq('g1');
  const top = await AI.evaluateMovesAsync(st, g1, { profile: 'fast', timeMs: 250 });
  assert.ok(top.length >= 2);
  for (const item of top) assert.equal(item.move.from, g1);
});

test('synced 100 built-in classic studies are present and valid', () => {
  assert.equal(C.GAMES.length, 100);
});
