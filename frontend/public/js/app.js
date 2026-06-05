/* ── Config ──────────────────────────────────────────────────────────────── */
const API = '/api';

/* ── State ───────────────────────────────────────────────────────────────── */
const state = {
  tasks:       [],
  stats:       { total: 0, done: 0, active: 0, urgent: 0, today_pending: 0 },
  view:        'all',   // all | today | done | category
  categoryFilter: null, // work | personal | urgent | idea
  sort:        'newest',
  search:      '',
  editingId:   null,
  loading:     false,
};

/* ── API Calls ───────────────────────────────────────────────────────────── */
async function apiFetch(path, opts = {}) {
  const res  = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Terjadi kesalahan');
  return json.data;
}

async function fetchStats() {
  state.stats = await apiFetch('/tasks/stats');
}

async function fetchTasks() {
  const params = new URLSearchParams();
  if (state.sort)   params.set('sort', state.sort);
  if (state.search) params.set('search', state.search);
  if (state.view === 'today') params.set('today', '1');
  if (state.view === 'done')  params.set('status', 'done');
  if (state.view === 'category' && state.categoryFilter)
    params.set('category', state.categoryFilter);
  state.tasks = await apiFetch('/tasks?' + params.toString());
}

async function refresh() {
  state.loading = true;
  renderSkeleton();
  try {
    await Promise.all([fetchStats(), fetchTasks()]);
    renderStats();
    renderTasks();
    renderBadges();
  } catch (e) {
    toast('Gagal memuat data: ' + e.message, 'error');
  } finally {
    state.loading = false;
  }
}

/* ── Render ──────────────────────────────────────────────────────────────── */
const COLOR_MAP = {
  blue:   'tag-blue',
  purple: 'tag-purple',
  red:    'tag-red',
  amber:  'tag-amber',
  gray:   'tag-gray',
};

function renderStats() {
  const { total, done, active, urgent } = state.stats;
  qs('#s-total').textContent  = total;
  qs('#s-active').textContent = active;
  qs('#s-done').textContent   = done;
  qs('#s-urgent').textContent = urgent;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  qs('#s-progress').style.width = pct + '%';
  qs('#s-pct').textContent = pct + '%';
}

function renderBadges() {
  qs('#badge-all').textContent   = state.stats.active || 0;
  qs('#badge-today').textContent = state.stats.today_pending || 0;
  qs('#badge-done').textContent  = state.stats.done  || 0;
}

function renderSkeleton() {
  qs('#task-list').innerHTML = [1,2,3,4].map(() =>
    `<div class="skeleton skel-row"></div>`).join('');
}

