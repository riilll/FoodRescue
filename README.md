# FoodRescue

**FoodRescue** adalah aplikasi web *flash sale* makanan surplus di lingkungan kampus yang menghubungkan mitra restoran/kafe dengan mahasiswa menjelang jam tutup. Aplikasi ini dirancang dengan kontrol konkurensi (*concurrency control*) ketat di tingkat database Oracle agar stok makanan terbatas tetap akurat tanpa *overselling*, meski diperebutkan banyak pembeli pada saat bersamaan.

**Tim Pengembang:**
- **M.Fahril Khalifi** — Database Engineer (ERD, DDL/DML, View, Stored Procedure, Trigger, Scheduler, Index)
- **Najahal Khaira** — Backend Developer (REST API Node.js/Express, JWT Auth, Integrasi Oracle & Transaksi)
- **Habib Nuran Mulkan** — Frontend Developer (Antarmuka Web React, Integrasi API, Dashboard Mahasiswa & Mitra)

---

## Masalah yang Diselesaikan

Banyak kafe, toko roti, dan warung makan di sekitar kampus memiliki sisa makanan layak konsumsi menjelang jam tutup yang berisiko terbuang, sementara mahasiswa membutuhkan pilihan makanan terjangkau. Saat penawaran *flash sale* berstok sangat terbatas dibuka secara daring, sistem biasa rawan mengalami *race condition* (dua orang membeli porsi terakhir secara bersamaan hingga stok menjadi minus) serta penumpukan pesanan yang tidak kunjung dibayar (*ghost booking*).

FoodRescue menyelesaikan masalah ini dengan mengunci stok saat reservasi (`SELECT ... FOR UPDATE`), menetapkan batas bayar otomatis selama 10 menit, dan mengembalikan stok secara otomatis bila pesanan kedaluwarsa.

---

## Fitur Utama

- **Katalog Flash Sale Real-Time:** Menampilkan penawaran aktif yang masih memiliki stok langsung dari Oracle View (`v_katalog_flashsale_aktif`) lengkap dengan *countdown* waktu berakhir.
- **Autentikasi 1 Jalur Berbasis Peran (JWT):** Satu halaman login untuk `mahasiswa` dan `mitra` dengan proteksi endpoint berbasis peran (*role-based access control*).
- **Pemesanan Anti-Overselling:** Reservasi stok diproses melalui Stored Procedure (`sp_buat_pesanan`) dengan penguncian baris (`FOR UPDATE`) dan transaksi manual (`COMMIT`/`ROLLBACK`).
- **Pembayaran Atomik & Top-Up Saldo:** Pembayaran (`sp_bayar_pesanan`) memvalidasi tenggat 10 menit dan kecukupan saldo, lalu memotong saldo, mencatat pembayaran, dan mengubah status ke `LUNAS` dalam satu transaksi.
- **Kedaluwarsa & Pengembalian Stok Otomatis:** `DBMS_SCHEDULER` memeriksa pesanan lewat tenggat setiap menit, mengembalikan stok ke sesi asal, dan memicu Trigger pencatatan `Log_Kedaluwarsa`.
- **Dashboard Mitra Restoran:** Pengelolaan CRUD produk makanan, pembukaan/pembaruan sesi *flash sale*, serta pemantauan pesanan masuk.
- **Riwayat Pesanan Teroptimasi Index:** Pencarian riwayat pesanan terbaru mahasiswa dioptimalkan menggunakan composite index `idx_pesanan_riwayat`.

---

## Tech Stack & Alasan Pemilihan Teknologi

| Layer | Teknologi | Alasan Pemilihan |
|---|---|---|
| **Database** | Oracle Database XE | Mendukung fitur basis data tingkat lanjut secara *native*: PL/SQL Stored Procedure, `SELECT ... FOR UPDATE`, Trigger, `DBMS_SCHEDULER`, serta analisis `EXPLAIN PLAN`. |
| **Backend** | Node.js, Express.js, `oracledb` (Thin Mode), JWT, `bcryptjs` | `node-oracledb` Thin Mode terhubung langsung ke Oracle XE tanpa instalasi Oracle Instant Client tambahan, serta mendukung *connection pooling* dan *bind variable* secara bawaan. |
| **Frontend** | React (Vite), Tailwind CSS, React Router, Axios | Proses pengembangan komponen cepat, tampilan responsif, dan manajemen panggilan REST API beserta interceptor token JWT lebih bersih. |

