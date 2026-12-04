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

test('impor membersihkan item: box di luar 1–5 atau berisi HTML tidak lolos', () => {
  S.importJSON(JSON.stringify({ v: 1, items: {
    'kana:あ': { box: '"><img src=x onerror=alert(1)>', due: 'x', right: -3, wrong: 'a' },
    'kana:い': { box: 9, due: 5, right: 2, wrong: 1 },
    'kana:う': { box: 0, due: 0 },
    'kana:え': 'bukan objek',
  } }));
  assert.equal(S.box('kana:あ'), 1);
  assert.equal(S.box('kana:い'), 5);
  assert.equal(S.box('kana:う'), 1);
  assert.equal(S.get('kana:え'), undefined);
  for (const k of ['kana:あ', 'kana:い', 'kana:う']) {
    const it = S.get(k);
    assert.ok(Number.isFinite(it.due), k + ' due harus angka');
    assert.ok(Number.isInteger(it.right) && it.right >= 0 && Number.isInteger(it.wrong) && it.wrong >= 0);
  }
});

test('item dengan box tidak valid tetap bisa dijawab tanpa jadwal NaN', () => {
  S.importJSON(JSON.stringify({ v: 1, items: { 'kana:お': { box: 7, due: 0 } } }));
  S.record('kana:お', true);
  assert.ok(Number.isFinite(S.get('kana:お').due));
});

test('items berupa array ditolak sebagai format salah', () => {
  assert.throws(() => S.importJSON(JSON.stringify({ v: 1, items: [] })));
});
