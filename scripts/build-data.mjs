// Unduh & saring data sumber terbuka menjadi file data/*.js untuk aplikasi.
// Jalankan: node scripts/build-data.mjs   (hasil unduhan di-cache di scripts/.cache)
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'scripts', '.cache');
const OUT = join(ROOT, 'www', 'data');

const SRC = {
  kanji: 'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json',
  vocab: (n) => `https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/n${n}.csv`,
  kanjivg: (hex) => `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`,
};
const LEVELS = [5, 4, 3, 2];

// ---------- unduh dengan cache ----------
async function exists(p) { try { await access(p); return true; } catch { return false; } }
async function cached(name, url) {
  const p = join(CACHE, name);
  if (await exists(p)) return readFile(p, 'utf8');
  await mkdir(dirname(p), { recursive: true });
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    if (res.ok) { const t = await res.text(); await writeFile(p, t); return t; }
    if (res.status === 404) return null;
    if (attempt >= 4) throw new Error(`${res.status} ${url}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}
async function pool(items, size, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

// ---------- kana ----------
const GOJUON = [
  ['あ','a'],['い','i'],['う','u'],['え','e'],['お','o'],
  ['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko'],
  ['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so'],
  ['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to'],
  ['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no'],
  ['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho'],
  ['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo'],
  ['や','ya'],['ゆ','yu'],['よ','yo'],
  ['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro'],
  ['わ','wa'],['を','wo'],['ん','n'],
];
const DAKUTEN = [
  ['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go'],
  ['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo'],
  ['だ','da'],['ぢ','ji'],['づ','zu'],['で','de'],['ど','do'],
  ['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo'],
  ['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po'],
];
const YOON_BASE = [['き','k'],['し','sh'],['ち','ch'],['に','n'],['ひ','h'],['み','m'],['り','r'],['ぎ','g'],['じ','j'],['び','b'],['ぴ','p']];
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

function buildKana() {
  const list = [];
  for (const [script, conv] of [['hiragana', (s) => s], ['katakana', toKata]]) {
    for (const [k, r] of GOJUON) list.push({ char: conv(k), romaji: r, script, group: 'dasar', write: true });
    for (const [k, r] of DAKUTEN) list.push({ char: conv(k), romaji: r, script, group: 'dakuten', write: true });
    for (const [b, r] of YOON_BASE) {
      const sh = r === 'sh' || r === 'ch' || r === 'j';
      for (const [small, v] of [['ゃ','a'],['ゅ','u'],['ょ','o']]) {
        list.push({ char: conv(b + small), romaji: r + (sh ? '' : 'y') + v, script, group: 'yoon', write: false });
      }
    }
  }
  return list;
}

// ---------- CSV ----------
function parseCSV(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = ''; if (row.some((f) => f !== '')) rows.push(row); row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// ---------- KanjiVG ----------
const hex = (ch) => ch.codePointAt(0).toString(16).padStart(5, '0');
function parseKanjiVG(svg) {
  const paths = [];
  const re = /<path[^>]*\bid="kvg:[0-9a-f]+-s(\d+)"[^>]*\bd="([^"]+)"/g;
  let m;
  while ((m = re.exec(svg))) paths.push([Number(m[1]), m[2]]);
  // atribut d bisa muncul sebelum id
  const re2 = /<path[^>]*\bd="([^"]+)"[^>]*\bid="kvg:[0-9a-f]+-s(\d+)"/g;
  while ((m = re2.exec(svg))) if (!paths.some((p) => p[0] === Number(m[2]))) paths.push([Number(m[2]), m[1]]);
  return paths.sort((a, b) => a[0] - b[0]).map((p) => p[1]);
}

// ---------- main ----------
const write = (name, key, data) =>
  writeFile(join(OUT, name), `// Dibuat otomatis oleh scripts/build-data.mjs. Jangan diedit manual.\n// Lisensi: lihat halaman "Tentang" di aplikasi.\nwindow.NIHONGO_DATA=window.NIHONGO_DATA||{};NIHONGO_DATA.${key}=${JSON.stringify(data)};\n`);

await mkdir(OUT, { recursive: true });
console.log('Mengunduh data kanji...');
const kanjiRaw = JSON.parse(await cached('kanji.json', SRC.kanji));
const kanji = Object.entries(kanjiRaw)
  .filter(([, v]) => LEVELS.includes(v.jlpt_new))
  .map(([char, v]) => ({
    char, level: v.jlpt_new, strokes: v.strokes, freq: v.freq ?? 9999,
    meaning_en: v.meanings.filter((m) => !/radical/i.test(m)).slice(0, 4),
    meaning_id: [],
    on: v.readings_on, kun: v.readings_kun,
  }))
  .sort((a, b) => b.level - a.level || a.freq - b.freq);
const kanjiSet = new Set(kanji.map((k) => k.char));

console.log('Mengunduh kosakata...');
const vocab = []; const seen = new Set();
for (const n of LEVELS) { // N5 dulu: kata ganda masuk ke level termudah
  const rows = parseCSV(await cached(`vocab-n${n}.csv`, SRC.vocab(n)));
  const [head, ...body] = rows;
  const ix = (h) => head.indexOf(h);
  for (const r of body) {
    const word = r[ix('expression')]?.trim(), reading = r[ix('reading')]?.trim(), meaning = r[ix('meaning')]?.trim();
    if (!word || !reading || !meaning) continue;
    const key = word + '|' + reading;
    if (seen.has(key)) continue; seen.add(key);
    vocab.push({ word, reading, level: n, meaning_en: meaning, meaning_id: '', kanji: [...word].filter((c) => kanjiSet.has(c)) });
  }
}

const kana = buildKana();
const strokeChars = [...kana.filter((k) => k.write).map((k) => k.char), ...kanji.map((k) => k.char)];
console.log(`Mengunduh goresan KanjiVG untuk ${strokeChars.length} karakter...`);
let done = 0; const missing = [];
const strokes = {};
await pool(strokeChars, 16, async (ch) => {
  const svg = await cached(`kanjivg/${hex(ch)}.svg`, SRC.kanjivg(hex(ch)));
  if (++done % 200 === 0) console.log(`  ${done}/${strokeChars.length}`);
  if (!svg) { missing.push(ch); return; }
  const p = parseKanjiVG(svg);
  if (p.length) strokes[ch] = p; else missing.push(ch);
});

await write('kana.js', 'kana', kana);
await write('kanji.js', 'kanji', kanji);
await write('vocab.js', 'vocab', vocab);
await write('strokes.js', 'strokes', strokes);

const per = (arr) => LEVELS.map((n) => `N${n}:${arr.filter((x) => x.level === n).length}`).join(' ');
console.log(`Selesai. kana:${kana.length} | kanji ${per(kanji)} | kosakata ${per(vocab)} | goresan:${Object.keys(strokes).length}`);
if (missing.length) console.log('Tanpa data goresan:', missing.join(''));