---

## Diagram Arsitektur

```text
+-----------------------------------+
|      Frontend (React + Vite)      |
|       http://localhost:5173       |
|  - Katalog & Countdown            |
|  - Auth JWT & Dashboard Mitra     |
+-----------------+-----------------+
                  | HTTP / REST API (JSON + Bearer JWT)
                  v
+-----------------------------------+
|    Backend (Node.js + Express)    |
|       http://localhost:5000       |
|  - Role Middleware & Validation   |
|  - Oracle Connection Pool         |
|  - Manual Transaction Control     |
+-----------------+-----------------+
                  | node-oracledb Thin Mode (Bind Variables)
                  v
+-----------------------------------+
|        Oracle Database XE         |
|  - 7 Tabel Ternormalisasi         |
|  - View: v_katalog_flashsale_aktif|
|  - SP: buat & bayar pesanan       |
|  - Trigger, Scheduler, & Index    |
+-----------------------------------+
```

---

## Struktur Folder Proyek

```text
FoodRescue/
├── frontend/                # Antarmuka web React (Habib)
├── backend/                 # REST API Node.js & Express (Naja)
├── database/                # Skrip DDL, Seed, View, SP, Trigger, Scheduler, Index (Fahril)
├── docs/                    # ERD dan tangkapan layar aplikasi
└── README.md                # Dokumentasi utama proyek
```

---

## Prasyarat (Prerequisites)

Pastikan perangkat lunak berikut sudah terpasang sebelum menjalankan proyek secara lokal:

- **Oracle Database XE** (aktif dan dapat diakses melalui DBeaver atau SQL*Plus)
- **Node.js** versi `v20+` (disarankan versi LTS) beserta `npm`
- **Git**

### Clone Repositori

```bash
git clone https://github.com/riilll/FoodRescue
cd FoodRescue
```

## Database — Fahril

FoodRescue menggunakan Oracle Database XE. Setiap sesi flash sale menyimpan harga, waktu penjualan, dan stok yang bisa dipesan. Saat dua mahasiswa memesan produk yang sama, prosedur reservasi mengunci baris sesi dengan `SELECT ... FOR UPDATE`, lalu memeriksa waktu dan stok setelah mendapat kunci.

[ERD FoodRescue (draw.io)](docs/ERD.png)

### Menyiapkan database di DBeaver

Gunakan schema proyek yang kosong untuk instalasi pertama. Buka skrip di folder `database/` sesuai urutan berikut. Untuk prosedur, trigger, dan blok anonim PL/SQL, pilih seluruh blok sampai `END;` atau `END nama_prosedur;`, lalu tekan **Ctrl + Enter**. Jalankan query pemeriksaan setelah blok selesai.

| Skrip | Fungsi |
|---|---|
| `01_schema.sql` | Membuat tujuh tabel beserta primary key, foreign key, dan constraint. Akun mahasiswa dan mitra tersimpan di `Pengguna`. Detail restoran tersimpan di `Mitra_Restoran`. |
| `02_seed_demo.sql` | Menyiapkan Kafe Roti Kampus, dua mahasiswa, dan sesi Roti Cokelat dengan stok 2 porsi. Sesi aktif selama dua jam sejak skrip dijalankan. |
| `03_view_katalog.sql` | Membuat `v_katalog_flashsale_aktif` untuk menampilkan penawaran dalam periode penjualan yang masih memiliki stok. |
| `04_sp_buat_pesanan.sql` | Mereservasi stok, menyimpan harga saat pemesanan, dan menetapkan batas bayar 10 menit. |
| `05_sp_bayar_pesanan.sql` | Memeriksa pemilik pesanan, tenggat, status, dan saldo. Pembayaran berhasil memotong saldo, mencatat pembayaran, dan mengubah status menjadi `LUNAS` dalam satu transaksi. |
| `06_trigger_log_kedaluwarsa.sql` | Mencatat satu log ketika status pesanan berubah dari `MENUNGGU_BAYAR` menjadi `KEDALUWARSA`. |
| `07_sp_proses_kedaluwarsa.sql` | Memproses reservasi lewat tenggat dan mengembalikan jumlah porsi ke sesi asal. |
| `08_scheduler_kedaluwarsa.sql` | Membuat job yang memanggil prosedur kedaluwarsa setiap menit. Schema proyek memerlukan privilege `CREATE JOB` dari admin. |
| `09_seed_1000_pesanan.sql` | Menyiapkan data uji index pada sesi tersendiri, dengan 980 pesanan lunas untuk akun A dan 20 untuk akun B. |
| `10_index_riwayat_pesanan.sql` | Membandingkan `EXPLAIN PLAN` untuk pencarian 10 pesanan terbaru sebelum dan sesudah membuat `idx_pesanan_riwayat`. |

