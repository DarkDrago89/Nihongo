// Sesi Ulangi & badge jatuh tempo: hanya menghitung item yang benar-benar bisa dijadikan soal.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = {};
globalThis.window = globalThis;
globalThis.App = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
const kana = ['あ', 'い', 'う', 'え', 'お'].map((c, i) => ({ char: c, romaji: 'aiueo'[i], script: 'hiragana', group: 'dasar', write: true }));
globalThis.NIHONGO_DATA = { kana, kanji: [], vocab: [], strokes: {} };

await import('../www/js/i18n.js');
await import('../www/js/gamify.js');
await import('../www/js/store.js');
await import('../www/js/quiz.js');
const A = globalThis.App;

test('huruf yang gagal ditulis tidak ikut dihitung sebagai item Ulangi', () => {
  A.store.record('write:あ', false);   // gagal menulis → jatuh tempo, tapi bukan soal kuis
  A.store.record('kana:い', false);    // salah kuis → harus diulang
  assert.equal(A.reviewDueCount(), 1);
  assert.equal(A.buildReview().length, 1);
});

test('item lama yang sudah tidak ada di data tidak ikut dihitung', () => {
  A.store.record('kanji:廃', false);
  assert.equal(A.reviewDueCount(), 1);
});
