# Zen Redesign + Gamifikasi: Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti tampilan aplikasi Nihongo ke gaya "Zen Jepang" dan menambah XP, streak, target harian, suara, dan layar selesai pelajaran.

**Architecture:** Aplikasi vanilla JS yang sudah ada (`www/`, namespace global `App`, script klasik tanpa build) diperbarui di tempat:
- Logika gamifikasi berupa **fungsi murni** di `www/js/gamify.js`, supaya bisa diuji dengan `node --test`.
- Efek suara dan kelopak ada di `www/js/fx.js`.
- `views.js` dan `style.css` ditulis ulang tampilannya. Logika data dan kuis yang sudah teruji tetap dipakai.

**Tech Stack:** HTML/CSS/JS biasa, WebAudio, SVG, Node 26 `node:test` untuk uji logika, dan Capacitor 8 untuk Android.

**Spec:** `docs/superpowers/specs/2026-11-29-zen-redesign-design.md`

## Global Constraints

- Tanpa build step. Harus tetap jalan dari `file://`: tidak ada ES module dan tidak ada `fetch()` untuk data.
- Palet:
  - kertas `#f7f2ea`
  - nila `#2f3a4f`
  - sakura `#d98ca1` / `#b86f84`
  - matcha `#7fa889` / `#5f8a6a`
  - beni `#c2603f`
  - emas `#a88a2e`
  - garis `#e6dccd`
- Font Latin: Nunito woff2 lokal (OFL) di `www/fonts/`
- XP: benar +10, huruf ditulis lulus +15, bonus pelajaran sempurna +20, salah 0. Tidak ada nyawa.
- Target harian: 20 / 50 / 100, bawaan 50.
- Pelajaran: kuis 10 soal (ulangan: item jatuh tempo, maksimal 20) dan menulis 5 huruf.
- Streak: hari berturut-turut dengan ≥1 pelajaran selesai, memakai tanggal lokal. Hari ini belum ada pelajaran tapi kemarin ada berarti streak belum putus.
- Penyimpanan: `stats: { days: {'YYYY-MM-DD': {xp, lessons}}, best, goal: 50, sound: true }` di `nihongo.progress.v1`. Data lama tanpa `stats` tetap berfungsi.
- Label Jepang: 今日の目標, 正解!, 残念…, よくできました!
- Bar bawah memakai `env(safe-area-inset-bottom)`. `prefers-reduced-motion` mematikan animasi.
- Folder ini **bukan repo git**. Langkah commit dilewati, dan pengguna belum meminta commit.

## Review Focus

1. Progres lama (tanpa `stats`) atau file impor lama harus termuat dengan streak 0 dan tidak error. Uji ada di Task 1.
2. Pergantian hari memakai waktu lokal: pelajaran pukul 23:59 lalu 00:01 keesokannya harus menghasilkan streak 2. Uji ada di Task 1.
3. Satu hari terlewat membuat streak 0. Hari ini kosong tapi kemarin ada berarti streak tetap. Uji ada di Task 1.
4. Pesan "Target harian tercapai" hanya muncul tepat saat target terlewati, tidak di setiap sesi berikutnya. Uji `goalCrossed` ada di Task 1.
5. Browser tanpa atau dengan AudioContext yang diblokir harus tetap diam tanpa exception. Diuji manual lewat console di Task 2.

---

### Task 1: Logika gamifikasi murni + integrasi store

**Files:**
- Create: `www/js/gamify.js`
- Create: `tests/gamify.test.mjs`
- Modify: `www/js/store.js` (tambah `stats`, migrasi, ekspor/impor)
- Modify: `www/index.html` (muat `js/gamify.js` setelah `store.js`)
- Modify: `package.json` (script `"test": "node --test tests/"`)

**Interfaces:**
- Produces (`App.gamify`, semua murni, `stats` dimutasi di tempat):
  - `XP = { correct: 10, write: 15, perfect: 20 }`
  - `GOALS = [20, 50, 100]`
  - `dayKey(date: Date) -> 'YYYY-MM-DD'` (tanggal lokal)
  - `ensureStats(st) -> st` (menambah `st.stats` bawaan bila tidak ada atau rusak)
  - `addXp(stats, amount, date) -> number` (XP hari itu setelah ditambah)
  - `completeLesson(stats, date) -> void` (lessons++ hari itu, memperbarui `best`)
  - `streak(stats, today: Date) -> number`
  - `todayXp(stats, today) -> number`
  - `goalCrossed(before, after, goal) -> boolean` (true jika `before < goal <= after`)
  - `last7(stats, today) -> [{key, active: boolean}]`
- Produces (`App.store`): `stats() -> stats`, `saveStats() -> void`. `exportJSON` dan `importJSON` ikut membawa `stats`, dan `importJSON` memanggil `ensureStats`.

