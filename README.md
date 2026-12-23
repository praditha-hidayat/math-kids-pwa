# Bintang Kali Bagi — PWA Matematika Kelas 3 SD

Aplikasi web **PWA (Progressive Web App)** interaktif dan ramah anak untuk membantu siswa kelas 3 SD (umur 9 tahun) menguasai **perkalian dan pembagian** dengan metode **"15 Perkalian Inti"** (tanpa menghafal 100 perkalian).

Ringan, **tanpa framework / build step** (Vanilla HTML, CSS, JavaScript ES Modules), dan **100% berjalan offline**.

## Fitur Utama

1. **Metode 15 Perkalian Inti**
   - Trik mudah: perkalian **1**, **2** (ganda), **5** (pola 0/5), **9** (trik jari & pola digit), **10** (tambah nol), serta **sifat komutatif** (`a × b = b × a`).
   - 15 perkalian inti: `3×3, 3×4, 3×6, 3×7, 3×8 | 4×4, 4×6, 4×7, 4×8 | 6×6, 6×7, 6×8 | 7×7, 7×8 | 8×8`.
   - Pembagian diajarkan sebagai kebalikan (*fact family*) dari perkalian.
2. **Panduan Interaktif**
   - Tabel perkalian **10×10** yang bisa disentuh & disaring (menyorot 15 perkalian inti, kebalikan, trik 9, dan trik mudah).
   - **Kartu Trik Cepat** + simulasi interaktif **Trik Jari Perkalian 9**.
   - Visualisasi **Segitiga Fakta** perkalian-pembagian (`×` & `÷`).
3. **Latihan Soal**
   - Mode **Pilihan Ganda** (4 opsi) dan **Input Manual** (numpad besar di layar + dukungan keyboard).
   - Kategori: **Perkalian**, **Pembagian**, atau **Campuran**.
   - Level: **Mudah (1, 2, 5, 10)**, **Trik 9**, **15 Perkalian Inti**, dan **Campuran**.
   - Umpan balik positif, bonus bintang tiap 5 streak, serta petunjuk singkat + visual titik saat jawaban belum tepat.
4. **Mini-Games**
   - **Speed Quiz (60 detik)** dengan bar hitung mundur dan rekor tertinggi.
   - **Matching (Cocokkan Kartu)** 6 pasang kartu soal & jawaban dengan pencatat rekor langkah terbaik.
   - Sistem **bintang**, **streak**, dan penguasaan 15 perkalian inti tersimpan otomatis di `localStorage`.
5. **Efek Suara Offline** berbasis Web Audio API (tanpa file mp3 eksternal, bisa dimatikan/dinyalakan).
6. **Target Harian, PIN Orang Tua & Laporan WA (untuk Bonus Family Link)**
   - Target harian (jumlah soal benar, akurasi minimal, dan syarat level soal agar tidak sekadar mengulang soal mudah).
   - Riwayat 14 hari terakhir + **Kode Bukti Harian** (anti-edit teks).
   - Kirim laporan ke **Grup Keluarga WA** (mode *Pilih Grup / Kontak* via `wa.me/?text=...`) atau langsung ke 1 nomor pribadi orang tua.
   - Pengaturan target, penanda **Bonus Diberikan**, verifikasi kode bukti, dan **Reset Kemajuan** dilindungi **PIN 4 digit** (PIN awal: `1234`, bisa langsung diganti).

## Struktur Folder

```text
math-kids-pwa/
├── index.html               # Shell utama & navigasi
├── manifest.json            # Konfigurasi PWA (install ke Android)
├── sw.js                    # Service Worker (mode offline)
├── icons/                   # Ikon PWA (SVG & PNG 192/512/maskable)
├── styles/
│   ├── theme.css            # Variabel warna, font, ukuran (design tokens)
│   └── main.css             # Layout, tombol, kartu, animasi
└── src/
    ├── main.js              # Entry point (inisialisasi & routing antar halaman)
    ├── data/
    │   ├── coreFacts.js     # Data 15 perkalian inti + trik (1, 2, 5, 9, 10)
    │   └── hints.js         # Petunjuk visual saat jawaban salah
    ├── lib/
    │   ├── questionGen.js   # Generator soal pilihan ganda & input manual
    │   ├── storage.js       # Wrapper localStorage (skor, bintang, streak)
    │   └── audio.js         # Efek suara sederhana (Web Audio API)
    └── views/
        ├── home.js          # Halaman beranda
        ├── guide.js         # Panduan tabel 10×10 & 15 perkalian inti
        ├── quiz.js          # Halaman latihan (pilihan ganda & numpad)
        └── game.js          # Mini-game (Speed Quiz & Matching)
```

## Cara Menjalankan di Jaringan Lokal (Rumah)

1. Masuk ke folder `math-kids-pwa`:
   ```bash
   cd math-kids-pwa
   python3 -m http.server 8080 --bind 0.0.0.0
   ```
2. Cari alamat IP lokal komputer (misalnya `192.168.1.10`).
3. Di HP/tablet Android, buka **Google Chrome** lalu kunjungi:
   ```
   http://192.168.1.10:8080
   ```

## Cara Install ke Layar Utama Android & Aktifkan Mode Offline

Chrome membutuhkan *secure context* (`https://` atau `http://localhost`) agar **Service Worker (mode offline)** dan tombol **Install App** aktif penuh. Di jaringan lokal rumah (`http://192.168.x.x:8080`), ada 2 pilihan mudah:

### Opsi A (Paling Cepat via Local HTTP)
1. Di Chrome Android, buka: `chrome://flags/#unsafely-treat-insecure-origin-as-secure`
2. Masukkan alamat server lokal Anda, contoh: `http://192.168.1.10:8080`
3. Ubah statusnya menjadi **Enabled**, lalu ketuk **Relaunch**.
4. Buka kembali `http://192.168.1.10:8080`, ketuk menu **⋮ → Tambahkan ke layar utama / Instal aplikasi**.
5. Setelah terbuka sekali, aplikasi sudah tersimpan di cache dan bisa dipakai **offline** bahkan saat komputer dimatikan!

### Opsi B (HTTPS via GitHub Pages)
Aktifkan **GitHub Pages** pada repository ini (Settings → Pages → Deploy from branch `main`). Buka URL `https://...` dari HP Android, instal ke layar utama, dan selanjutnya berjalan offline selamanya tanpa perlu flag Chrome.
