// Service worker: simpan semua file aplikasi agar bisa dipakai offline setelah kunjungan pertama.
// Naikkan VERSION setiap kali file aplikasi/data berubah supaya cache diperbarui.
const VERSION = 'nihongo-v8';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/i18n.js', 'js/icons.js', 'js/gamify.js', 'js/store.js', 'js/fx.js', 'js/speech.js', 'js/strokes.js', 'js/writing.js', 'js/quiz.js', 'js/views.js', 'js/app.js',
  'data/kana.js', 'data/kanji.js', 'data/vocab.js', 'data/strokes.js', 'data/meaning-id.js', 'fonts/nunito-latin.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Ambil dari jaringan dulu (agar selalu terbaru), pakai cache bila offline.
// cache:'no-cache' = selalu tanya server (304 bila tidak berubah), supaya cache HTTP browser
// tidak menyajikan file lama setelah aplikasi diperbarui.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        // Hanya simpan respons sukses: halaman error 404/500 jangan sampai jadi versi "offline".
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