- [ ] **Step 1: Tulis tes gagal** di `tests/gamify.test.mjs`. Muat dengan shim `globalThis.window = globalThis; globalThis.App = {}` lalu `await import('../www/js/gamify.js')`. Tes:
  - `dayKey(new Date(2026,10,29,23,59))` === `'2026-11-29'`
  - `ensureStats({items:{}}).stats` deep-equal `{days:{}, best:0, goal:50, sound:true}`
  - `ensureStats({items:{}, stats:'rusak'})` menghasilkan stats bawaan
  - Pelajaran 28-Nov 23:59 dan 29-Nov 00:01 → `streak(s, 29-Nov)` === 2
  - Pelajaran 27 dan 28-Nov, hari ini 29 → streak 2 (belum putus)
  - Pelajaran 26-Nov saja, hari ini 29 → streak 0
  - XP tanpa pelajaran tidak menambah streak: `addXp` saja → streak 0
  - `best` tetap 3 setelah streak kembali ke 1
  - `goalCrossed(40,50,50)` true, `goalCrossed(50,60,50)` false, `goalCrossed(30,40,50)` false
  - `last7` panjangnya 7 dan diakhiri hari ini
- [ ] **Step 2:** Jalankan `node --test tests/`. Expected: FAIL (modul belum ada).
- [ ] **Step 3:** Implementasikan `gamify.js` dengan IIFE `(function(A){...})(App)`. `streak` dihitung mundur dari hari ini, atau dari kemarin jika hari ini `lessons` = 0, selama `days[key].lessons > 0`. `best` diperbarui di `completeLesson`. Integrasikan ke `store.js`: `ensureStats` saat memuat dan saat impor.
- [ ] **Step 4:** Jalankan `node --test tests/`. Expected: semua PASS.

### Task 2: Efek suara & kelopak sakura

**Files:**
- Create: `www/js/fx.js`
- Modify: `www/index.html` (muat setelah `gamify.js`)

**Interfaces:**
- Produces `App.fx`:
  - `play(kind: 'right'|'wrong'|'done') -> void`. Tidak bersuara jika `App.store.stats().sound === false`, AudioContext tidak ada, atau terjadi error (dibungkus try/catch).
  - `petals(host: Element, n = 18) -> void`. Membuat span 🌸 berkelas `.petal` yang dihapus setelah animasi. Tidak melakukan apa pun jika `matchMedia('(prefers-reduced-motion: reduce)')` aktif.

- [ ] **Step 1:** Implementasikan. Nadanya dari oscillator sine dengan gain envelope ~0,15:
  - `right`: 660 Hz lalu 880 Hz
  - `wrong`: 220 Hz, 0,18 detik
  - `done`: 523 → 659 → 784 Hz
- [ ] **Step 2:** Verifikasi di browser console: `App.fx.play('right')` tanpa error, dan `delete window.AudioContext; App.fx.play('right')` juga tanpa error (Review Focus 5).

### Task 3: Fondasi visual: font, CSS, kerangka & bar bawah

**Files:**
- Create: `www/fonts/nunito-latin.woff2` (unduh sekali dari Google Fonts, subset latin, variable wght 400–900)
- Create: `www/fonts/OFL.txt`
- Rewrite: `www/css/style.css`
- Modify: `www/index.html`: header baru (`.topbar` berisi logo にほんご ✿, `#chip-streak`, `#chip-xp`) dan `<nav class="tabbar">` berisi 4 tautan `#/`, `#/review` (+ `#due-badge`), `#/search`, `#/profile` dengan `data-tab`. Tombol `#lang-toggle` dihapus.
- Modify: `www/js/app.js`: rute `profile`, fungsi `paintChrome()` (chip streak dan XP hari ini, badge, tab aktif) dipanggil setiap rute. Kode tombol bahasa dihapus.

**Interfaces:**
- Produces kelas CSS yang dipakai task berikutnya:
  - `.btn` (`.primary` sakura, `.ok` matcha, `.warn` beni, `.ghost`, `.big`) dengan bayangan bawah 4px dan `:active{transform:translateY(3px)}`
  - `.chip`, `.card`, `.tile`, `.goal-card`
  - `.sheet` (`.ok`/`.no`, slide-up), `.petal`, `.pop`
  - `.choice` (`.right`/`.wrong`), `.lesson-top`, `.combo`
- Variabel CSS `--paper --ink --sakura --sakura-d --matcha --matcha-d --beni --gold --line`. Mode gelap memakai `prefers-color-scheme`.

- [ ] **Step 1:** Unduh font dan tulis CSS beserta kerangka HTML.
- [ ] **Step 2:** Verifikasi di browser (`npm run serve`): bar bawah terlihat di 375px dan desktop, tab aktif tersorot, konsol tanpa error, dan rute lama masih ter-render.

### Task 4: Beranda & Profil

**Files:**
- Modify: `www/js/views.js` (`A.views.home`, `A.views.profile` baru, Tentang digabung ke Profil; `#/about` diarahkan ke Profil)

**Interfaces:**
- Consumes: `App.gamify.*`, `App.store.stats()/saveStats()`
- Produces: `A.ring(value, goal, size) -> svgString`, yaitu lingkaran SVG dua `circle` (track + progres, `stroke-linecap:round`, mulai dari atas) dengan teks `value/goal` di tengah.

