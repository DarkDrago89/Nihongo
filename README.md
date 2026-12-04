# Nihongo — Belajar Bahasa Jepang (Kana → JLPT N2)

Aplikasi belajar Bahasa Jepang dari nol sampai JLPT N2, dengan **latihan menulis** sesuai urutan goresan.
Satu kode untuk **web** (`www/`) dan **Android** (`android/`, dibungkus dengan Capacitor).
Versi saat ini: **1.2.2**.

| Isi | Jumlah |
|---|---|
| Kana (hiragana + katakana, termasuk dakuten & yōon) | 208 |
| Kanji N5 / N4 / N3 / N2 | 79 / 166 / 367 / 367 |
| Kosakata N5 / N4 / N3 / N2 | 718 / 666 / 2.140 / 1.809 |
| Data urutan goresan (KanjiVG) | 1.121 karakter |

## Fitur

**Belajar**
- Kartu kanji: arti, on/kun, contoh kata, dan animasi urutan goresan
- Kuis gaya JLPT (漢字読み, 表記, arti) dengan 4 pilihan; tombol 1–4 dan Enter juga bisa dipakai
- Pelajaran menulis berisi 5 huruf. Urutan dan arah setiap goresan diperiksa; 1 kesalahan selalu dimaafkan (lebih longgar untuk huruf panjang). Setiap pelajaran memuat paling banyak 2 huruf ulangan lalu lanjut ke huruf baru, dan jumlah huruf yang bisa ditulis tampil di kartu level
- **Nomor urutan goresan** di papan menulis: goresan berikutnya disorot, yang sudah ditulis memudar. Menyala otomatis untuk pemula (Kana & N5), bisa diubah di layar menulis
- **Suara pelafalan** (text-to-speech bahasa Jepang): tombol speaker di kartu kanji/kana, daftar kosakata, soal menulis, dan panel jawaban kuis (diucapkan otomatis bila efek suara aktif)
- Pengulangan berjarak (Leitner, jeda 0/1/3/7/14 hari)
- Arti dalam bahasa Inggris atau Indonesia (kanji N5 dan N4 sudah diterjemahkan)

**Motivasi**
- Jawaban kuis benar +10 XP, huruf ditulis lulus +15 XP, pelajaran sempurna +20 XP. Salah tidak mengurangi XP dan tidak ada sistem nyawa
- Target harian bisa dipilih: 20, 50, atau 100 XP
- Streak bertambah setiap hari kamu menyelesaikan minimal satu pelajaran
- Penghitung kombo, layar selesai pelajaran, dan efek suara lembut yang bisa dimatikan

**Tampilan** (gaya komik pop pastel)
- Palet lembut oranye, kuning, dan biru muda di atas krem, dengan garis navy tebal dan bayangan kaku
- Gelembung bicara untuk target harian dan soal kuis, kartu banner berwarna untuk setiap level
- Mode gelap mengikuti pengaturan sistem
- Semua ikon berupa SVG (tanpa emoji), area sentuh minimal 44 px, dan animasi dimatikan bila pengguna memilih "kurangi gerakan"
- Kontras teks minimal 4,5:1, dijaga oleh tes otomatis

**Lainnya**
- Jalan offline. Progres, XP, dan streak bisa diekspor dan diimpor

## Memakai versi web

- **Paling mudah:** dobel-klik `www/index.html`. Bisa jalan tanpa internet dan tanpa server.
- **Dengan server lokal** (mengaktifkan mode PWA/offline-cache):
  ```powershell
  npm run serve
  ```
  lalu buka http://localhost:5178

## Memasang di HP Android (APK)

APK debug terbaru ada di **`Nihongo-debug.apk`** (folder ini), versi 1.2.2, untuk Android 7.0 ke atas.

1. Salin `Nihongo-debug.apk` ke HP.
2. Buka filenya. Kalau diminta, izinkan **"Instal aplikasi tidak dikenal"** untuk aplikasi pembuka filenya (Files, Chrome, dan sebagainya).
3. Kalau muncul peringatan Play Protect, pilih **"Tetap instal"**. Peringatan ini muncul karena APK debug tidak berasal dari Play Store.
4. **Suara pelafalan** memakai mesin text-to-speech HP. Kalau tombol speaker memunculkan pesan "suara bahasa Jepang belum tersedia", buka **Setelan → Aksesibilitas/Sistem → Output text-to-speech**, lalu unduh bahasa **Jepang** di Google Speech Services.

