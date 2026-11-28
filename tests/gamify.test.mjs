// Uji logika gamifikasi (fungsi murni). Jalankan: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.App = {};
await import('../www/js/gamify.js');
const G = globalThis.App.gamify;

const d = (y, m, day, h = 12, min = 0) => new Date(y, m - 1, day, h, min);
const fresh = () => G.ensureStats({ items: {} }).stats;

test('dayKey memakai tanggal lokal, bukan UTC', () => {
  assert.equal(G.dayKey(d(2026, 11, 29, 23, 59)), '2026-11-29');
  assert.equal(G.dayKey(d(2026, 1, 5, 0, 1)), '2026-01-05');
});

test('ensureStats menambah stats bawaan pada progres lama', () => {
  assert.deepEqual(G.ensureStats({ items: {} }).stats, { days: {}, best: 0, goal: 50, sound: true });
});

test('ensureStats mengganti stats yang rusak', () => {
  assert.deepEqual(G.ensureStats({ items: {}, stats: 'rusak' }).stats, { days: {}, best: 0, goal: 50, sound: true });
});

test('ensureStats mempertahankan stats yang valid', () => {
  const st = { items: {}, stats: { days: { '2026-11-28': { xp: 30, lessons: 1 } }, best: 4, goal: 20, sound: false } };
  assert.deepEqual(G.ensureStats(st).stats, { days: { '2026-11-28': { xp: 30, lessons: 1 } }, best: 4, goal: 20, sound: false });
});

test('ensureStats membersihkan stats impor yang berbahaya atau rusak', () => {
  const st = { items: {}, stats: {
    goal: '<img src=x onerror=alert(1)>', best: 'abc', sound: 'ya',
    days: { '2026-11-01': { xp: '15', lessons: 2 }, '2026-11-02': null, '2026-11-03': { xp: 'x', lessons: -1 }, 'bukan-tanggal': { xp: 5, lessons: 1 } },
  } };
  assert.deepEqual(G.ensureStats(st).stats, {
    goal: 50, best: 0, sound: true,
    days: { '2026-11-01': { xp: 15, lessons: 2 }, '2026-11-03': { xp: 0, lessons: 0 } },
  });
});

test('ensureStats hanya menerima target 20/50/100', () => {
  assert.equal(G.ensureStats({ items: {}, stats: { days: {}, goal: 100 } }).stats.goal, 100);
  assert.equal(G.ensureStats({ items: {}, stats: { days: {}, goal: 37 } }).stats.goal, 50);
});

test('pelajaran 23:59 lalu 00:01 keesokan hari = streak 2', () => {
  const s = fresh();
  G.completeLesson(s, d(2026, 11, 28, 23, 59));
  G.completeLesson(s, d(2026, 11, 29, 0, 1));
  assert.equal(G.streak(s, d(2026, 11, 29, 9)), 2);
});

test('hari ini belum belajar tapi kemarin ada: streak belum putus', () => {
  const s = fresh();
  G.completeLesson(s, d(2026, 11, 27));
  G.completeLesson(s, d(2026, 11, 28));
  assert.equal(G.streak(s, d(2026, 11, 29)), 2);
});

test('satu hari terlewat: streak 0', () => {
  const s = fresh();
  G.completeLesson(s, d(2026, 11, 26));
  assert.equal(G.streak(s, d(2026, 11, 29)), 0);
});

test('XP tanpa pelajaran selesai tidak menambah streak', () => {
  const s = fresh();
  G.addXp(s, 10, d(2026, 11, 29));
  assert.equal(G.streak(s, d(2026, 11, 29)), 0);
});

test('addXp menjumlah XP per hari dan todayXp membacanya', () => {
  const s = fresh();
  assert.equal(G.addXp(s, 10, d(2026, 11, 29, 8)), 10);
  assert.equal(G.addXp(s, 15, d(2026, 11, 29, 20)), 25);
  assert.equal(G.todayXp(s, d(2026, 11, 29)), 25);
  assert.equal(G.todayXp(s, d(2026, 11, 30)), 0);
});

test('best tetap streak terpanjang setelah streak putus', () => {
  const s = fresh();
  [1, 2, 3].forEach((day) => G.completeLesson(s, d(2026, 11, day)));
  G.completeLesson(s, d(2026, 11, 10));
  assert.equal(G.streak(s, d(2026, 11, 10)), 1);
  assert.equal(s.best, 3);
});

test('goalCrossed hanya true saat target baru terlewati', () => {
  assert.equal(G.goalCrossed(40, 50, 50), true);
  assert.equal(G.goalCrossed(50, 60, 50), false);
  assert.equal(G.goalCrossed(30, 40, 50), false);
});

test('goalHitSince: pelajaran yang melewati tengah malam dibandingkan dengan 0 XP hari baru', () => {
  const s = fresh();
  G.addXp(s, 45, d(2026, 11, 28, 23, 58));
  const start = { key: G.dayKey(d(2026, 11, 28, 23, 58)), xp: 45 };
  G.addXp(s, 60, d(2026, 11, 29, 0, 3));
  assert.equal(G.goalHitSince(s, start, d(2026, 11, 29, 0, 3)), true);
});

test('goalHitSince: di hari yang sama hanya true saat target terlewati', () => {
  const s = fresh();
  G.addXp(s, 55, d(2026, 11, 29, 9));
  assert.equal(G.goalHitSince(s, { key: '2026-11-29', xp: 55 }, d(2026, 11, 29, 10)), false);
  G.addXp(s, 0, d(2026, 11, 29, 10));
  const s2 = fresh();
  G.addXp(s2, 45, d(2026, 11, 29, 9));
  const start = { key: '2026-11-29', xp: 45 };
  G.addXp(s2, 10, d(2026, 11, 29, 9, 5));
  assert.equal(G.goalHitSince(s2, start, d(2026, 11, 29, 9, 5)), true);
});

test('last7 berisi 7 hari dan diakhiri hari ini', () => {
  const s = fresh();
  G.completeLesson(s, d(2026, 11, 27));
  const w = G.last7(s, d(2026, 11, 29));
  assert.equal(w.length, 7);
  assert.equal(w[6].key, '2026-11-29');
  assert.equal(w[4].key, '2026-11-27');
  assert.equal(w[4].active, true);
  assert.equal(w[6].active, false);
});

test('konstanta XP dan pilihan target sesuai spesifikasi', () => {
  assert.deepEqual(G.XP, { correct: 10, write: 15, perfect: 20 });
  assert.deepEqual(G.GOALS, [20, 50, 100]);
});
