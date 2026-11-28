// Uji store: progres lama tanpa `stats` tetap termuat, dan ekspor/impor membawa `stats`.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = {};
globalThis.window = globalThis;
globalThis.App = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
// progres versi lama (sebelum ada XP/streak)
mem['nihongo.progress.v1'] = JSON.stringify({ v: 1, items: { 'kanji:日': { box: 3, due: 0, right: 2, wrong: 0 } } });

await import('../www/js/gamify.js');
await import('../www/js/store.js');
const S = globalThis.App.store;

test('progres lama termuat dengan stats bawaan dan item tetap ada', () => {
  assert.deepEqual(S.stats(), { days: {}, best: 0, goal: 50, sound: true });
  assert.equal(S.box('kanji:日'), 3);
});

test('saveStats menyimpan perubahan stats ke localStorage', () => {
  S.stats().goal = 20;
  S.saveStats();
  assert.equal(JSON.parse(mem['nihongo.progress.v1']).stats.goal, 20);
});

test('ekspor membawa stats', () => {
  assert.equal(JSON.parse(S.exportJSON()).stats.goal, 20);
});

test('impor file lama tanpa stats tidak error dan memberi stats bawaan', () => {
  S.importJSON(JSON.stringify({ v: 1, items: { 'kana:あ': { box: 2, due: 0, right: 1, wrong: 0 } } }));
  assert.deepEqual(S.stats(), { days: {}, best: 0, goal: 50, sound: true });
  assert.equal(S.box('kana:あ'), 2);
});

test('reset mengosongkan item dan stats', () => {
  S.stats().best = 9; S.saveStats();
  S.reset();
  assert.equal(S.box('kana:あ'), 0);
  assert.equal(S.stats().best, 0);
});