function fmt(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function renderTasks() {
  const list  = qs('#task-list');
  const count = qs('#result-count');
  count.textContent = `${state.tasks.length} tugas`;

  if (!state.tasks.length) {
    list.innerHTML = `
      <div class="empty-state">
        ${ICONS.inbox}
        <p>Tidak ada tugas di sini.<br>Tambahkan tugas pertama Anda!</p>
      </div>`;
    return;
  }

  list.innerHTML = state.tasks.map(t => {
    const tagCls  = COLOR_MAP[t.category_color] || 'tag-gray';
    const pDot    = `p-${t.priority}`;
    const isDone  = t.status === 'done';
    return `
    <div class="task-card${isDone ? ' done' : ''}" data-id="${t.id}">
      <div class="checkbox${isDone ? ' checked' : ''}"
           onclick="toggleTask(${t.id})" title="Tandai selesai/batal"></div>
      <div class="task-body">
        <div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">
          <span class="tag ${tagCls}">${esc(t.category_name)}</span>
          <span class="priority-dot ${pDot}" title="Prioritas ${t.priority}"></span>
          ${t.due_date ? `<span class="meta-item">${ICONS.cal}${fmt(t.due_date)}</span>` : ''}
          ${t.note ? `<span class="meta-item">${ICONS.note}</span>` : ''}
        </div>
        ${t.note ? `<div class="task-note">${esc(t.note)}</div>` : ''}
      </div>
      <div class="task-actions">
        <button class="act-btn" onclick="openEdit(${t.id})" title="Edit">${ICONS.edit}</button>
        <button class="act-btn del" onclick="confirmDelete(${t.id})" title="Hapus">${ICONS.trash}</button>
      </div>
    </div>`;
  }).join('');
}

/* ── Nav ─────────────────────────────────────────────────────────────────── */
function setView(view, catSlug, label) {
  state.view           = view;
  state.categoryFilter = catSlug || null;
  qs('#topbar-title').textContent = label;
  qsa('.nav-btn').forEach(b => b.classList.remove('active'));
  qs(`[data-view="${view}${catSlug ? '-'+catSlug : ''}"]`)?.classList.add('active');
  refresh();
}

function setSort(sort, el) {
  state.sort = sort;
  qsa('.sort-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  refresh();
}

let searchTimer;
function onSearch(val) {
  state.search = val.trim();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(refresh, 350);
}

/* ── Toggle Task ─────────────────────────────────────────────────────────── */
async function toggleTask(id) {
  try {
    const data = await apiFetch(`/tasks/${id}/toggle`, { method: 'PATCH' });
    toast(data.status === 'done' ? 'Tugas ditandai selesai ✓' : 'Tugas diaktifkan kembali');
    refresh();
  } catch (e) {
    toast('Gagal mengubah status', 'error');
  }
}

/* ── Modal ───────────────────────────────────────────────────────────────── */
function openAdd() {
  state.editingId = null;
  qs('#modal-title').textContent = 'Tambah Tugas';
  qs('#form-title').value    = '';
  qs('#form-note').value     = '';
  qs('#form-cat').value      = 'personal';
  qs('#form-priority').value = 'medium';
  qs('#form-status').value   = 'pending';
  qs('#form-date').value     = todayStr();
  qs('#status-group').style.display = 'none';
  openModal();
}

async function openEdit(id) {
  try {
    const t = await apiFetch(`/tasks/${id}`);
    state.editingId = id;
    qs('#modal-title').textContent = 'Edit Tugas';
    qs('#form-title').value    = t.title;
    qs('#form-note').value     = t.note || '';
    qs('#form-cat').value      = t.category_slug;
    qs('#form-priority').value = t.priority;
    qs('#form-status').value   = t.status;
    qs('#form-date').value     = t.due_date ? t.due_date.slice(0, 10) : '';
    qs('#status-group').style.display = 'block';
    openModal();
  } catch (e) {
    toast('Gagal memuat tugas', 'error');
  }
}

function openModal() { qs('#modal-overlay').classList.add('open'); qs('#form-title').focus(); }
function closeModal() { qs('#modal-overlay').classList.remove('open'); }

async function submitForm() {
  const title = qs('#form-title').value.trim();
  if (!title) { qs('#form-title').focus(); toast('Nama tugas wajib diisi', 'error'); return; }

  const body = {
    title,
    note:          qs('#form-note').value.trim() || null,
    category_slug: qs('#form-cat').value,
    priority:      qs('#form-priority').value,
    status:        qs('#form-status').value,
    due_date:      qs('#form-date').value || null,
  };

  try {
    if (state.editingId) {
      await apiFetch(`/tasks/${state.editingId}`, { method: 'PUT', body: JSON.stringify(body) });
      toast('Tugas berhasil diperbarui');
    } else {
      await apiFetch('/tasks', { method: 'POST', body: JSON.stringify(body) });
      toast('Tugas baru ditambahkan');
    }
    closeModal();
    refresh();
  } catch (e) {
    toast('Gagal menyimpan: ' + e.message, 'error');
  }
}

/* ── Delete ──────────────────────────────────────────────────────────────── */
function confirmDelete(id) {
  qs('#confirm-overlay').classList.add('open');
  qs('#confirm-ok').onclick = async () => {
    qs('#confirm-overlay').classList.remove('open');
    try {
      await apiFetch(`/tasks/${id}`, { method: 'DELETE' });
      toast('Tugas dihapus');
      refresh();
    } catch (e) {
      toast('Gagal menghapus', 'error');
    }
  };
}
function closeConfirm() { qs('#confirm-overlay').classList.remove('open'); }

/* ── Toast ───────────────────────────────────────────────────────────────── */
function toast(msg, type = 'success') {
  const wrap = qs('#toast-container');
  const el   = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${type === 'success' ? ICONS.check : ICONS.warn}</span>${esc(msg)}`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.classList.add('hide');
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

/* ── Utils ───────────────────────────────────────────────────────────────── */
const qs  = s => document.querySelector(s);
const qsa = s => document.querySelectorAll(s);
function esc(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

/* ── Icons (inline SVG) ──────────────────────────────────────────────────── */
const ICONS = {
  inbox: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9h18M3 9l2-6h14l2 6M3 9v9a2 2 0 002 2h14a2 2 0 002-2V9M9 13h6"/></svg>`,
  edit:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
  plus:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
  warn:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  cal:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  note:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  search:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
};

/* ── Init ────────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  refresh();

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeConfirm(); }
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey &&
        document.activeElement.tagName === 'BODY') openAdd();
  });

  // Close modal on overlay click
  qs('#modal-overlay').addEventListener('click', e => {
    if (e.target === qs('#modal-overlay')) closeModal();
  });
  qs('#confirm-overlay').addEventListener('click', e => {
    if (e.target === qs('#confirm-overlay')) closeConfirm();
  });
});
