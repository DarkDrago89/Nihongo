// Aturan pelajaran menulis: kapan lulus, dan huruf mana yang muncul di pelajaran berikutnya.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.App = {};
await import('../www/js/gamify.js');
const G = globalThis.App.gamify;

test('huruf pendek (2-3 goresan) tetap lulus dengan 1 kesalahan', () => {
  assert.equal(G.writePassed(1, 3), true);  // あ
  assert.equal(G.writePassed(1, 2), true);  // い
  assert.equal(G.writePassed(2, 3), false);
  assert.equal(G.writePassed(0, 1), true);
});

test('huruf panjang tetap memakai batas 1 per 4 goresan', () => {
  assert.equal(G.writePassed(3, 12), true);
  assert.equal(G.writePassed(4, 12), false);
});

test('pelajaran berikutnya lanjut ke huruf baru, maksimal 2 huruf ulangan', () => {
  const due = ['あ', 'い', 'う', 'え', 'お'];
  const fresh = ['か', 'き', 'く', 'け', 'こ', 'さ'];
  const order = G.writeOrder(due, fresh, [], 5);
  assert.deepEqual(order, ['あ', 'い', 'か', 'き', 'く']);
});

test('bila huruf baru habis, sisa slot diisi ulangan lalu huruf lain', () => {
  assert.deepEqual(G.writeOrder(['あ', 'い', 'う'], ['か'], ['さ', 'し'], 5), ['あ', 'い', 'か', 'う', 'さ']);
  assert.deepEqual(G.writeOrder([], [], ['さ'], 5), ['さ']);
});