Jalankan masing-masing seed sekali per schema. Akun seed memakai penanda `DEMO_TANPA_LOGIN`. Untuk menguji login JWT, buat akun melalui endpoint registrasi. Sebelum menjalankan skrip 10, lihat ID untuk `riwayat.b@example.com` pada hasil skrip 09. Gunakan ID itu di kedua query pembanding. Nilai `22` pada skrip berasal dari database pengujian.

### Integrasi dengan backend

| Aksi | Objek Oracle dan parameter |
|---|---|
| Tampilkan katalog | Baca `v_katalog_flashsale_aktif`. Gunakan `id_sesi` dari penawaran yang dipilih. |
| Pesan makanan | Panggil `sp_buat_pesanan(p_id_pembeli IN, p_id_sesi IN, p_jumlah IN, p_id_pesanan OUT)`. ID keluaran dipakai untuk pembayaran. |
| Bayar pesanan | Panggil `sp_bayar_pesanan(p_id_pembeli IN, p_id_pesanan IN)`. Oracle menghitung tagihan dari jumlah porsi dan harga saat reservasi. |

Ambil ID pembeli dari JWT yang sudah diverifikasi. Kirim parameter melalui bind variable. Untuk reservasi dan pembayaran, gunakan satu koneksi dengan `autoCommit: false`, lakukan `commit()` setelah berhasil atau `rollback()` saat terjadi error, lalu kembalikan koneksi ke pool.

---

## Backend — Naja

REST API dibangun menggunakan **Node.js** dan **Express.js** yang terhubung ke Oracle Database XE melalui `node-oracledb` (*Thin Mode*) dengan *connection pool*. Seluruh query dan pemanggilan Stored Procedure menggunakan *bind variable* untuk mencegah SQL Injection, sedangkan seluruh kredensial disimpan terpisah di file `.env` yang tidak di-commit ke repositori.

### Struktur Folder Backend

```text
backend/
├── config/
│   └── db.js                   # Konfigurasi connection pool Oracle (oracledb Thin Mode)
├── controllers/
│   ├── authController.js       # Registrasi (atomik 2 tabel untuk mitra), login JWT, profil, & top-up
│   ├── flashSaleController.js  # Katalog publik (v_katalog_flashsale_aktif) & detail sesi
│   ├── mitraController.js      # CRUD produk, sesi flash sale, & pesanan masuk mitra
│   ├── orderController.js      # Pemesanan (sp_buat_pesanan) & riwayat pesanan (idx_pesanan_riwayat)
│   └── paymentController.js    # Pembayaran (sp_bayar_pesanan) & cek status pembayaran
├── middleware/
│   ├── authMiddleware.js       # Verifikasi Bearer JWT & otorisasi peran (mahasiswa / mitra)
│   └── errorHandler.js         # Handler 404 JSON & error global Express (JSON invalid, dll.)
├── routes/
│   ├── authRoutes.js           # /api/auth/*
│   ├── flashSaleRoutes.js      # /api/flash-sales/*
│   ├── mitraRoutes.js          # /api/mitra/*
│   ├── orderRoutes.js          # /api/orders/*
│   └── paymentRoutes.js        # /api/payments/*
├── utils/
│   └── oracleError.js          # Pemetaan kode ORA-20001..20014 & constraint ke HTTP Status
├── API_DOCS.md                 # Dokumentasi kontrak endpoint, payload JSON, & kode error lengkap
├── testConcurrency.js          # Skrip uji paralel 6 request ke 2 stok (bukti anti-overselling)
├── .env.example                # Template environment variables tanpa nilai rahasia
├── .gitignore
├── package.json
└── server.js                   # Entry point Express, CORS, & endpoint /api/health
```

