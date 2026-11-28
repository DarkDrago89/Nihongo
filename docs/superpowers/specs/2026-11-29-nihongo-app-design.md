# Desain: Aplikasi Belajar Bahasa Jepang "Nihongo"

Tanggal: 2026-11-29

## Tujuan dan alasan

Pengguna sedang bersiap untuk **JLPT N3/N2** dan ingin satu aplikasi yang juga bisa dipakai **dari nol**: mulai dari hiragana/katakana, lalu N5, N4, N3, sampai N2. Latihan **menulis** wajib ada.

Ujian JLPT berbentuk pilihan ganda dan tidak menguji tulisan tangan. Karena itu, latihan menulis di sini berfungsi sebagai alat bantu menghafal. Yang dinilai di ujian adalah kemampuan mengenali dan membaca kanji di dalam kata (bagian 文字・語彙). Kuisnya mengikuti bentuk soal itu.

## Sasaran

1. **Jalur belajar 5 tahap:** Kana → N5 (79 kanji) → N4 (166) → N3 (367) → N2 (367). Totalnya 979 kanji, ditambah sekitar 5.400 kosakata N5–N2.
2. **Kartu belajar:** kanji besar, arti, cara baca on/kun, jumlah goresan, contoh kosakata yang memakai kanji itu, dan animasi urutan goresan.
3. **Kuis bergaya JLPT:** pilihan ganda 4 opsi.
   - Kana → romaji
   - Kanji → arti
   - Kata kanji → cara baca dalam hiragana (漢字読み)
   - Kata hiragana → penulisan kanji yang benar (表記)
4. **Latihan menulis:** kanvas tempat pengguna menggores di atas contoh huruf yang samar. Setiap goresan diperiksa terhadap goresan yang seharusnya (urutan, arah, posisi). Ada tombol untuk menampilkan animasi urutan goresan. Bisa dipakai dengan mouse, jari, atau stylus.
5. **Pengulangan berjarak:** setiap item punya "kotak" Leitner. Item yang salah turun ke kotak 1 dan muncul lagi lebih cepat. Progres disimpan di `localStorage` dan bisa di-ekspor/impor sebagai file JSON cadangan.
6. **Dua bahasa untuk arti:** utamakan bahasa Inggris. Setiap item punya kolom `meaning_id` (bahasa Indonesia) yang awalnya kosong. Tombol EN/ID menampilkan arti bahasa Indonesia jika sudah ada, dan kembali ke bahasa Inggris jika belum. Teks tampilan aplikasi memakai bahasa Indonesia.
7. **Offline:** setelah data dibuat sekali, aplikasi cukup dibuka dengan dobel-klik `index.html`, tanpa internet dan tanpa server.

## Di luar cakupan (sekarang)

- Tata bahasa (文法), pemahaman bacaan, dan menyimak (audio)
- Akun atau sinkronisasi antarperangkat
- Aplikasi HP native (versi web tetap bisa dibuka di browser HP)
- Terjemahan bahasa Indonesia untuk semua item (strukturnya sudah disiapkan, isinya menyusul)
- Level N1

## Anti-sasaran (gagal walaupun "jalan")

- Aplikasi yang tidak bisa dipakai saat tidak ada internet
- Data yang salah, misalnya cara baca keliru, tapi ditampilkan seolah benar. Semua isi diambil dari sumber terbuka yang sudah teruji, tidak dikarang.
- Pemeriksa tulisan yang terlalu ketat sampai membuat frustrasi, atau terlalu longgar sampai tidak ada artinya
- Mengunci pengguna level N3 supaya harus menyelesaikan kana dan N5 dulu

## Batasan

- **Tanpa build step:** HTML, CSS, dan JavaScript biasa. Harus bisa dibuka dari `file://`, sehingga:
  - Data disimpan sebagai file `.js` yang mengisi variabel global, bukan `.json` (browser memblokir `fetch()` dari `file://`)
  - Skrip dimuat dengan `<script>` biasa, bukan ES module (module script juga diblokir dari `file://`)
- **Node.js v26** sudah terpasang dan hanya dipakai untuk skrip pengunduh data (sekali jalan).
- **Lisensi data:**
  - KanjiVG (bentuk goresan): CC BY-SA 3.0
  - kanji-data oleh davidluzgouveia: MIT. Datanya berasal dari KANJIDIC2 (EDRDG, CC BY-SA) dan daftar JLPT Jonathan Waller.
  - open-anki-jlpt-decks oleh jamsinclair: MIT. Arti kosakatanya berasal dari JMdict (CC BY-SA).
  - Aplikasi wajib punya halaman **Tentang** yang mencantumkan semua sumber dan lisensinya. File data turunan berlisensi CC BY-SA.

## Pendekatan yang dipertimbangkan

