// Buat ikon PNG aplikasi (PWA + Android) tanpa library: kanji 語 dari KanjiVG digambar putih di atas merah.
// Jalankan: node scripts/make-icons.mjs   (jalankan setelah build-data & setelah `npx cap add android`)
import { writeFile, mkdir, readFile, access } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RED = [255, 216, 77], WHITE = [31, 45, 92]; // latar kuning, kanji navy

// ---- path SVG KanjiVG -> titik (mendukung M/m C/c S/s L/l) ----
function pathToPoints(d) {
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const pts = []; let i = 0, cmd = '', x = 0, y = 0, lastC = null;
  const num = () => parseFloat(tok[i++]);
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    for (let t = 1; t <= 24; t++) {
      const s = t / 24, u = 1 - s;
      pts.push([u * u * u * x + 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s * x3,
                u * u * u * y + 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s * y3]);
    }
    lastC = [x2, y2]; x = x3; y = y3;
  };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toLowerCase()) {
      case 'm': x = ox + num(); y = oy + num(); pts.push([x, y]); lastC = null; cmd = rel ? 'l' : 'L'; break;
      case 'l': x = ox + num(); y = oy + num(); pts.push([x, y]); lastC = null; break;
      case 'c': { const a = [ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num()]; cubic(...a); break; }
      case 's': {
        const r1 = lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
        const a = [ox + num(), oy + num(), ox + num(), oy + num()]; cubic(r1[0], r1[1], ...a); break;
      }
      default: i++;
    }
  }
  return pts;
}

function render(size, { bg, glyphScale, round, square }) {
  const px = Buffer.alloc(size * size * 4);
  const set = (x, y, c, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const o = (y * size + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = a;
  };
  const r = square ? 0 : size * (round ? 0.5 : 0.22); // maskable harus penuh persegi
  if (bg) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = Math.max(r - x, 0, x - (size - 1 - r)), dy = Math.max(r - y, 0, y - (size - 1 - r));
    if (dx * dx + dy * dy <= r * r) set(x, y, RED);
  }
  const scale = (size * glyphScale) / 109, off = (size - 109 * scale) / 2;
  const w = 4.2 * scale; // tebal goresan
  for (const d of STROKES) {
    const pts = pathToPoints(d).map(([x, y]) => [off + x * scale, off + y * scale]);
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
      for (let s = 0; s <= steps; s++) {
        const cx = x0 + (x1 - x0) * s / steps, cy = y0 + (y1 - y0) * s / steps;
        for (let yy = Math.floor(cy - w); yy <= cy + w; yy++) for (let xx = Math.floor(cx - w); xx <= cx + w; xx++)
          if ((xx - cx) ** 2 + (yy - cy) ** 2 <= w * w) set(xx, yy, WHITE);
      }
    }
  }
  return png(size, px);
}

function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const svg = await readFile(join(ROOT, 'scripts/.cache/kanjivg/08a9e.svg'), 'utf8').catch(async () => {
  const r = await fetch('https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/08a9e.svg'); return r.text();
});
const STROKES = [...svg.matchAll(/<path[^>]*\bd="([^"]+)"/g)].map((m) => m[1]);

const out = async (p, buf) => { await mkdir(dirname(p), { recursive: true }); await writeFile(p, buf); };
await out(join(ROOT, 'www/icons/icon-192.png'), render(192, { bg: true, glyphScale: 0.78 }));
await out(join(ROOT, 'www/icons/icon-512.png'), render(512, { bg: true, glyphScale: 0.78 }));
await out(join(ROOT, 'www/icons/icon-maskable-512.png'), render(512, { bg: true, glyphScale: 0.6, square: true }));
console.log('Ikon PWA dibuat di www/icons/');

const RES = join(ROOT, 'android/app/src/main/res');
if (await access(RES).then(() => true, () => false)) {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [k, m] of Object.entries(dens)) {
    await out(join(RES, `mipmap-${k}/ic_launcher.png`), render(48 * m, { bg: true, glyphScale: 0.78 }));
    await out(join(RES, `mipmap-${k}/ic_launcher_round.png`), render(48 * m, { bg: true, glyphScale: 0.66, round: true }));
    // adaptive icon: latar merah dari ic_launcher_background.xml, ini lapisan depan transparan
    await out(join(RES, `mipmap-${k}/ic_launcher_foreground.png`), render(108 * m, { bg: false, glyphScale: 0.5 }));
  }
  await writeFile(join(RES, 'values/ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFD84D</color>\n</resources>\n');
  console.log('Ikon Android dibuat di android/app/src/main/res/');
}