### Konfigurasi Environment Variables & Menjalankan Backend

1. Masuk ke folder `backend` dan pasang dependensi:
   ```bash
   cd backend
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   Contoh isi `backend/.env.example`:
   ```env
   PORT=5000
   DB_USER=username_oracle_anda
   DB_PASSWORD=password_oracle_anda
   DB_CONNECT_STRING=localhost:1521/XEPDB1
   JWT_SECRET=ganti_dengan_secret_key_acak
   ```

3. Sesuaikan nilai variabel di dalam `backend/.env` sesuai konfigurasi Oracle lokal Anda:

   | Variabel | Keterangan |
   |---|---|
   | `PORT` | Port server Express (default: `5000`) |
   | `DB_USER` | Username schema Oracle proyek (misalnya `foodrescue`) |
   | `DB_PASSWORD` | Password user Oracle lokal |
   | `DB_CONNECT_STRING` | Alamat koneksi Oracle XE (contoh: `localhost:1521/XEPDB1`) |
   | `JWT_SECRET` | Kunci rahasia acak untuk penandatanganan token JWT |

4. Jalankan server backend:
   ```bash
   npm run dev
   ```
5. Verifikasi koneksi ke Oracle melalui endpoint **Health Check**:
   ```bash
   curl -i http://localhost:5000/api/health
   ```
   Respons yang diharapkan adalah **`HTTP 200 OK`** dengan body:
   ```json
   {
     "status": "OK",
     "message": "Backend FoodRescue terhubung ke Oracle Database XE",
     "dbCheck": { "STATUS": 1 }
   }
   ```

### Ringkasan Endpoint API

Kontrak lengkap (contoh request body, response JSON, dan tabel kode error `ORA-20001` s/d `ORA-20014`) tersedia di **[`backend/API_DOCS.md`](backend/API_DOCS.md)**.

| Modul | Endpoint Utama | Akses |
|---|---|---|
| **Health** | `GET /api/health` | Publik |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/topup` | Publik / Bearer |
| **Katalog** | `GET /api/flash-sales`, `GET /api/flash-sales/:id` | Publik |
| **Dashboard Mitra** | `GET/POST /api/mitra/products`, `PUT/DELETE /api/mitra/products/:id`, `POST /api/mitra/flash-sales`, `PUT /api/mitra/flash-sales/:id`, `GET /api/mitra/orders` | Bearer (`mitra`) |
| **Pesanan & Bayar** | `POST /api/orders`, `GET /api/orders/me`, `GET /api/orders/:id`, `POST/GET /api/payments/:orderId` | Bearer (`mahasiswa`) |

### Uji Concurrency (Bukti Anti-Overselling)

Untuk membuktikan penanganan *race condition* antara Backend dan Stored Procedure `sp_buat_pesanan`, pastikan server backend menyala lalu jalankan di terminal terpisah:

```bash
cd backend
node testConcurrency.js
```

Skrip ini membuat sesi *flash sale* dengan stok **2 porsi**, lalu menembakkan **6 request `POST /api/orders` secara paralel**. Karena penguncian baris (`SELECT ... FOR UPDATE`) dan transaksi manual di backend, hasil uji konsisten:
- **Berhasil (`201 Created`):** tepat **2** pesanan
- **Ditolak (`409 Conflict` — `ORA-20006`):** tepat **4** permintaan (*"Stok yang tersisa tidak mencukupi."*)
- **Stok Akhir di Oracle:** **`0`** (tidak pernah minus / *overselling*)

