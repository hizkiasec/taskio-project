-- =============================================
-- Task.io - Database Setup
-- Jalankan file ini di MySQL Workbench atau CLI
-- mysql -u root -p < database.sql
-- =============================================

CREATE DATABASE IF NOT EXISTS taskio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE taskio;

-- Tabel Kategori
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(50) NOT NULL UNIQUE,
  color VARCHAR(20) NOT NULL DEFAULT 'gray',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Tugas
CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  note TEXT,
  category_slug VARCHAR(50) NOT NULL DEFAULT 'personal',
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  status ENUM('pending', 'done') NOT NULL DEFAULT 'pending',
  due_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_slug) REFERENCES categories(slug) ON UPDATE CASCADE
);

-- Data awal kategori
INSERT INTO categories (name, slug, color) VALUES
  ('Pekerjaan',  'work',     'blue'),
  ('Personal',   'personal', 'purple'),
  ('Mendesak',   'urgent',   'red'),
  ('Ide',        'idea',     'amber')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Data contoh tugas
INSERT INTO tasks (title, note, category_slug, priority, status, due_date) VALUES
  ('Review proposal klien Q3',    'Kirim sebelum EOD',       'work',     'high',   'pending', CURDATE()),
  ('Beli bahan makan siang',      NULL,                      'personal', 'low',    'done',    CURDATE()),
  ('Deploy update fitur baru',    'Staging dulu lalu prod',  'urgent',   'high',   'pending', CURDATE()),
  ('Buat presentasi bulanan',     NULL,                      'work',     'medium', 'pending', DATE_ADD(CURDATE(), INTERVAL 1 DAY)),
  ('Cek notifikasi server',       'Lihat log error kemarin', 'urgent',   'high',   'pending', CURDATE()),
  ('Ide fitur dark mode v2',      NULL,                      'idea',     'low',    'pending', DATE_ADD(CURDATE(), INTERVAL 3 DAY));
