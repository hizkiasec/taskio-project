# Task.io — Task Manager (Node.js + Express + MySQL)

Website manajemen tugas modern dengan backend REST API dan frontend dinamis.

---

## 📁 Struktur Project

```
taskio/
├── backend/
│   ├── routes/
│   │   ├── tasks.js          ← API CRUD tugas
│   │   └── categories.js     ← API kategori
│   ├── db.js                 ← Koneksi MySQL (pool)
│   ├── server.js             ← Entry point Express
│   ├── database.sql          ← Setup database MySQL
│   ├── .env.example          ← Template konfigurasi
│   └── package.json
└── frontend/
    └── public/
        ├── index.html        ← Halaman utama
        ├── css/style.css     ← Styling
        └── js/app.js         ← Logic frontend
```

---

## ⚡ Cara Menjalankan

### 1. Setup Database MySQL

```bash
# Login ke MySQL
mysql -u root -p

# Jalankan file SQL (buat database + tabel + data contoh)
mysql -u root -p < backend/database.sql
```

### 2. Konfigurasi Environment

```bash
cd backend
cp .env.example .env
```

Edit file `.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password_mysql_anda
DB_NAME=taskio
PORT=3000
```

### 3. Install Dependencies & Jalankan

```bash
cd backend
npm install
npm start
```

Buka browser: **http://localhost:3000**

Untuk development (auto-reload):

```bash
npm run dev
```

---

## 🔌 REST API Endpoints

### Tasks

| Method | Endpoint                  | Deskripsi                    |
|--------|---------------------------|------------------------------|
| GET    | /api/tasks                | Ambil semua tugas            |
| GET    | /api/tasks/stats          | Statistik (total, selesai…)  |
| GET    | /api/tasks/:id            | Detail satu tugas            |
| POST   | /api/tasks                | Buat tugas baru              |
| PUT    | /api/tasks/:id            | Update tugas                 |
| PATCH  | /api/tasks/:id/toggle     | Toggle status selesai/aktif  |
| DELETE | /api/tasks/:id            | Hapus tugas                  |

**Query params GET /api/tasks:**
- `?sort=newest|oldest|alpha`
- `?status=pending|done`
- `?category=work|personal|urgent|idea`
- `?priority=low|medium|high`
- `?today=1` — hanya tugas hari ini
- `?search=keyword`

### Categories

| Method | Endpoint          | Deskripsi         |
|--------|-------------------|-------------------|
| GET    | /api/categories   | Semua kategori    |

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express 4, mysql2 (connection pool)
- **Database**: MySQL 5.7+ / 8.0+
- **Frontend**: Vanilla HTML/CSS/JS (tanpa framework)
- **Font**: DM Sans (Google Fonts)

---

## ✨ Fitur

- ✅ CRUD tugas lengkap (tambah, edit, hapus, toggle selesai)
- ✅ Filter berdasarkan kategori, status, hari ini
- ✅ Sortir: terbaru, terlama, A–Z
- ✅ Pencarian real-time dengan debounce
- ✅ Statistik live (total, aktif, selesai, prioritas tinggi)
- ✅ Progress bar persentase penyelesaian
- ✅ Toast notification feedback
- ✅ Modal konfirmasi hapus
- ✅ Keyboard shortcut: `N` = buat tugas baru, `Esc` = tutup modal
- ✅ Desain modern minimalis, responsive

---

## 📦 Kebutuhan Sistem

- Node.js >= 16
- MySQL >= 5.7
- npm >= 8