---

## Frontend — Habib

Antarmuka web FoodRescue untuk dua peran: **mahasiswa** (pembeli) dan **mitra restoran** (mengelola stok dan flash sale).

### Tangkapan Layar
![Katalog](docs/screenshots/Katalog.png)
![Login](docs/screenshots/Login.png)
![Pesanan Saya](docs/screenshots/pesanan.png)
![Dashboard Mitra](docs/screenshots/dashboard-mitra.png)
![Profil-Mahasiswa](docs/screenshots/profil-mhs.png)
![Profil-Mitra](docs/screenshots/profil-mitra.png)
![Bukti health check](docs/screenshots/API-health.png)
![Bukti flash dale tercatat](docs/screenshots/API-flash-dale.png)

### Fitur Frontend
- Katalog flash sale dengan countdown dan sisa stok (polling tiap 5 detik)
- Register dan login satu jalur (JWT), dialihkan sesuai peran
- Beli, isi saldo, dan bayar dalam batas 10 menit
- Dashboard mitra: tambah produk dan sesi flash sale, lihat pesanan masuk
- Halaman profil dan proteksi rute berdasarkan peran
- Pesan error ramah (stok habis, saldo kurang, batas bayar lewat)

### Tech Stack Frontend
React (Vite), Tailwind CSS, React Router, Axios.

### Menjalankan Frontend
    cd frontend
    npm install
    cp .env.example .env
    npm run dev

Buka http://localhost:5173 (backend harus berjalan di port 5000).

## Tantangan, Pembelajaran, & Roadmap

### Tantangan & Solusi
1. **Pencegahan Race Condition pada Rebutan Stok Terbatas:** Permintaan paralel berisiko membaca stok yang sama sebelum berkurang. Diatasi dengan *pessimistic locking* (`SELECT ... FOR UPDATE`) di dalam `sp_buat_pesanan`, pemeriksaan waktu & stok setelah kunci diperoleh, serta kontrol `autoCommit: false` + `COMMIT`/`ROLLBACK` pada koneksi Oracle di backend.
2. **Penyelarasan Kontrak API & Urutan Middleware:** Penyesuaian pesan error bisnis Oracle (`ORA-20001`–`ORA-20014`) ke HTTP status semantik (`400`, `403`, `404`, `409`), penempatan rute `/api/health` sebelum `notFoundHandler`, serta penambahan header `Cache-Control: no-store` agar pemeriksaan status selalu mengembalikan `200 OK` (bukan `304 Not Modified`).
3. **Optimasi Query Riwayat Pesanan:** Pada data uji 1.000 baris `Transaksi_Pesanan`, pencarian 10 pesanan terbaru memicu *full table scan*. Setelah membuat composite index `idx_pesanan_riwayat` yang selaras dengan query `GET /api/orders/me`, rencana eksekusi berubah menjadi *index range scan* dengan *cost* lebih rendah.

### Roadmap / Fitur Mendatang
- Integrasi *payment gateway* nyata (QRIS/e-wallet) menggantikan simulasi saldo internal.
- Notifikasi *real-time* (WebSocket / Server-Sent Events) untuk menggantikan *polling* 5 detik.
- Fitur unggah foto makanan untuk setiap produk dan filter lokasi restoran berdasarkan jarak kampus.
- Sistem ulasan/rating mitra restoran dan verifikasi admin untuk pendaftar mitra baru.

---

## Penggunaan AI

Selama pengembangan proyek ini, kelompok memanfaatkan **AI chatbot** (Gemini / ChatGPT versi percakapan) secara terbatas dan terverifikasi—**tanpa menggunakan IDE agent maupun CLI agent**—untuk keperluan berikut:
- Diskusi konsep arsitektur autentikasi 1 jalur (JWT + otorisasi peran) dan alur transaksi manual `node-oracledb`.
- Bantuan *debugging* pesan error (seperti penamaan file *case-sensitive*, urutan middleware Express, dan status cache `304`).
- Referensi contoh struktur kode controller, dokumentasi endpoint (`API_DOCS.md`), serta perapian tata bahasa README.
