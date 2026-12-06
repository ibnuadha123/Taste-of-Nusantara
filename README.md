# Taste of Nusantara

Website restoran masakan tradisional Indonesia. Proyek kelompok untuk UAS Praktikum Pemrograman Web dan Basis Data,
Prodi Ilmu Komputer USU, Semester Ganjil 2026/2027.

Versi UTS (HTML, CSS, JavaScript, Vite, data statis) dimigrasi ke **React + Supabase** sesuai feedback asisten:

1. Basis kode diubah menjadi React.
2. Fitur checkout pesanan.
3. Validasi pada form.

**Website:** https://taste-of-nusantara-ten.vercel.app

## Teknologi

| Bagian | Teknologi |
|---|---|
| Front-end | React 19, Vite 7, React Router 7, Tailwind CSS v4 |
| Back-end | Supabase: Auth, PostgreSQL, Row Level Security (RLS), `@supabase/supabase-js` |
| Hosting | Vercel (`vercel.json` berisi fallback SPA agar refresh halaman tidak 404) |

Tidak ada server sendiri: React memanggil Supabase langsung, dan hak akses dijaga di database lewat RLS.

## Fitur

| Halaman | Route | Akses | Isi |
|---|---|---|---|
| Beranda | `/` | semua | foto makanan dan tagline |
| Menu | `/menu` | semua | daftar menu per kategori |
| Galeri | `/galeri` | semua | 4 foto acak yang berganti otomatis, tombol Lihat Selengkapnya, modal gambar |
| Daftar / Masuk | `/register`, `/login` | tamu | autentikasi Supabase dengan validasi form |
| Pesanan | `/pesanan` | login | keranjang dan checkout |
| Reservasi | `/reservasi` | login | form reservasi meja dengan validasi |
| Profil | `/profil` | login | lihat dan ubah nama |
| Kelola Galeri | `/admin/galeri` | admin | tambah, ubah caption/urutan, dan hapus item galeri |

Keamanan data:
- **Authentication:** Supabase Auth (email dan password). Halaman yang butuh login dibungkus `ProtectedRoute`.
- **Authorization:** peran `customer` (bawaan) dan `admin` di tabel `profiles`. Halaman admin memakai
  `<ProtectedRoute adminOnly />`, dan setiap tabel punya policy RLS sehingga aturan tetap berlaku walaupun
  front-end dilewati.
- **Validasi dua lapis:** di form React dan di constraint database (`check`, `not null`, `unique`).

## Cara Menjalankan

Prasyarat: [Node.js](https://nodejs.org) 20.19 atau lebih baru, dan akses ke project Supabase kelompok.

1. Clone repository dan pasang dependensi:

   ```bash
   git clone https://github.com/ibnuadha123/Taste-of-Nusantara.git
   cd Taste-of-Nusantara
   npm install
   ```

2. Salin `.env.example` menjadi `.env`, lalu isi dengan URL dan anon key dari
   Dashboard Supabase > Project Settings > API:

   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

   Jangan commit `.env`, dan jangan pernah memakai `service_role` key di front-end.

3. Jalankan development server, lalu buka alamat yang muncul (biasanya `http://localhost:5173`):

   ```bash
   npm run dev
   ```

| Perintah | Fungsi |
|---|---|
| `npm run build` | membuat versi produksi di folder `dist` |
| `npm run preview` | melihat hasil build |
| `npm run lint` | memeriksa kode dengan ESLint |

Saat deploy ke Vercel, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di Project Settings > Environment Variables.
Di Supabase (Authentication > URL Configuration), isi Site URL dengan `https://taste-of-nusantara-ten.vercel.app`
dan tambahkan `https://taste-of-nusantara-ten.vercel.app/**` ke Redirect URLs agar tautan konfirmasi email
mengarah ke website, bukan ke localhost.

## Struktur Proyek

```
Taste-of-Nusantara/
├── public/images/          foto menu, galeri, logo, hero
├── src/
│   ├── components/         Navbar, Footer, Layout, ProtectedRoute
│   │   └── galeri/         GaleriGrid, ModalGambar
│   ├── context/            AuthContext (user, profile, isAdmin, loading)
│   ├── lib/                supabaseClient
│   ├── pages/              satu berkas per halaman (HomePage, MenuPage, GaleriPage, AdminGaleriPage, ...)
│   ├── App.jsx             daftar route
│   └── main.jsx            AuthProvider membungkus App
├── versi-uts/              kode versi UTS sebagai referensi
├── .env.example            contoh variabel lingkungan
├── vercel.json             fallback SPA untuk Vercel
└── vite.config.js
```

## Skema Database

Semua tabel memakai RLS. Skrip SQL dijalankan di SQL Editor Supabase.

| Tabel | Kolom utama | Relasi | Akses (RLS) |
|---|---|---|---|
| `profiles` | id, nama, role, created_at | id = `auth.users.id` | lihat milik sendiri atau admin; ubah nama milik sendiri |
| `categories` | id, nama | - | semua lihat; admin kelola |
| `menus` | id, nama, harga, category_id, gambar, deskripsi, created_at | `category_id` → categories | semua lihat; admin kelola |
| `orders` | id, user_id, customer_name, telepon, metode_pembayaran, status, total, created_at | `user_id` → auth.users | pelanggan lihat miliknya; admin kelola semua |
| `order_items` | id, order_id, menu_id, qty, harga_satuan | `order_id` → orders, `menu_id` → menus | mengikuti pesanannya |
| `reservations` | id, user_id, nama, tanggal, jam, jumlah_tamu, status | `user_id` → auth.users | pelanggan buat/lihat/ubah/batalkan miliknya; admin kelola semua |
| `gallery` | id, menu_id (unik), caption, urutan | `menu_id` → menus | semua lihat; admin kelola |

Catatan penting:
- Profil dibuat otomatis oleh trigger `on_auth_user_created` saat pendaftaran. Peran admin diatur manual lewat SQL Editor.
- Pesanan dibuat lewat fungsi `create_order()` (`supabase.rpc`), bukan insert langsung, sehingga harga dan total
  dihitung di database dan tidak bisa dimanipulasi dari browser.
- Status pesanan: `menunggu`, `diproses`, `selesai`, `dibatalkan`. Status reservasi: `menunggu`, `dikonfirmasi`, `dibatalkan`.
- Data dummy: 30 menu dalam 3 kategori dan 90 pesanan Oktober-Desember 2026.

## Pembagian Tugas

| No | Nama | Bagian |
|---|---|---|
| 1 | Adinda Egia Rehulina Pelawi | Kerangka React, autentikasi, RLS dasar, navbar, beranda, footer, hosting |
| 2 | Hafifuddin | Menu: tabel `categories` dan `menus`, CRUD admin, validasi |
| 3 | Ezer Nicholas Purba | Pesanan dan checkout: `orders`, `order_items`, riwayat, status |
| 4 | Naufal Rasyiq Dziqri Simanjuntak | Reservasi: tabel `reservations`, CRUD, validasi |
| 5 | Ibnu Ad'ha | Galeri (tabel `gallery`, CRUD admin), seed data, query basis data, dokumentasi |