Nomor versi di `android/app/build.gradle` (`versionCode`) dinaikkan setiap rilis, jadi APK baru bisa dipasang menimpa yang lama tanpa menghapus progres.

> **Tanpa APK:** unggah folder `www/` ke hosting HTTPS gratis (GitHub Pages/Netlify), buka di Chrome Android,
> lalu pilih **Tambahkan ke layar utama**. Aplikasinya terpasang sebagai PWA dan bisa dipakai offline.

## Membuat APK sendiri

Proyek Android ada di folder `android/`. Gradle Android belum mendukung Java 27, jadi dipakai **JDK 21**.

### Tanpa Android Studio (sudah disiapkan di laptop ini)

JDK 21 dan Android SDK terpasang di `%LOCALAPPDATA%\Android`. Dari folder `nihongo`:

```powershell
npx cap sync android
```
```powershell
$env:JAVA_HOME = "$env:LOCALAPPDATA\Android\jdk-21.0.13.1+2"; $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"; .\android\gradlew.bat -p android assembleDebug
```

Hasilnya ada di `android/app/build/outputs/apk/debug/app-debug.apk`. Salin ke `Nihongo-debug.apk` bila ingin memperbarui berkas di folder ini.
Periksa tanda tangan dan versinya dengan:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0\apksigner.bat" verify --verbose Nihongo-debug.apk
```

### Dengan Android Studio

1. Pasang Android Studio dari https://developer.android.com/studio
2. `npx cap sync android` lalu `npx cap open android`
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**

Setiap kali isi `www/` berubah, jalankan lagi `npx cap sync android` sebelum build.

> APK ini bertanda tangan debug. Untuk mengunggah ke Play Store diperlukan build *release* dengan keystore sendiri.

## Menambah arti Bahasa Indonesia

Edit `www/data/meaning-id.js`. Semua kanji N5 dan N4 sudah diterjemahkan. Item yang belum ada terjemahannya
otomatis memakai arti bahasa Inggris, ditandai label kecil "EN". Bahasa arti dipilih di tab **Profil**.

```js
kanji: { '営': ['usaha', 'mengelola'] },
vocab: { '営業|えいぎょう': 'usaha, bisnis, operasional' },
```

## Memperbarui data dan ikon

```powershell
npm run data
```
Mengunduh ulang data dari GitHub (disimpan di `scripts/.cache`) dan membuat ulang `www/data/*.js`.
Jangan edit file data hasil build secara manual. Satu-satunya file data yang boleh diedit manual adalah `meaning-id.js`.

```powershell
npm run icons
```
Membuat ulang ikon aplikasi (PWA + Android): kanji 語 navy di atas latar kuning.

## Tes

```powershell
npm test
```
Menjalankan 56 tes otomatis: logika XP/streak/target harian, aturan lulus dan urutan huruf pelajaran menulis, item yang dihitung di sesi Ulangi, penyimpanan dan impor progres (termasuk pembersihan item dan stats dari file impor),
teks yang diucapkan untuk kana/kanji/kosakata, dan kontras warna teks di mode terang dan gelap.

## Struktur

```
www/                 aplikasi web (juga dipakai Android)
  index.html  css/  fonts/  icons/  sw.js  manifest.webmanifest
  js/                app.js (router), views.js (layar), quiz.js, writing.js, strokes.js,
                     gamify.js (XP/streak), store.js (progres), fx.js (suara/konfeti),
                     icons.js (ikon SVG), speech.js (suara pelafalan), i18n.js (bahasa arti)
  data/              kana, kanji, kosakata, goresan (hasil build) + meaning-id.js (boleh diedit)
android/             proyek Android (Capacitor)
scripts/             build-data.mjs (data), make-icons.mjs (ikon)
tests/               tes otomatis (node --test)
docs/superpowers/    dokumen desain dan rencana
```

## Sumber data & lisensi

- **KanjiVG** © Ulrich Apel: CC BY-SA 3.0 (urutan goresan)
- **kanji-data** © David Gouveia: MIT, berbasis **KANJIDIC2** © EDRDG (CC BY-SA 4.0) dan daftar JLPT Jonathan Waller
- **open-anki-jlpt-decks** © Jamie Sinclair: MIT, arti dari **JMdict** © EDRDG (CC BY-SA 4.0)
- **Nunito** © The Nunito Project Authors: SIL Open Font License 1.1 (`www/fonts/OFL.txt`)

File turunan di `www/data/` dibagikan dengan lisensi CC BY-SA 4.0.
