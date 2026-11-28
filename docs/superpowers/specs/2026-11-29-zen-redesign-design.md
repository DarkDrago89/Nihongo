# Desain: Tampilan "Zen Jepang" + XP, Streak, Target Harian

Tanggal: 2026-11-29 · Melanjutkan: `2026-11-29-nihongo-app-design.md`

## Tujuan dan alasan

Pengguna ingin aplikasi terasa **lebih lembut, ramah, dan memotivasi**, seperti aplikasi belajar bahasa populer. Tujuannya supaya betah latihan setiap hari. Yang diminta ada dua: **tampilan** dan **mekanisme motivasi**, yaitu XP, streak, dan target harian.

## Keputusan pengguna

- Gaya visual **C · Zen Jepang**: kertas washi, merah muda sakura, biru nila, dan hijau matcha. Mockup ada di `.superpowers/brainstorm/.../zen-flow.html`.
- Target harian ditampilkan dengan **lingkaran progres berupa garis lingkaran sungguhan** (SVG `circle` dengan stroke), angka `40/50` di tengah.
- **Streak bertambah dengan latihan apa saja**: minimal satu pelajaran selesai dalam sehari. Tidak harus mencapai target harian.
- Tampilan dan gamifikasi dikerjakan **bersamaan**.

## Sasaran

### 1. Identitas visual
- Palet:
  - kertas `#f7f2ea`
  - tinta/nila `#2f3a4f`
  - sakura `#d98ca1` (gelap `#b86f84`)
  - matcha `#7fa889` (gelap `#5f8a6a`)
  - beni/oranye-merah `#c2603f`
  - emas `#a88a2e`
  - garis `#e6dccd`
- Huruf Latin memakai **Nunito**, berkas woff2 subset latin (lisensi OFL) yang disimpan lokal supaya tetap offline. Huruf Jepang memakai font sistem, dengan 教科書体 diutamakan bila ada.
- Sudut membulat 14–22px. **Tombol "tebal"** punya bayangan bawah 4px dengan warna lebih gelap, dan turun sedikit saat ditekan.
- Label kecil berbahasa Jepang sebagai paparan bahasa, selalu disertai bahasa Indonesia: 今日の目標, 正解!, 残念…, よくできました!
- Mode gelap tetap ada (mengikuti sistem). Latarnya nila gelap dengan aksen sakura dan matcha.
- Menghormati `prefers-reduced-motion`: jika aktif, animasi dimatikan.

### 2. Navigasi
- **Bar tab bawah** di semua ukuran layar: 🏠 Beranda · 🔁 Ulangi (dengan badge jumlah jatuh tempo) · 🔍 Cari · 👤 Profil.
- Bar atas berisi logo にほんご ✿, chip 🔥 streak, dan chip ⭐ XP hari ini.
- Tombol EN/ID pindah ke Profil.

### 3. Layar
- **Beranda**
  - Kartu target harian: lingkaran SVG, teks "今日の目標 · Target hari ini", dan sisa XP.
  - Tombol besar "Lanjutkan belajar · N?". Jika ada item jatuh tempo, tombol ini membuka ulangan. Jika tidak, membuka kuis level yang disarankan.
  - Petak level 2 kolom. Setiap petak berisi satu karakter khas level itu (あ / 日 / 会 / 政 / 営), nama level, dan bar progres.
- **Halaman level:** gaya baru. Tombol Belajar / Kuis / Menulis / Kosakata tampil sebagai kartu pil. Grid kanji tetap ada.
- **Kuis**
  - Bagian atas: ✕, bar progres, dan penghitung kombo (`x3 🔥` jika benar 3 kali berturut-turut).
  - Pilihan jawaban berupa kartu tebal.
  - **Lembar umpan balik dari bawah:**
    - Benar: hijau matcha, "✓ 正解! Benar +10 XP", tombol LANJUT.
    - Salah: oranye lembut, "残念… Belum tepat", jawaban yang benar, dan "akan muncul lagi nanti 🌱", tombol MENGERTI.
  - Tombol Enter dan angka 1–4 tetap berfungsi.
- **Selesai pelajaran**
  - 🌸 よくできました!
  - Tiga petak: XP yang didapat, akurasi, dan streak.
  - Pesan "🎯 Target harian tercapai!" bila baru tercapai di sesi ini.
  - Animasi kelopak sakura jatuh (CSS).
  - Daftar item yang salah, lalu tombol LANJUTKAN.
- **Menulis**
  - Satu pelajaran = 5 huruf. Setiap huruf yang lulus memberi +15 XP dan efek "pop" kecil.
  - Setelah 5 huruf, muncul layar selesai pelajaran.
  - Papan tulis bergaya washi dengan garis bantu silang.
