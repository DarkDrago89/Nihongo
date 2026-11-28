// Pemeriksaan browser untuk temuan Minor dari peninjau. Tempel/jalankan di konsol halaman aplikasi.
// Mengembalikan objek { namaCek: true/false }; semua harus true.
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errors = [];
  const onErr = (e) => errors.push(e.message || String(e.reason));
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onErr);
  const out = {};

  // 1) Tombol "4" pada soal dengan 2 pilihan tidak boleh tercatat sebagai jawaban.
  const orig = App.buildQuiz;
  App.buildQuiz = () => [{ typeId: 'kanji-meaning', item: NIHONGO_DATA.kanji[0], key: 'kanji:__test', big: '日', sub: '', choices: ['a', 'b'], answer: 'a', jpChoices: false }];
  location.hash = '#/quiz/5/kanji-meaning'; await sleep(120);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
  await sleep(30);
  out.key4IgnoredWhenOnly2Choices = !document.querySelector('.sheet') && App.store.isNew('kanji:__test');
  App.buildQuiz = orig;

  // 2) Mengetik di Cari lalu langsung pindah layar tidak boleh menimbulkan error.
  errors.length = 0;
  location.hash = '#/search'; await sleep(80);
  const q = document.getElementById('q'); q.value = '日'; q.dispatchEvent(new Event('input'));
  location.hash = '#/'; await sleep(300);
  out.searchDebounceNoError = errors.length === 0;

  // 3) ctx.resume() yang ditolak: dicek terpisah di halaman yang baru dimuat ulang (fx.js menyimpan
  //    AudioContext pertama, jadi tiruan hanya terpakai sebelum ada suara yang diputar).

  // 4) Bar atas punya warna latar cadangan sebelum color-mix().
  const css = await fetch('css/style.css', { cache: 'no-store' }).then((r) => r.text());
  const topbar = css.match(/\.topbar\s*\{[^}]*\}/)[0];
  out.topbarHasFallback = /background:\s*var\(--paper\);[^}]*color-mix/.test(topbar);

  // 5) Alamat kuis dengan kunci warisan (constructor) tidak boleh crash.
  errors.length = 0;
  location.hash = '#/quiz/5/constructor'; await sleep(150);
  out.inheritedKeyNoCrash = errors.length === 0 && !!document.querySelector('#app').innerText.trim();
  location.hash = '#/';

  window.removeEventListener('error', onErr);
  window.removeEventListener('unhandledrejection', onErr);
  return out;
})();
