// ===== Mobile Management System — frontend logic =====
'use strict';

const STATUS = {
  Mobile:       { color: 'var(--st-mobile)',   glow: 'rgba(20,184,166,.18)' },
  Hospital:     { color: 'var(--st-hospital)', glow: 'rgba(56,189,248,.18)' },
  Leave:        { color: 'var(--st-leave)',    glow: 'rgba(239,68,68,.18)' },
  'Duty Leave': { color: 'var(--st-duty)',     glow: 'rgba(22,163,74,.18)' },
  'Short Leave':{ color: 'var(--st-short)',    glow: 'rgba(245,158,11,.18)' },
};
const OFFICER = {
  Kalpani:         'var(--of-kalpani)',
  Mathungan:       'var(--of-mathungan)',
  'Kalpani/Mathu': 'var(--of-both)',
};
const STATUS_LIST = Object.keys(STATUS);
const OFFICER_LIST = Object.keys(OFFICER);
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const state = {
  month: null,          // 'YYYY-MM'
  records: [],          // for current month
  byDay: new Map(),     // 'YYYY-MM-DD' -> record
  summary: {},
  form: { status: 'Mobile', officer: null },
};

const $ = (id) => document.getElementById(id);
const api = (path, opts) => fetch(path, opts).then(async (r) => {
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed');
  return data;
});
const pad = (n) => String(n).padStart(2, '0');
const todayMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

// ---------- data ----------
async function load() {
  const [{ records }, { summary }] = await Promise.all([
    api(`/api/records?month=${state.month}`),
    api(`/api/summary?month=${state.month}`),
  ]);
  state.records = records;
  state.summary = summary;
  state.byDay = new Map(records.map((r) => [r.day, r]));
  renderAll();
}

// ---------- renderers ----------
function renderAll() {
  const [y, m] = state.month.split('-').map(Number);
  $('monthLabel').textContent = `${MONTHS[m - 1]} ${y}`;
  renderStats();
  renderCalendar(y, m);
  renderLegend();
  renderOfficerBars();
  renderStatusBars();
  renderTable();
}

function renderStats() {
  const s = state.summary;
  const cards = [
    { k: 'Mobile days (total)', v: s.mobileTotal, color: 'var(--st-mobile)', glow: 'rgba(20,184,166,.16)' },
    { k: 'Kalpani mobile',      v: s.kalpaniMobile, color: 'var(--of-kalpani)', glow: 'rgba(74,222,128,.16)' },
    { k: 'Mathungan mobile',    v: s.mathunganMobile, color: 'var(--of-mathungan)', glow: 'rgba(251,191,36,.16)' },
    { k: 'Both officers',       v: s.bothMobile, color: 'var(--of-both)', glow: 'rgba(192,132,252,.16)' },
    { k: 'Hospital days',       v: s.hospital, color: 'var(--st-hospital)', glow: 'rgba(56,189,248,.16)' },
    { k: 'Leave days',          v: s.leave, color: 'var(--st-leave)', glow: 'rgba(239,68,68,.16)' },
  ];
  $('stats').innerHTML = cards.map((c) => `
    <div class="card stat reveal" style="--glow:${c.glow}">
      <div class="k"><span class="dot" style="background:${c.color}"></span>${c.k}</div>
      <div class="v">${c.v ?? 0}</div>
    </div>`).join('');
}

function renderCalendar(y, m) {
  const first = new Date(y, m - 1, 1);
  const startDow = (first.getDay() + 6) % 7; // Monday = 0
  const days = new Date(y, m, 0).getDate();
  const today = todayISO();
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += `<div class="cell empty"></div>`;
  for (let d = 1; d <= days; d++) {
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const rec = state.byDay.get(iso);
    const isToday = iso === today ? ' today' : '';
    if (rec) {
      const st = STATUS[rec.status] || { color: 'var(--muted)' };
      const who = rec.officer ? `<span class="who" title="${rec.officer}" style="background:${OFFICER[rec.officer] || 'var(--muted)'}"></span>` : '';
      cells += `
        <button class="cell has${isToday}" data-day="${iso}">
          <span class="num">${d}</span>${who}
          <span class="tag" style="background:${st.color}">${rec.status}</span>
        </button>`;
    } else {
      cells += `<button class="cell${isToday}" data-day="${iso}"><span class="num">${d}</span></button>`;
    }
  }
  $('calendar').innerHTML = cells;
  $('calendar').querySelectorAll('.cell[data-day]').forEach((el) =>
    el.addEventListener('click', () => openDrawer(el.dataset.day)));
}