1. **Web app yang mengambil data dari internet saat dipakai.** Paling cepat dibuat, tapi butuh internet dan bergantung pada server orang lain. Ditolak karena melanggar anti-sasaran soal offline.
2. **Web app dengan data disimpan lokal (DIPILIH).** Skrip Node mengunduh dan menyaring data sekali, lalu aplikasi berjalan offline. Ukuran data kira-kira beberapa MB.
3. **Framework (React/Vite) atau aplikasi HP (Flutter).** Butuh alat tambahan dan proses build, terlalu berat untuk tahap ini. Kalau nanti dibutuhkan, logika dan data dari pendekatan 2 bisa dipindahkan.

Pengguna memilih pendekatan 2.

## Rancangan

### Struktur folder

> Pembaruan saat implementasi: file web dipindah ke `nihongo/www/` dan ditambahkan `android/` (Capacitor),
> karena pengguna meminta versi Android yang memakai kode web yang sama. Lihat README.md.

```
nihongo/
  index.html            satu halaman, navigasi antar layar lewat hash (#/belajar/n3, dst.)
  css/style.css
  js/
    i18n.js             teks tampilan (ID) + pemilih arti EN/ID dengan fallback
    store.js            progres & kotak Leitner di localStorage, ekspor/impor
    strokes.js          ubah path SVG KanjiVG jadi titik; animasi urutan goresan
    writing.js          kanvas menulis + pemeriksa goresan
    quiz.js             pembuat soal + pengecoh
    views.js            layar: Beranda, Belajar, Kuis, Menulis, Tentang
    app.js              router + inisialisasi
  data/                 HASIL skrip, jangan diedit manual
    kana.js  kanji.js  vocab.js  strokes.js
  scripts/build-data.mjs
  docs/...
```

### Data (dibuat oleh `scripts/build-data.mjs`)

- **kana.js:** hiragana dan katakana dasar (46 + 46) beserta dakuten/handakuten, dengan romaji. Daftarnya ditulis langsung di skrip.
- **kanji.js:** kanji dengan `jlpt_new` 5–2 dari kanji-data. Field: `char, level, strokes, meaning_en[], meaning_id[] (kosong), on[], kun[], freq`.
- **vocab.js:** dari `n5.csv`–`n2.csv`. Level sebuah kata ditentukan oleh file asalnya. Kata yang muncul di beberapa file diambil dari level yang paling mudah. Field: `word, reading, level, meaning_en, meaning_id (kosong), kanji[]` (kanji yang dikandung kata itu, untuk ditautkan ke kartu kanji).
- **strokes.js:** peta `karakter → [path d goresan 1, goresan 2, ...]` dari KanjiVG, untuk semua kana dan 979 kanji. Hanya string `d` yang disimpan, supaya ukurannya kecil.

### Pemeriksa goresan (inti latihan menulis)

- Path KanjiVG diubah menjadi titik-titik dengan `SVGPathElement.getPointAtLength()` di browser, jadi tidak perlu parser path sendiri.
- Goresan pengguna (lewat Pointer Events) dan goresan yang seharusnya sama-sama di-resample ke N titik dalam koordinat 109×109 milik KanjiVG.
- Goresan dianggap benar jika posisi awal dan akhir, arah, dan jarak rata-ratanya masih dalam batas toleransi. Jika salah, goresan yang benar dikedipkan sebagai petunjuk. Hasil akhir per huruf ikut masuk ke kotak Leitner.

### Pengulangan berjarak

- Kotak 1–5 dengan jeda 0, 1, 3, 7, dan 14 hari. Jawaban benar menaikkan item satu kotak, jawaban salah mengembalikannya ke kotak 1.
- Kunci item: `kana:あ`, `kanji:営`, `vocab:営業`. Disimpan di `localStorage["nihongo.progress.v1"]`.

### Alur penggunaan

- Beranda menampilkan 5 tahap beserta persentase progres masing-masing. **Semua tahap terbuka.** Urutan yang disarankan ditandai, tapi tidak dikunci.
- Setiap tahap punya tiga mode: Belajar (kartu), Kuis, dan Menulis. Ada juga tombol "Ulangi yang jatuh tempo" untuk semua item yang sudah waktunya diulang.

## Keputusan yang diambil oleh Claude (bisa dikoreksi)

- **Semua tahap terbuka, tidak dikunci.** Alasannya, pengguna sudah di level N3/N2 dan tidak boleh dipaksa mengulang dari kana.
- **Kuis kana memakai pilihan ganda,** bukan mengetik romaji. Alasannya, cara ini konsisten dengan bentuk soal JLPT dan nyaman dipakai di HP.
- **Setiap kartu kanji menampilkan maksimal 5 contoh kosakata,** diutamakan dari level yang sama atau lebih mudah.
- **Kana yōon (きゃ, dsb.) muncul di kuis baca tapi tidak di latihan menulis,** karena bentuknya gabungan dua huruf yang sudah dilatih sendiri-sendiri.
- **Ada tombol ekspor/impor progres,** karena `localStorage` bisa terhapus saat membersihkan data browser.

## Diserahkan ke pembuat

- Gaya visual (warna, tipografi), dengan syarat nyaman di layar HP dan desktop
- Angka toleransi persis pada pemeriksa goresan, ditentukan lewat uji coba
- Heuristik pengecoh kuis, misalnya memilih cara baca yang mirip dari level yang sama
