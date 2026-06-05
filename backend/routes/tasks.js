const express = require('express');
const router  = express.Router();
const { pool } = require('../db');

// ── Helpers ──────────────────────────────────────────────────────────────────
function ok(res, data, status = 200) {
  res.status(status).json({ success: true, data });
}
function fail(res, message, status = 400) {
  res.status(status).json({ success: false, message });
}

// ── GET /api/tasks ────────────────────────────────────────────────────────────
// Query params: ?status=pending|done  ?category=work  ?sort=newest|oldest|alpha
// ?search=keyword  ?priority=high|medium|low  ?today=1
router.get('/', async (req, res) => {
  try {
    const { status, category, sort, search, priority, today } = req.query;

    let sql = `
      SELECT t.*, c.name AS category_name, c.color AS category_color
      FROM tasks t
      JOIN categories c ON c.slug = t.category_slug
      WHERE 1=1
    `;
    const params = [];

    if (status)   { sql += ' AND t.status = ?';        params.push(status); }
    if (category) { sql += ' AND t.category_slug = ?'; params.push(category); }
    if (priority) { sql += ' AND t.priority = ?';      params.push(priority); }
    if (today === '1') { sql += ' AND t.due_date = CURDATE()'; }
    if (search)   {
      sql += ' AND t.title LIKE ?';
      params.push(`%${search}%`);
    }

    const orderMap = {
      oldest: 'ORDER BY t.created_at ASC',
      alpha:  'ORDER BY t.title ASC',
      newest: 'ORDER BY t.created_at DESC',
    };
    sql += ' ' + (orderMap[sort] || orderMap.newest);

    const [rows] = await pool.query(sql, params);
    ok(res, rows);
  } catch (err) {
    console.error(err);
    fail(res, 'Gagal mengambil data tugas', 500);
  }
});

// ── GET /api/tasks/stats ──────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [[totals]] = await pool.query(`
      SELECT
        COUNT(*)                                        AS total,
        SUM(status = 'done')                            AS done,
        SUM(status = 'pending')                         AS active,
        SUM(priority = 'high' AND status = 'pending')   AS urgent,
        SUM(due_date = CURDATE() AND status = 'pending') AS today_pending
      FROM tasks
    `);
    ok(res, totals);
  } catch (err) {
    fail(res, 'Gagal mengambil statistik', 500);
  }
});

// ── GET /api/tasks/:id ────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color
       FROM tasks t JOIN categories c ON c.slug = t.category_slug
       WHERE t.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return fail(res, 'Tugas tidak ditemukan', 404);
    ok(res, rows[0]);
  } catch (err) {
    fail(res, 'Gagal mengambil tugas', 500);
  }
});

// ── POST /api/tasks ───────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { title, note, category_slug, priority, due_date } = req.body;
    if (!title || !title.trim()) return fail(res, 'Nama tugas wajib diisi');

    const [result] = await pool.query(
      `INSERT INTO tasks (title, note, category_slug, priority, due_date)
       VALUES (?, ?, ?, ?, ?)`,
      [
        title.trim(),
        note || null,
        category_slug || 'personal',
        priority      || 'medium',
        due_date      || null,
      ]
    );

    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color
       FROM tasks t JOIN categories c ON c.slug = t.category_slug
       WHERE t.id = ?`,
      [result.insertId]
    );
    ok(res, rows[0], 201);
  } catch (err) {
    console.error(err);
    fail(res, 'Gagal menambah tugas', 500);
  }
});

// ── PUT /api/tasks/:id ────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const { title, note, category_slug, priority, status, due_date } = req.body;
    if (!title || !title.trim()) return fail(res, 'Nama tugas wajib diisi');

    const [result] = await pool.query(
      `UPDATE tasks
       SET title = ?, note = ?, category_slug = ?, priority = ?, status = ?, due_date = ?
       WHERE id = ?`,
      [
        title.trim(),
        note          || null,
        category_slug || 'personal',
        priority      || 'medium',
        status        || 'pending',
        due_date      || null,
        req.params.id,
      ]
    );
    if (!result.affectedRows) return fail(res, 'Tugas tidak ditemukan', 404);

    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color AS category_color
       FROM tasks t JOIN categories c ON c.slug = t.category_slug
       WHERE t.id = ?`,
      [req.params.id]
    );
    ok(res, rows[0]);
  } catch (err) {
    fail(res, 'Gagal memperbarui tugas', 500);
  }
});

// ── PATCH /api/tasks/:id/toggle ───────────────────────────────────────────────
router.patch('/:id/toggle', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT status FROM tasks WHERE id = ?', [req.params.id]);
    if (!rows.length) return fail(res, 'Tugas tidak ditemukan', 404);

    const newStatus = rows[0].status === 'done' ? 'pending' : 'done';
    await pool.query('UPDATE tasks SET status = ? WHERE id = ?', [newStatus, req.params.id]);
    ok(res, { id: parseInt(req.params.id), status: newStatus });
  } catch (err) {
    fail(res, 'Gagal mengubah status', 500);
  }
});

// ── DELETE /api/tasks/:id ─────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return fail(res, 'Tugas tidak ditemukan', 404);
    ok(res, { id: parseInt(req.params.id) });
  } catch (err) {
    fail(res, 'Gagal menghapus tugas', 500);
  }
});

module.exports = router;