- **Profil**
  - Statistik: total XP, streak sekarang, streak terbaik, jumlah kanji dan kosakata yang dikuasai.
  - Kalender 7 hari terakhir: titik untuk hari yang ada latihannya.
  - Pilihan target harian: Santai 20 / Normal 50 / Serius 100.
  - Tombol suara on/off dan pilihan bahasa arti EN/ID.
  - Ekspor/impor/reset progres, dan sumber data & lisensi.

### 4. Aturan gamifikasi
- **XP:**
  - Jawaban kuis benar: +10
  - Huruf ditulis lulus: +15
  - Bonus pelajaran sempurna (tanpa salah): +20
  - Jawaban salah: 0. **Tidak ada nyawa atau hukuman.**
- **Pelajaran** = satu sesi kuis (10 soal, atau sejumlah item jatuh tempo untuk ulangan) atau satu sesi menulis (5 huruf). Pelajaran dihitung "selesai" saat layar selesai muncul.
- **Target harian:** XP hari ini dibanding target (bawaan 50).
- **Streak:** jumlah hari berturut-turut, sampai hari ini, yang punya minimal 1 pelajaran selesai.
  - Jika hari ini belum ada pelajaran tapi kemarin ada, streak tetap ditampilkan (belum putus).
  - Jika satu hari terlewat, streak kembali ke 0.
  - Streak terbaik disimpan.
  - Tanggal memakai zona waktu lokal perangkat.
- **Penyimpanan:** progres yang sudah ada tetap terbaca. Ditambahkan field `stats` di `nihongo.progress.v1`:

  ```js
  stats: {
    days: { 'YYYY-MM-DD': { xp, lessons } },
    best: 0,
    goal: 50,
    sound: true
  }
  ```

  Data lama yang belum punya `stats` diberi nilai bawaan saat dimuat. Ekspor/impor ikut membawa `stats`.

### 5. Suara
Nada lembut dibuat dengan WebAudio, tanpa file audio:
- Benar: dua nada naik
- Salah: satu nada rendah pendek
- Selesai pelajaran: arpeggio kecil

Suara bisa dimatikan di Profil.

## Di luar cakupan
Nyawa/hati, liga atau papan peringkat, jalur pelajaran yang terkunci, maskot, akun atau sinkronisasi, notifikasi pengingat.

## Anti-sasaran
- **Terlihat seperti tiruan Duolingo.** Tidak ada burung hantu, warna hijau khasnya, atau nama dan aset mereka. Rasanya boleh mirip, tapi identitasnya milik aplikasi ini.
- **Menghukum kesalahan**, sehingga pengguna takut salah.
- **Animasi yang memperlambat latihan.** Umpan balik harus bisa dilewati dengan satu ketukan atau Enter.
- **Merusak progres lama** pengguna.

## Batasan
- Tetap HTML/CSS/JS biasa tanpa build step, dan tetap bisa dibuka lewat `file://`.
- Tetap berjalan di Android (Capacitor). Bar bawah harus memperhitungkan `env(safe-area-inset-bottom)`.
- Daftar file di `sw.js` diperbarui dan `VERSION` dinaikkan.

## Pendekatan
1. **Perbarui aplikasi yang ada (DIPILIH):** ganti CSS, perbarui markup di `views.js`, tambah modul `js/gamify.js` (XP, streak, suara, kelopak). Logika data dan kuis yang sudah teruji tetap dipakai.
2. **Tulis ulang dengan framework (React/Tailwind):** ditolak. Butuh build step, `file://` tidak bisa dipakai lagi, dan risikonya lebih besar tanpa manfaat bagi pengguna.
3. **Hanya ganti CSS:** ditolak, karena XP, streak, dan target harian tidak ada.

## Keputusan yang diambil oleh Claude (bisa dikoreksi)
- Angka XP (10/15/+20), pilihan target (20/50/100, bawaan 50), dan ukuran pelajaran (10 soal / 5 huruf)
- Bar tab bawah dengan 4 menu dan tab Profil baru. Tombol EN/ID pindah ke Profil.
- Font Nunito disimpan lokal, dan label kecil berbahasa Jepang di tampilan
- Penghitung kombo di kuis, kelopak sakura di layar selesai, dan efek suara (bisa dimatikan)
- "Lanjutkan belajar" mendahulukan ulangan yang jatuh tempo

## Diserahkan ke pembuat
Detail jarak antarelemen, durasi animasi, dan nada suara persisnya, selama konsisten dengan mockup.
