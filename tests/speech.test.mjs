// Teks yang diucapkan untuk setiap jenis item (fungsi murni App.speechText).
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.App = {};
await import('../www/js/speech.js');
const { speechText } = globalThis.App;

test('kana diucapkan sebagai hurufnya sendiri', () => {
  assert.equal(speechText({ char: 'あ', romaji: 'a', script: 'hiragana' }), 'あ');
  assert.equal(speechText({ char: 'キャ', romaji: 'kya', script: 'katakana' }), 'キャ');
});

test('kosakata diucapkan dari cara bacanya (hiragana), bukan tulisan kanjinya', () => {
  assert.equal(speechText({ word: '営業', reading: 'えいぎょう', meaning_en: 'business' }), 'えいぎょう');
});

test('kanji diucapkan dari daftar cara bacanya, tanpa titik/tanda hubung okurigana', () => {
  const k = { char: '営', on: ['えい'], kun: ['いとな.む', 'いとな.み'], meaning_en: ['Occupation'] };
  assert.equal(speechText(k), 'えい、いとなむ、いとなみ');
});

test('kanji: bacaan ganda dibuang dan maksimal 4 bacaan', () => {
  const k = { char: '一', on: ['いち', 'いつ'], kun: ['ひと-', 'ひと.つ', 'ひと-'], meaning_en: ['One'] };
  assert.equal(speechText(k), 'いち、いつ、ひと、ひとつ');
  const many = { char: 'x', on: ['あ', 'い', 'う'], kun: ['え', 'お', 'か'], meaning_en: [] };
  assert.equal(speechText(many).split('、').length, 4);
});

test('kanji tanpa bacaan jatuh ke hurufnya', () => {
  assert.equal(speechText({ char: '々', on: [], kun: [], meaning_en: [] }), '々');
});