- [ ] **Step 1:** Beranda:
  - Kartu target dengan `A.ring(todayXp, goal, 64)` dan teks "今日の目標 · Target hari ini" + "N XP lagi" (atau "Target tercapai! 🎉")
  - Tombol "Lanjutkan belajar · <level>": jika ada item jatuh tempo, menuju `#/review`; jika tidak, menuju `#/quiz/<lv>/<tipe pertama>` untuk level yang disarankan
  - Petak level 2 kolom dengan karakter khas kana あ, N5 日, N4 会, N3 政, N2 営
- [ ] **Step 2:** Profil:
  - Statistik: total XP, streak, terbaik, kanji dikuasai, kata dikuasai
  - Baris `last7` (titik sakura untuk hari aktif)
  - Pilihan target (3 tombol), toggle suara, toggle EN/ID (memakai `A.setLang`)
  - Ekspor/impor/reset dan sumber & lisensi (dipindah dari `about`)
- [ ] **Step 3:** Verifikasi di browser: lingkaran terisi 80% untuk XP 40/50 (setel lewat console), mengganti target ke 20 membuat cincin penuh, dan toggle suara tersimpan setelah reload.

### Task 5: Alur kuis: lembar umpan balik, kombo, XP, layar selesai

**Files:**
- Modify: `www/js/views.js` (`runQuiz`, dan fungsi baru `A.views.lessonDone`)

**Interfaces:**
- Produces: `lessonDone({ xp, correct, total, wrongItemsHTML, goalHit, again: fn, backHref })`, dipakai juga oleh Task 6. Fungsi ini memanggil `completeLesson`, `fx.play('done')`, dan `fx.petals`.

- [ ] **Step 1:** Kuis:
  - Bagian atas `.lesson-top`: ✕, bar progres, dan `.combo` `x{n} 🔥` jika n ≥ 3
  - Saat dijawab:
    - `addXp(+10)` jika benar
    - `fx.play`
    - `.sheet` dengan "✓ 正解! Benar +10 XP" + `explain(q)` + tombol LANJUT (`.btn.ok`), atau "残念… Belum tepat" + jawaban benar + "Akan muncul lagi nanti 🌱" + tombol MENGERTI (`.btn.warn`)
  - Tombol 1–4 dan Enter tetap berfungsi
- [ ] **Step 2:** Di akhir sesi:
  - Bonus +20 jika semua benar
  - Panggil `lessonDone` dengan `goalHit = goalCrossed(xpSebelumSesi, xpSesudah, goal)`
- [ ] **Step 3:** Verifikasi di browser:
  - Jawab 10 soal lewat `keydown`: XP bertambah sesuai, chip XP berubah, layar よくできました! muncul, streak menjadi 1
  - Ulangi kuis: pesan target tidak muncul dua kali (Review Focus 4)

### Task 6: Pelajaran menulis (5 huruf) + restyle papan

**Files:**
- Modify: `www/js/views.js` (`A.views.write`)
- Modify: `www/js/writing.js` (hanya kelas CSS jika perlu; logika pencocokan **tidak diubah**)

- [ ] **Step 1:** Sesi menulis mengambil 5 item pertama dari urutan `pickItems` (atau dimulai dari `startCh`).
  - Huruf lulus: `addXp(+15)`, `fx.play('right')`, dan efek `.pop`
  - Huruf gagal: `fx.play('wrong')`
  - Tombol Berikutnya. Setelah huruf ke-5, panggil `lessonDone` (bonus +20 jika kelima huruf lulus tanpa salah).
  - Tampilan memakai kartu prompt gaya Zen, papan washi, dan tombol `.btn`.
- [ ] **Step 2:** Verifikasi di browser: simulasikan 5 huruf dengan event pointer (seperti uji sebelumnya). XP bertambah 5×15 + 20, lalu layar selesai muncul.

### Task 7: Restyle sisa layar, service worker, Android

**Files:**
- Modify: `www/js/views.js` (stage, detail, vocab, search: pakai kelas baru), `www/sw.js` (`VERSION='nihongo-v2'`, tambah `js/gamify.js`, `js/fx.js`, `fonts/nunito-latin.woff2`), `README.md` (fitur baru + `npm test`)

- [ ] **Step 1:** Restyle layar sisa dan perbarui `sw.js`.
- [ ] **Step 2:** Jalankan `node --test tests/` (PASS). Lalu periksa semua rute di browser pada lebar 375px dan desktop: tidak ada error konsol, mode gelap terbaca. Jalankan juga pemeriksaan 105 kuis dari sesi sebelumnya (4 pilihan unik).
- [ ] **Step 3:** Jalankan `npx cap sync android` dan build `assembleDebug` dengan JDK 21 (perintah di README), lalu salin ke `Nihongo-debug.apk`. Expected: `BUILD SUCCESSFUL`.