function renderLegend() {
  $('legend').innerHTML = STATUS_LIST.map((s) =>
    `<span class="li"><span class="sw" style="background:${STATUS[s].color}"></span>${s}</span>`
  ).join('') + `<span class="li"><span class="sw" style="background:transparent;border:1px solid var(--border-strong)"></span>officer dot ↗</span>`;
}

function bar(label, value, max, color) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return `<div class="bar-row">
    <span style="color:var(--muted)">${label}</span>
    <span class="bar-track"><span class="bar-fill" style="width:${pct}%;background:${color}"></span></span>
    <span class="mono" style="text-align:right">${value}</span>
  </div>`;
}

function renderOfficerBars() {
  const s = state.summary;
  const vals = [
    ['Kalpani', s.kalpaniMobile, 'var(--of-kalpani)'],
    ['Mathungan', s.mathunganMobile, 'var(--of-mathungan)'],
    ['Both', s.bothMobile, 'var(--of-both)'],
  ];
  const max = Math.max(1, ...vals.map((v) => v[1] || 0));
  $('officerBars').innerHTML = vals.map(([l, v, c]) => bar(l, v || 0, max, c)).join('');
}

function renderStatusBars() {
  const s = state.summary;
  const vals = [
    ['Mobile', s.mobileTotal, STATUS.Mobile.color],
    ['Hospital', s.hospital, STATUS.Hospital.color],
    ['Leave', s.leave, STATUS.Leave.color],
    ['Duty Leave', s.dutyLeave, STATUS['Duty Leave'].color],
    ['Short Leave', s.shortLeave, STATUS['Short Leave'].color],
  ];
  const max = Math.max(1, ...vals.map((v) => v[1] || 0));
  $('statusBars').innerHTML = vals.map(([l, v, c]) => bar(l, v || 0, max, c)).join('');
}

function pill(text, color) {
  return `<span class="pill" style="background:${color}22;color:${color}"><span class="pdot" style="background:${color}"></span>${text}</span>`;
}

function renderTable() {
  const rows = state.records;
  if (!rows.length) {
    $('tableBody').innerHTML = `<tr class="empty-row"><td colspan="6">No entries yet for this month. Click a day or “Add entry”.</td></tr>`;
    return;
  }
  $('tableBody').innerHTML = rows.map((r) => {
    const st = STATUS[r.status] || { color: 'var(--muted)' };
    const d = new Date(r.day + 'T00:00:00');
    const dateTxt = `${pad(d.getDate())} ${MONTHS[d.getMonth()].slice(0,3)}`;
    return `<tr>
      <td class="mono">${dateTxt}</td>
      <td>${pill(r.status, st.color)}</td>
      <td>${r.officer ? pill(r.officer, OFFICER[r.officer] || 'var(--muted)') : '<span style="color:var(--muted-2)">—</span>'}</td>
      <td>${r.place || '<span style="color:var(--muted-2)">—</span>'}</td>
      <td>${r.area || '<span style="color:var(--muted-2)">—</span>'}</td>
      <td class="actions">
        <button class="icon-btn edit" data-day="${r.day}" aria-label="Edit">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
        <button class="icon-btn del" data-id="${r.id}" aria-label="Delete">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
        </button>
      </td>
    </tr>`;
  }).join('');
  $('tableBody').querySelectorAll('.edit').forEach((b) => b.addEventListener('click', () => openDrawer(b.dataset.day)));
  $('tableBody').querySelectorAll('.del').forEach((b) => b.addEventListener('click', () => removeRecord(Number(b.dataset.id))));
}

