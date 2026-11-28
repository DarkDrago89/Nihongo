# Nihongo — Belajar Bahasa Jepang (Kana → JLPT N2)

Aplikasi belajar Bahasa Jepang dari nol sampai JLPT N2, dengan **latihan menulis** sesuai urutan goresan.
Satu kode untuk **web** (`www/`) dan **Android** (`android/`, dibungkus dengan Capacitor).

| Isi | Jumlah |
|---|---|
| Kana (hiragana + katakana, termasuk dakuten & yōon) | 208 |
| Kanji N5 / N4 / N3 / N2 | 79 / 166 / 367 / 367 |
| Kosakata N5 / N4 / N3 / N2 | 718 / 666 / 2.140 / 1.809 |
| Data urutan goresan (KanjiVG) | 1.121 karakter |

**Fitur:**
- Tampilan "Zen Jepang" yang lembut (warna washi, sakura, matcha), dengan mode gelap mengikuti sistem
- **XP, streak, dan target harian**:
  - Jawaban kuis benar +10 XP, huruf ditulis lulus +15 XP, pelajaran sempurna +20 XP
  - Target harian bisa dipilih: 20, 50, atau 100 XP
  - Streak bertambah setiap hari kamu menyelesaikan minimal satu pelajaran
- Kartu kanji: arti, on/kun, contoh kata, dan animasi urutan goresan
- Kuis gaya JLPT (漢字読み, 表記, arti) dengan panel umpan balik dan penghitung kombo
- Pelajaran menulis berisi 5 huruf; urutan dan arah setiap goresan diperiksa
- Pengulangan berjarak (Leitner, jeda 0/1/3/7/14 hari)
- Arti dalam bahasa Inggris atau Indonesia (N5 dan N4 sudah diterjemahkan)
- Efek suara lembut yang bisa dimatikan
- Jalan offline, dan progres bisa diekspor/diimpor

Uji logika XP/streak/penyimpanan:
```powershell
npm test
```

## Memakai versi web

- **Paling mudah:** dobel-klik `www/index.html`. Bisa jalan tanpa internet dan tanpa server.
- **Dengan server lokal** (mengaktifkan mode PWA/offline-cache):
  ```powershell
  npm run serve
  ```
  lalu buka http://localhost:5178

## Membuat APK Android

Proyek Android sudah disiapkan di folder `android/`. Untuk membangun APK, dibutuhkan **Android Studio**
(sudah termasuk Android SDK dan JDK yang cocok). Java 27 yang terpasang di laptop ini terlalu baru untuk
Gradle Android, jadi pakai JDK bawaan Android Studio.

1. Pasang Android Studio dari https://developer.android.com/studio
2. Salin file web terbaru ke proyek Android:
   ```powershell
   npx cap sync android
   ```
3. Buka proyeknya di Android Studio:
   ```powershell
   npx cap open android
   ```
4. Di Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
   Hasilnya ada di `android/app/build/outputs/apk/debug/app-debug.apk`. Salin ke HP lalu pasang,
   atau colok HP (mode developer aktif) dan tekan ▶ Run.

Setiap kali isi `www/` berubah, jalankan lagi `npx cap sync android` sebelum build.

### Build tanpa Android Studio (sudah disiapkan di laptop ini)

JDK 21 dan Android SDK sudah terpasang di `%LOCALAPPDATA%\Android`. Dari folder `nihongo`:

```powershell
npx cap sync android; $env:JAVA_HOME = "$env:LOCALAPPDATA\Android\jdk-21.0.13.1+2"; $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"; .\android\gradlew.bat -p android assembleDebug
```

APK debug terbaru juga disalin ke `Nihongo-debug.apk` di folder ini.

> Alternatif tanpa Android Studio: unggah folder `www/` ke hosting HTTPS gratis (GitHub Pages/Netlify),
> buka di Chrome Android, lalu pilih **Tambahkan ke layar utama**. Aplikasinya akan terpasang sebagai PWA dan bisa dipakai offline.

## Menambah arti Bahasa Indonesia

Edit `www/data/meaning-id.js`. Semua kanji N5 sudah diterjemahkan. Item yang belum ada terjemahannya
otomatis memakai arti bahasa Inggris, ditandai label kecil "EN".

```js
kanji: { '営': ['usaha', 'mengelola'] },
vocab: { '営業|えいぎょう': 'usaha, bisnis, operasional' },
```

## Memperbarui data

```powershell
npm run data
```
Perintah ini mengunduh ulang data dari GitHub (hasilnya disimpan di `scripts/.cache`) dan membuat ulang `www/data/*.js`.
Jangan edit file data hasil build secara manual. Satu-satunya file data yang boleh diedit manual adalah `meaning-id.js`.

Untuk membuat ulang ikon (PWA + Android):
```powershell
npm run icons
```

## Struktur

```
www/                 aplikasi web (juga dipakai Android)
  index.html  css/  js/  data/  icons/  sw.js  manifest.webmanifest
android/             proyek Android (Capacitor)
scripts/             build-data.mjs (data), make-icons.mjs (ikon)
docs/superpowers/specs/  dokumen desain
```

## Sumber data & lisensi

- **KanjiVG** © Ulrich Apel: CC BY-SA 3.0 (urutan goresan)
- **kanji-data** © David Gouveia: MIT, berbasis **KANJIDIC2** © EDRDG (CC BY-SA 4.0) dan daftar JLPT Jonathan Waller
- **open-anki-jlpt-decks** © Jamie Sinclair: MIT, arti dari **JMdict** © EDRDG (CC BY-SA 4.0)

File turunan di `www/data/` dibagikan dengan lisensi CC BY-SA 4.0.
