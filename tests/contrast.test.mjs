// Teks tombol harus terbaca: kontras WCAG ≥ 4.5 di mode terang dan gelap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../www/css/style.css', import.meta.url), 'utf8');
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? '').matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const light = block(/:root\s*\{([^}]*)\}/);
const dark = { ...light, ...block(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/) };

const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Teks navy di atas permukaan pastel/kuat, dan teks biasa di atas latar & kartu.
const PAIRS = [
  ['navy', 'orange-s'], ['navy', 'yellow-s'], ['navy', 'blue-s'],
  ['navy', 'orange'], ['navy', 'yellow'], ['navy', 'blue'],
  ['ink', 'paper'], ['muted', 'paper'], ['ink', 'card'], ['muted', 'card'],
];
for (const [mode, vars] of [['terang', light], ['gelap', dark]]) {
  for (const [fg, bg] of PAIRS) {
    test(`kontras --${fg} di atas --${bg} (mode ${mode}) ≥ 4.5`, () => {
      assert.ok(vars[fg] && vars[bg], `variabel --${fg}/--${bg} belum ada`);
      assert.ok(ratio(vars[fg], vars[bg]) >= 4.5, `kontras ${ratio(vars[fg], vars[bg]).toFixed(2)}`);
    });
  }
}