// ---------- drawer ----------
function buildSegs() {
  $('statusSeg').innerHTML = STATUS_LIST.map((s) =>
    `<button type="button" data-v="${s}" style="--c:${STATUS[s].color}">${s}</button>`).join('');
  $('officerSeg').innerHTML = OFFICER_LIST.map((o) =>
    `<button type="button" data-v="${o}" style="--c:${OFFICER[o]}">${o}</button>`).join('');

  $('statusSeg').querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => { state.form.status = b.dataset.v; syncSegs(); }));
  $('officerSeg').querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      state.form.officer = state.form.officer === b.dataset.v ? null : b.dataset.v;
      syncSegs();
    }));
}

function syncSegs() {
  $('statusSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.v === state.form.status;
    b.setAttribute('aria-pressed', on);
    b.style.background = on ? STATUS[b.dataset.v].color : '';
    b.style.borderColor = on ? 'transparent' : '';
  });
  $('officerSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.v === state.form.officer;
    b.setAttribute('aria-pressed', on);
    b.style.background = on ? OFFICER[b.dataset.v] : '';
    b.style.borderColor = on ? 'transparent' : '';
  });
  // officer only relevant for Mobile / Hospital
  const needsOfficer = state.form.status === 'Mobile' || state.form.status === 'Hospital';
  $('officerField').style.opacity = needsOfficer ? '1' : '.5';
}

function openDrawer(day) {
  const rec = state.byDay.get(day);
  state.form.status = rec?.status || 'Mobile';
  state.form.officer = rec?.officer || null;
  $('fId').value = rec?.id || '';
  $('fDay').value = day;
  $('fPlace').value = rec?.place || '';
  $('fArea').value = rec?.area || '';
  const d = new Date(day + 'T00:00:00');
  $('drawerTitle').textContent = rec ? 'Edit entry' : 'Add entry';
  $('drawerDate').textContent = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('deleteBtn').style.display = rec ? '' : 'none';
  syncSegs();
  $('scrim').classList.add('open');
  $('drawer').classList.add('open');
  setTimeout(() => $('fPlace').focus(), 320);
}

function closeDrawer() {
  $('scrim').classList.remove('open');
  $('drawer').classList.remove('open');
}

async function saveRecord(e) {
  e.preventDefault();
  const id = $('fId').value;
  const payload = {
    day: $('fDay').value,
    status: state.form.status,
    officer: state.form.officer,
    place: $('fPlace').value,
    area: $('fArea').value,
  };
  try {
    if (id) {
      await api(`/api/records/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    } else {
      await api('/api/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }
    closeDrawer();
    await load();
    toast('Saved');
  } catch (err) {
    toast(err.message, true);
  }
}

async function removeRecord(id) {
  if (!confirm('Delete this entry?')) return;
  try {
    await api(`/api/records/${id}`, { method: 'DELETE' });
    closeDrawer();
    await load();
    toast('Deleted');
  } catch (err) {
    toast(err.message, true);
  }
}

// ---------- toast ----------
let toastT;
function toast(msg, isErr = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.className = 'toast'), 2400);
}

// ---------- month nav ----------
function shiftMonth(delta) {
  let [y, m] = state.month.split('-').map(Number);
  m += delta;
  if (m < 1) { m = 12; y--; }
  if (m > 12) { m = 1; y++; }
  state.month = `${y}-${pad(m)}`;
  load();
}

// ---------- init ----------
function init() {
  state.month = todayMonth();
  buildSegs();
  $('prevMonth').addEventListener('click', () => shiftMonth(-1));
  $('nextMonth').addEventListener('click', () => shiftMonth(1));
  $('addBtn').addEventListener('click', () => openDrawer(todayISO().startsWith(state.month) ? todayISO() : `${state.month}-01`));
  $('closeDrawer').addEventListener('click', closeDrawer);
  $('cancelBtn').addEventListener('click', closeDrawer);
  $('scrim').addEventListener('click', closeDrawer);
  $('deleteBtn').addEventListener('click', () => { const id = Number($('fId').value); if (id) removeRecord(id); });
  $('entryForm').addEventListener('submit', saveRecord);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  load().catch((err) => toast('Could not load data: ' + err.message, true));
}

document.addEventListener('DOMContentLoaded', init);
