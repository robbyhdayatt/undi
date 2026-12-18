# Sistem Undian Live (Offline Mandiri)

Aplikasi pengundian dua layar (**Panel Operator** & **Tampilan Utama**) yang dirancang khusus untuk kebutuhan *live event* (otomotif/dealer maupun acara umum). Berjalan **100% offline tanpa koneksi internet maupun server localhost** — seluruh script, font, ikon, pembaca Excel, efek suara, dan *confetti* dibundle menjadi satu file HTML tunggal.

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Cara Menjalankan (Tanpa Internet & Tanpa Server)](#cara-menjalankan-tanpa-internet--tanpa-server)
3. [Panduan Penggunaan Operator](#panduan-penggunaan-operator)
4. [Penyimpanan Data & Backup](#penyimpanan-data--backup)
5. [Arsitektur & Struktur Kode](#arsitektur--struktur-kode)
6. [Pengembangan & Build](#pengembangan--build)
7. [Pemecahan Masalah (Troubleshooting)](#pemecahan-masalah-troubleshooting)

---

## Fitur Utama

### 1. Dua Tampilan Terpisah & Tersinkronisasi
* **Panel Operator:** Tampilan kendali *backstage* yang tenang, terstruktur, dan aman dari salah klik.
* **Tampilan Utama (`#display`):** Dibuka pada jendela baru melalui tombol **Buka Tampilan Utama** untuk diarahkan ke proyektor, TV, layar lebar, maupun perangkat responsif lain (laptop, tablet, HP).
* **Komunikasi Lintas Jendela Offline:** Menggunakan `window.open` + `postMessage` (bekerja langsung di protokol `file://`) dengan *fallback* `BroadcastChannel`.

### 2. Pengundian Kriptografis & Animasi Panggung
* **Pengacakan Adil:** Menggunakan `crypto.getRandomValues` (*unbiased rejection sampling*) untuk memilih pemenang dari daftar peserta berstatus *Siap Diundi*.
* **Aturan Menang Maksimal 1x:** Setiap peserta (berdasarkan Nomor Rangka) hanya dapat menang 1 kali dalam satu event.
* **Pengundian 1 per 1 & Rekap Hadiah Otomatis:** Hadiah dengan kuota lebih dari 1 unit diundi satu per satu. Begitu kuota hadiah terpenuhi, Tampilan Utama otomatis menampilkan **Rekap Pemenang** hadiah tersebut agar MC dapat memanggil seluruh pemenang ke panggung sebelum berlanjut ke hadiah berikutnya.
* **Animasi Gulir Vertikal & Lock-In:** Nomor Rangka bergulir dari atas ke bawah layaknya drum lotre mekanik, lalu mengunci karakter satu per satu dari kiri ke kanan saat dihentikan, sebelum memunculkan **Nama Pemenang** dan *confetti*.
* **Privasi Layar Utama:** Tampilan Utama hanya menampilkan **Nomor Rangka** dan **Nama Pemenang** (Nomor HP tetap tampil di Panel Operator dan hasil Export Excel).

### 3. Kustomisasi Visual & Tata Letak Dinamis
* **4 Desain Lotre Undian:** *Papan Mekanik (Split-Flap)*, *Klasik Gala*, *Panggung Minimalis*, dan *Pita Horizontal*.
* **4 Gaya Font Offline:** *IBM Plex Sans*, *Playfair Display*, *Outfit*, dan *Cinzel*.
* **4 Tema Bingkai Lotre:** *Obsidian & Gold*, *Pearl Light*, *Crimson Gala*, dan *Minimal Frosted*.
* **Editor Tata Letak *Drag & Drop* (`%`):** Posisi dan ukuran **Logo Event**, **Nama Event**, **Gambar & Nama Hadiah**, dan **Lotre Undian** disimpan dalam satuan persentase agar proporsional di berbagai rasio layar.
* **3 Mode Penyesuaian Background:** *Potong (Cover)*, *Utuh (Contain)*, dan *Pas Layar (Fill)* untuk gambar JPG, JPEG, maupun PNG.

---

## Cara Menjalankan (Tanpa Internet & Tanpa Server)

1. Buka folder proyek dan **klik 2x** file:
   ```text
   Aplikasi-Undian-Offline.html
   ```
   *(Disarankan menggunakan **Google Chrome** atau **Microsoft Edge** versi terbaru).*
2. Browser akan membuka **Panel Operator**.
3. Klik tombol **Buka Tampilan Utama** di pojok kanan atas untuk membuka jendela layar panggung.
   * *Catatan:* Jika browser memblokir *pop-up*, klik ikon *Pop-up blocked* di sebelah kanan bilah alamat browser, pilih **Always allow pop-ups**, lalu klik **Buka Tampilan Utama** kembali.
4. Pindahkan jendela **Tampilan Utama** ke monitor kedua / TV / proyektor, lalu tekan tombol **Layar Penuh** di pojok kanan atas jendela tersebut.

---

## Panduan Penggunaan Operator

### 1. Menu Peserta
* **Unduh Template Excel:** Mengunduh `Template_Import_Peserta_Undian.xlsx` dengan format kolom `Nomor Rangka`, `Nama`, dan `Nomor HP`.
* **Import Excel:** Mendukung `.xlsx`, `.xls`, dan `.csv`. Sistem otomatis mendeteksi serta melewati baris tidak lengkap dan Nomor Rangka duplikat (baik di dalam file maupun yang sudah ada di database), lalu menampilkan ringkasan hasil import.
* **Tambah / Edit Manual:** Menambah peserta susulan atau memperbaiki data satuan tanpa import ulang.
* **Pencarian & Filter:** Mencari berdasarkan Nomor Rangka, Nama, atau Nomor HP serta memfilter status (*Siap Diundi*, *Menang*, *Gugur*).
* **Hapus Semua:** Menghapus seluruh data peserta dengan pengaman konfirmasi ketik `HAPUS`.

### 2. Menu Hadiah
* **CRUD Hadiah:** Menyimpan Nama Hadiah, Gambar Hadiah (JPG/JPEG/PNG, otomatis dioptimasi), Jumlah Kuota, dan Urutan Pengundian.
* **Atur Urutan:** Gunakan tombol panah naik/turun untuk menyusun urutan pengundian secara langsung (`1, 2, 3, ...`).

### 3. Menu Event
* **Multi-Event:** Membuat, memilih event aktif, atau menghapus konfigurasi event.
* **Identitas & Media:** Mengatur Nama Event (jika dikosongkan, tidak tampil di Layar Utama), Background Event, Logo Event, tingkat peredupan background (*overlay*), warna aksen, warna judul, gaya font, tema bingkai, serta desain lotre.
* **Editor Posisi Dinamis:** Geser elemen langsung pada kanvas pratinjau 16:9, atur skala/koordinat halus lewat slider, sembunyikan/tampilkan elemen, atau gunakan preset **Susun Tengah** / **Reset Default**.

### 4. Menu Kontrol Undian
* **Kendali Utama:** Tombol **Mulai Undi**, **Stop Undi**, dan **Reset Undian** (mendukung tombol keyboard `Space` untuk Mulai/Stop mengikuti aba-aba MC).
* **Jeda Stop Undi:** Mengatur durasi perlambatan saat tombol Stop ditekan (`0 dtk` langsung berhenti hingga `6.0 dtk` ekstra lama).
* **Backsound & Suara:** Tersedia 4 pilihan backsound pemenang (*Fanfare Gala*, *Perayaan Akbar*, *Meriah Berkilau*, *Klasik Singkat*), tombol **Tes** untuk cek speaker, dan tombol **Suara Aktif/Mati**.
* **2 Mode Reset Pemenang:**
  1. **Gugur / Tidak Hadir (Hangus):** Peserta tidak dapat menang lagi di event ini dan tercatat sebagai *Gugur* di Report; kuota hadiah dibuka kembali.
  2. **Ulangi (Kembalikan ke Daftar Peserta):** Membatalkan hasil karena kesalahan teknis/salah tekan dan mengembalikan peserta ke status *Siap Diundi*.
* **Transisi Hadiah:** Setelah hadiah selesai diundi dan rekap tampil di Layar Utama, klik **Lanjut: [Nama Hadiah Berikutnya]** untuk masuk ke hadiah selanjutnya.

### 5. Menu Report
* **Rekap Undian:** Tabel riwayat seluruh pemenang sah dan peserta gugur, lengkap dengan filter hadiah, filter status, dan pencarian.
* **Export Rekap Excel:** Mengunduh file `.xlsx` berisi laporan lengkap hasil undian.
* **Backup & Restore JSON:** Mengekspor seluruh isi database lokal (peserta, hadiah, event, gambar, dan riwayat) ke file `.json` untuk dipindahkan ke laptop cadangan.
* **Reset Total Event:** Mengembalikan status seluruh peserta menjadi *Siap Diundi* dan menghapus riwayat undian (dengan pengaman ketik `RESET`, serta opsi tambahan untuk menghapus master data peserta & hadiah).

---

## Penyimpanan Data & Backup

Aplikasi menyimpan data **100% lokal di browser perangkat Anda**:
* **IndexedDB (`UndianOfflineDB_v1`):** Menyimpan tabel `participants`, `prizes`, `events`, dan `records` beserta gambar background, logo, dan foto hadiah beresolusi tinggi.
* **`localStorage`:** Menyimpan preferensi ringan operator (`undi_audio_muted`, `undi_winner_sound`, `undi_stop_delay_ms`).

> **Penting untuk Mode `file://`:** Browser mengikat penyimpanan IndexedDB ke **jenis browser** dan **lokasi path file** yang sama. Selama acara, pastikan Anda membuka file `Aplikasi-Undian-Offline.html` dari folder dan browser yang sama, serta tidak menjalankan *Clear Site Data*. Selalu gunakan **Backup JSON** sebelum hari-H sebagai cadangan.

---

## Arsitektur & Struktur Kode

```text
src/
├── App.tsx                                # Router Operator vs Tampilan Utama (#display) & shell navigasi
├── main.tsx                               # Entry point & bundel font lokal (@fontsource/*)
├── index.css                              # Token desain, container queries, dan animasi CSS
├── types/
│   └── domain.ts                          # Kontrak tipe data domain & state sinkronisasi
├── db/
│   └── storage.ts                         # Konfigurasi Dexie (IndexedDB) & transaksi atomik
├── services/
│   ├── audio.ts                           # Web Audio API synthesizer (tick, cue, 4 fanfare presets)
│   ├── backup.ts                          # Export & restore database lengkap ke file JSON
│   ├── excel.ts                           # Template Excel, parser import + cek duplikat, & export report
│   ├── image.ts                           # Resizer & kompresor gambar client-side
│   └── sync.ts                            # Jembatan komunikasi 2 jendela (postMessage & BroadcastChannel)
├── components/
│   ├── stage/
│   │   └── StageCanvasView.tsx            # Kanvas panggung responsif (%) & editor drag-and-drop
│   └── ui/
│       └── ConfirmDangerModal.tsx         # Modal pengaman konfirmasi ketik (HAPUS / RESET)
└── features/
    ├── display/
    │   └── StageDisplay.tsx               # Jendela Tampilan Utama (#display), confetti, & fullscreen
    ├── draw/
    │   ├── DrawControlPanel.tsx           # Meja Kontrol Undian & dialog 2-mode reset pemenang
    │   └── useLotteryController.ts        # Hook state machine undian, RNG kriptografis, & auto-recap
    ├── events/
    │   └── EventsPanel.tsx                # Manajemen Event, tema, font, desain lotre, & layout editor
    ├── participants/
    │   └── ParticipantsPanel.tsx          # Manajemen Peserta & import Excel
    ├── prizes/
    │   └── PrizesPanel.tsx                # Manajemen Hadiah & pengurutan otomatis
    └── reports/
        └── ReportsPanel.tsx               # Rekap hasil undian, export Excel, backup, & reset total
```

---

## Pengembangan & Build

### Prasyarat
* **Node.js** v18+ dan **npm**

### Perintah
```bash
# Install seluruh dependensi
npm install

# Jalankan server development (hot-reload)
npm run dev

# Cek TypeScript & build menjadi 1 file HTML mandiri (dist/index.html & Aplikasi-Undian-Offline.html)
npm run build
```

---

## Pemecahan Masalah (Troubleshooting)

| Masalah | Penyebab Umum & Solusi |
|---|---|
| Tombol **Buka Tampilan Utama** tidak membuka jendela baru | Browser memblokir *pop-up*. Izinkan pop-up pada ikon di sebelah kanan bilah alamat browser, lalu klik tombolnya lagi. |
| Gambar background terpotong di monitor PC kotak (4:3 / 5:4) | Buka menu **Event**, lalu ubah penyesuaian background dari **Potong (Cover)** menjadi **Pas Layar (Fill)** atau **Utuh (Contain)**. |
| Data peserta / event tidak muncul saat dibuka di laptop lain | Data tersimpan lokal di browser laptop sebelumnya. Klik **Backup JSON** di menu **Report** pada laptop lama, lalu **Restore JSON** di laptop baru. |
| Suara undian tidak terdengar | Pastikan tombol **Suara** di Kontrol Undian berstatus **Aktif** dan klik tombol **Tes** (browser memerlukan interaksi klik minimal 1x pada halaman sebelum audio dapat diputar). |
