// ===== Mobile Management System — frontend logic =====
'use strict';

const STATUS = {
  Mobile:       { color: 'var(--st-mobile)' },
  Hospital:     { color: 'var(--st-hospital)' },
  Leave:        { color: 'var(--st-leave)' },
  'Duty Leave': { color: 'var(--st-duty)' },
  'Short Leave':{ color: 'var(--st-short)' },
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
  view: 'tracker',
  // daily tracker
  month: null,
  records: [],
  byDay: new Map(),
  summary: {},
  places: [],
  form: { status: 'Mobile', officer: null },
  // lab report
  labMonth: null,
  lab: { rows: [], totals: {}, venues: [], months: [] },
};

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const todayMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const api = (path, opts) => fetch(path, opts).then(async (r) => {
  if (r.status === 401) {            // session expired or signed out elsewhere
    location.href = '/login';
    throw new Error('Signed out.');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed');
  return data;
});

async function logout() {
  try { await fetch('/api/login', { method: 'DELETE' }); } catch (e) { /* sign out anyway */ }
  location.href = '/login';
}

const ICON_EDIT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_DEL  = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';

// ================= reusable search combobox =================
function makeCombo({ inputId, listId, getItems, onPick }) {
  const input = $(inputId);
  const box = $(listId);
  let index = -1;

  const matches = () => {
    const q = input.value.trim().toLowerCase();
    const all = getItems();
    if (!q) return all.slice(0, 8);
    const starts = [], has = [];
    for (const it of all) {
      const n = it.label.toLowerCase();
      if (n.startsWith(q)) starts.push(it);
      else if (n.includes(q)) has.push(it);
    }
    return starts.concat(has).slice(0, 8);
  };

  const render = (open) => {
    const items = open ? matches() : [];
    if (!open || !items.length) {
      box.classList.remove('open');
      box.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      index = -1;
      return;
    }
    if (index >= items.length) index = items.length - 1;
    box.innerHTML = items.map((it, i) => `
      <li role="option" aria-selected="${i === index}" class="${i === index ? 'active' : ''}" data-i="${i}">
        <span class="pl">${esc(it.label)}</span>
        <span class="ct">${it.uses}&times;</span>
      </li>`).join('');

    const r = input.getBoundingClientRect();
    box.classList.toggle('up', window.innerHeight - r.bottom < 260);
    box.classList.add('open');
    input.setAttribute('aria-expanded', 'true');

    box.querySelectorAll('li').forEach((li) => {
      // mousedown, so the input's blur does not close the list before the click
      li.addEventListener('mousedown', (e) => { e.preventDefault(); choose(items[Number(li.dataset.i)]); });
    });
    const active = box.querySelector('li.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  };

  const choose = (it) => {
    if (!it) return;
    input.value = it.label;
    if (onPick) onPick(it);
    render(false);
    input.focus();
  };

  input.addEventListener('focus', () => { index = -1; render(true); });
  input.addEventListener('input', () => { index = -1; render(true); });
  input.addEventListener('blur', () => setTimeout(() => render(false), 120));
  input.addEventListener('keydown', (e) => {
    const open = box.classList.contains('open');
    const items = matches();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { index = 0; render(true); return; }
      index = Math.min(index + 1, items.length - 1); render(true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return;
      index = Math.max(index - 1, -1); render(true);
    } else if (e.key === 'Enter') {
      if (open && index >= 0) { e.preventDefault(); choose(items[index]); }
    } else if (e.key === 'Escape') {
      if (open) { e.stopPropagation(); render(false); }
    }
  });

  return { close: () => render(false) };
}

// ================= daily tracker =================
async function load() {
  const [{ records }, { summary }, { places }] = await Promise.all([
    api(`/api/records?month=${state.month}`),
    api(`/api/summary?month=${state.month}`),
    api('/api/places'),
  ]);
  state.records = records;
  state.summary = summary;
  state.places = places;
  state.byDay = new Map(records.map((r) => [r.day, r]));
  renderAll();
}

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
    { k: 'Mobile days (total)', v: s.mobileTotal,     color: 'var(--st-mobile)',    glow: 'rgba(20,184,166,.16)' },
    { k: 'Kalpani mobile',      v: s.kalpaniMobile,   color: 'var(--of-kalpani)',   glow: 'rgba(74,222,128,.16)' },
    { k: 'Mathungan mobile',    v: s.mathunganMobile, color: 'var(--of-mathungan)', glow: 'rgba(251,191,36,.16)' },
    { k: 'Both officers',       v: s.bothMobile,      color: 'var(--of-both)',      glow: 'rgba(192,132,252,.16)' },
    { k: 'Hospital days',       v: s.hospital,        color: 'var(--st-hospital)',  glow: 'rgba(56,189,248,.16)' },
    { k: 'Leave days',          v: s.leave,           color: 'var(--st-leave)',     glow: 'rgba(239,68,68,.16)' },
  ];
  $('stats').innerHTML = cards.map((c) => `
    <div class="card stat reveal" style="--glow:${c.glow}">
      <div class="k"><span class="dot" style="background:${c.color}"></span>${c.k}</div>
      <div class="v">${c.v ?? 0}</div>
    </div>`).join('');
}

function renderCalendar(y, m) {
  const startDow = (new Date(y, m - 1, 1).getDay() + 6) % 7; // Monday = 0
  const days = new Date(y, m, 0).getDate();
  const today = todayISO();
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div class="cell empty"></div>';
  for (let d = 1; d <= days; d++) {
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const rec = state.byDay.get(iso);
    const isToday = iso === today ? ' today' : '';
    if (rec) {
      const st = STATUS[rec.status] || { color: 'var(--muted)' };
      const who = rec.officer
        ? `<span class="who" title="${esc(rec.officer)}" style="background:${OFFICER[rec.officer] || 'var(--muted)'}"></span>`
        : '';
      cells += `<button class="cell has${isToday}" data-day="${iso}">
          <span class="num">${d}</span>${who}
          <span class="tag" style="background:${st.color}">${esc(rec.status)}</span>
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
    `<span class="li"><span class="sw" style="background:${STATUS[s].color}"></span>${s}</span>`).join('')
    + '<span class="li"><span class="sw" style="background:transparent;border:1px solid var(--border-strong)"></span>officer dot ↗</span>';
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

const pill = (text, color) =>
  `<span class="pill" style="background:${color}22;color:${color}"><span class="pdot" style="background:${color}"></span>${esc(text)}</span>`;
const dash = '<span style="color:var(--muted-2)">—</span>';

function renderTable() {
  const rows = state.records;
  if (!rows.length) {
    $('tableBody').innerHTML = '<tr class="empty-row"><td colspan="6">No entries yet for this month. Click a day or “Add entry”.</td></tr>';
    return;
  }
  $('tableBody').innerHTML = rows.map((r) => {
    const st = STATUS[r.status] || { color: 'var(--muted)' };
    const d = new Date(r.day + 'T00:00:00');
    return `<tr>
      <td class="mono">${pad(d.getDate())} ${MONTHS[d.getMonth()].slice(0, 3)}</td>
      <td>${pill(r.status, st.color)}</td>
      <td>${r.officer ? pill(r.officer, OFFICER[r.officer] || 'var(--muted)') : dash}</td>
      <td>${r.place ? esc(r.place) : dash}</td>
      <td>${r.area ? esc(r.area) : dash}</td>
      <td class="actions">
        <button class="icon-btn edit" data-day="${r.day}" aria-label="Edit">${ICON_EDIT}</button>
        <button class="icon-btn del" data-id="${r.id}" aria-label="Delete">${ICON_DEL}</button>
      </td>
    </tr>`;
  }).join('');
  $('tableBody').querySelectorAll('.edit').forEach((b) => b.addEventListener('click', () => openDrawer(b.dataset.day)));
  $('tableBody').querySelectorAll('.del').forEach((b) => b.addEventListener('click', () => removeRecord(Number(b.dataset.id))));
}

// ---------- tracker drawer ----------
function buildSegs() {
  $('statusSeg').innerHTML = STATUS_LIST.map((s) => `<button type="button" data-v="${s}">${s}</button>`).join('');
  $('officerSeg').innerHTML = OFFICER_LIST.map((o) => `<button type="button" data-v="${o}">${o}</button>`).join('');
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
  combos.place.close();
  $('scrim').classList.add('open');
  $('drawer').classList.add('open');
  setTimeout(() => $('fPlace').focus(), 320);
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
    await api(id ? `/api/records/${id}` : '/api/records', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    closeDrawers();
    await load();
    toast('Saved');
  } catch (err) { toast(err.message, true); }
}

async function removeRecord(id) {
  if (!confirm('Delete this entry?')) return;
  try {
    await api(`/api/records/${id}`, { method: 'DELETE' });
    closeDrawers();
    await load();
    toast('Deleted');
  } catch (err) { toast(err.message, true); }
}

// ================= lab report =================
let labPicked = false;

async function loadLab() {
  const data = await api(`/api/lab?month=${state.labMonth}`);
  state.lab = data;
  // first time opening: if this month is empty, jump to the newest month that has data
  if (!labPicked) {
    labPicked = true;
    if (!data.rows.length && data.months.length) {
      state.labMonth = data.months[0];
      return loadLab();
    }
  }
  renderLab();
}

function renderLab() {
  const [y, m] = state.labMonth.split('-').map(Number);
  const monthName = MONTHS[m - 1];
  $('labMonthLabel').textContent = `${monthName} ${y}`;

  const { rows, totals } = state.lab;
  const short = monthName.slice(0, 3);

  // ----- summary cards -----
  const dayCount = rows.reduce((a, r) => a + String(r.days).split(',').length, 0);
  const cards = [
    { k: 'Total tests', v: totals.total ?? 0, color: 'var(--accent)',        glow: 'rgba(34,197,94,.16)' },
    { k: 'Patients',    v: totals.patients ?? 0, color: 'var(--st-hospital)',glow: 'rgba(56,189,248,.16)' },
    { k: 'Venues visited', v: rows.length,    color: 'var(--of-both)',       glow: 'rgba(192,132,252,.16)' },
    { k: 'Days worked', v: dayCount,          color: 'var(--of-mathungan)',  glow: 'rgba(251,191,36,.16)' },
  ];
  $('labStats').innerHTML = cards.map((c) => `
    <div class="card stat reveal" style="--glow:${c.glow}">
      <div class="k"><span class="dot" style="background:${c.color}"></span>${c.k}</div>
      <div class="v">${c.v}</div>
    </div>`).join('');

  // ----- pending rows coming from the daily tracker -----
  renderPending(short);

  // ----- the rows table -----
  if (!rows.length) {
    $('labBody').innerHTML = '<tr class="lab-empty"><td colspan="8">No rows yet for this month. Add one, or fill in a day from the tracker above.</td></tr>';
    $('labFoot').innerHTML = '';
    return;
  }

  $('labBody').innerHTML = rows.map((r) => {
    const label = String(r.days).includes(',') ? r.days : `${r.days}-${short}`;
    return `<tr>
      <td class="t-date">${esc(label)}</td>
      <td class="t-venue">${esc(r.venue)}</td>
      <td>${r.patients}</td>
      <td>${r.fbs}</td>
      <td>${r.scho}</td>
      <td>${r.scr}</td>
      <td class="t-total">${r.total}</td>
      <td class="actions">
        <button class="icon-btn edit" data-id="${r.id}" aria-label="Edit row">${ICON_EDIT}</button>
        <button class="icon-btn del" data-id="${r.id}" aria-label="Delete row">${ICON_DEL}</button>
      </td>
    </tr>`;
  }).join('');

  $('labFoot').innerHTML = `<tr>
    <td class="t-label" colspan="2">Total</td>
    <td>${totals.patients}</td>
    <td>${totals.fbs}</td>
    <td>${totals.scho}</td>
    <td>${totals.scr}</td>
    <td class="t-total">${totals.total}</td>
    <td></td>
  </tr>`;

  $('labBody').querySelectorAll('.edit').forEach((b) =>
    b.addEventListener('click', () => openLabDrawer(Number(b.dataset.id))));
  $('labBody').querySelectorAll('.del').forEach((b) =>
    b.addEventListener('click', () => removeLab(Number(b.dataset.id))));
}

// Mobile days from the daily tracker that still need their test numbers.
function renderPending(short) {
  const list = state.lab.pending || [];
  const card = $('pendingCard');
  if (!list.length) { card.hidden = true; $('pendingList').innerHTML = ''; return; }
  card.hidden = false;
  $('pendingList').innerHTML = list.map((p) => `
    <div class="pend">
      <span class="pd mono">${p.dayNum}</span>
      <span class="pv">${esc(p.venue)}</span>
      <button class="btn sm" data-day="${p.dayNum}" data-venue="${esc(p.venue)}">Add numbers</button>
    </div>`).join('');
  $('pendingList').querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () =>
      openLabDrawer(null, { days: b.dataset.day, venue: b.dataset.venue })));
}

function labLiveTotal() {
  const n = (id) => Number($(id).value) || 0;
  $('lTotal').textContent = n('lFbs') + n('lScho') + n('lScr');
}

function openLabDrawer(id, prefill) {
  const row = id ? state.lab.rows.find((r) => r.id === id) : null;
  const [y, m] = state.labMonth.split('-').map(Number);
  $('lId').value = row?.id || '';
  $('lDays').value = row?.days || prefill?.days || '';
  $('lVenue').value = row?.venue || prefill?.venue || '';
  $('lPatients').value = row?.patients ?? 0;
  $('lFbs').value = row?.fbs ?? 0;
  $('lScho').value = row?.scho ?? 0;
  $('lScr').value = row?.scr ?? 0;
  $('labDrawerTitle').textContent = row ? 'Edit row' : 'Add row';
  $('labDrawerSub').textContent = `${MONTHS[m - 1]} ${y}`;
  $('labDeleteBtn').style.display = row ? '' : 'none';
  labLiveTotal();
  combos.venue.close();
  $('scrim').classList.add('open');
  $('labDrawer').classList.add('open');
  setTimeout(() => $(prefill ? 'lPatients' : 'lDays').focus(), 320);
}

async function saveLab(e) {
  e.preventDefault();
  const id = $('lId').value;
  const payload = {
    month: state.labMonth,
    days: $('lDays').value,
    venue: $('lVenue').value,
    patients: $('lPatients').value,
    fbs: $('lFbs').value,
    scho: $('lScho').value,
    scr: $('lScr').value,
  };
  try {
    await api(id ? `/api/lab/${id}` : '/api/lab', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    closeDrawers();
    await loadLab();
    toast('Saved');
  } catch (err) { toast(err.message, true); }
}

async function removeLab(id) {
  if (!confirm('Delete this report row?')) return;
  try {
    await api(`/api/lab/${id}`, { method: 'DELETE' });
    closeDrawers();
    await loadLab();
    toast('Deleted');
  } catch (err) { toast(err.message, true); }
}


// ================= PDF (landscape, laid out like the official sheet) =================
function reportName() {
  const [y, m] = state.labMonth.split('-').map(Number);
  return `Lab-Report-${MONTHS[m - 1]}-${y}.pdf`;
}

// Draws the whole report at one text size. Smaller sizes fit more rows.
function renderPdf(fontSize) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  if (typeof doc.autoTable !== 'function') throw new Error('PDF table plugin did not load.');

  const W = doc.internal.pageSize.getWidth();   // 297mm
  const [y, m] = state.labMonth.split('-').map(Number);
  const monthName = MONTHS[m - 1];
  const short = monthName.slice(0, 3);
  const { rows, totals } = state.lab;

  // --- heading ---
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Mobile Medical Laboratory Service', W / 2, 15, { align: 'center' });
  doc.setFontSize(10);
  doc.text('Lab Service branch-Ministry of Health', W / 2, 21, { align: 'center' });

  // --- year / month tags + TOTAL TEST box (top right) ---
  const bw = 36, bx = W - 14 - bw * 2;
  doc.setDrawColor(127); doc.setLineWidth(0.3);
  doc.setFillColor(0, 176, 240); doc.rect(bx, 9, bw, 7, 'FD');
  doc.setFillColor(255, 192, 0); doc.rect(bx + bw, 9, bw, 7, 'FD');
  doc.setFontSize(9);
  doc.text(String(y), bx + bw / 2, 13.8, { align: 'center' });
  doc.text(monthName, bx + bw * 1.5, 13.8, { align: 'center' });

  doc.setDrawColor(0); doc.setLineWidth(0.7);
  doc.setFillColor(232, 220, 239); doc.rect(bx, 17.5, bw * 2, 13, 'FD');
  doc.setFontSize(8.5);
  doc.text('TOTAL TEST', bx + bw, 22.4, { align: 'center' });
  doc.setFontSize(13);
  doc.text(String(totals.total ?? 0), bx + bw, 28.4, { align: 'center' });

  // --- underlined section label ---
  doc.setFontSize(10.5);
  doc.text('Day Vice Summary', 14, 37);
  doc.setLineWidth(0.4);
  doc.line(14, 38.2, 14 + doc.getTextWidth('Day Vice Summary'), 38.2);

  // --- table ---
  const pad = Math.max(0.5, fontSize * 0.19);
  doc.autoTable({
    startY: 41,
    head: [['Date', 'Venue', 'NO OF PATIENTS', 'FBS/RBS/PPBS/CBS', 'S.CHO.', 'SCr', 'Total Tested /day']],
    body: rows.map((r) => [
      String(r.days).includes(',') ? r.days : `${r.days}-${short}`,
      r.venue, r.patients, r.fbs, r.scho, r.scr, r.total,
    ]),
    foot: [[{ content: 'Total', colSpan: 2 }, totals.patients, totals.fbs, totals.scho, totals.scr, totals.total]],
    theme: 'grid',
    styles: {
      halign: 'center', valign: 'middle', fontSize, cellPadding: pad,
      lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0],
    },
    headStyles: { fillColor: [91, 155, 213], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: Math.max(5, fontSize - 0.5) },
    footStyles: { fillColor: [146, 208, 80], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
    columnStyles: { 0: { cellWidth: 28 }, 1: { cellWidth: 80 } },
    // autoTable's default top/bottom margin is 40mm, which pushed long
    // months onto a second page. Keep a normal print margin instead.
    margin: { left: 14, right: 14, top: 12, bottom: 10 },
  });

  return doc;
}

const pageCount = (doc) =>
  typeof doc.getNumberOfPages === 'function' ? doc.getNumberOfPages() : doc.internal.getNumberOfPages();

// Keep the report on a single page: shrink the text until it fits.
function buildPdf() {
  if (!window.jspdf || !window.jspdf.jsPDF) throw new Error('PDF library did not load.');

  let doc;
  for (const size of [9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5, 4.5, 4]) {
    doc = renderPdf(size);
    if (pageCount(doc) === 1) return doc;
  }
  return doc;   // extremely long month: smallest size, may still run over
}

function downloadPdf() {
  try {
    buildPdf().save(reportName());
    toast('PDF downloaded');
  } catch (err) { toast(err.message, true); }
}

function summaryText() {
  const [y, m] = state.labMonth.split('-').map(Number);
  const { rows, totals } = state.lab;
  return [
    'Mobile Medical Laboratory Service',
    'Lab Service branch-Ministry of Health',
    `${MONTHS[m - 1]} ${y}`,
    '',
    `Venues visited : ${rows.length}`,
    `Patients       : ${totals.patients ?? 0}`,
    `TOTAL TEST     : ${totals.total ?? 0}`,
  ].join('\n');
}

async function shareWhatsApp() {
  let doc;
  try { doc = buildPdf(); } catch (err) { return toast(err.message, true); }

  const name = reportName();
  const text = summaryText();
  const file = new File([doc.output('blob')], name, { type: 'application/pdf' });

  // Phones/tablets: share the PDF itself straight into WhatsApp.
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;   // user cancelled
    }
  }

  // Desktop: WhatsApp cannot take a file through a link, so save it and
  // open the chat with the summary ready — the PDF is then attached by hand.
  doc.save(name);
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  toast('PDF saved — attach it in WhatsApp');
}

// ================= shared UI =================
function closeDrawers() {
  $('scrim').classList.remove('open');
  $('drawer').classList.remove('open');
  $('labDrawer').classList.remove('open');
}

function setView(v, updateHash = true) {
  state.view = v;
  $('viewTracker').hidden = v !== 'tracker';
  $('viewLab').hidden = v !== 'lab';
  $('tabTracker').setAttribute('aria-selected', String(v === 'tracker'));
  $('tabLab').setAttribute('aria-selected', String(v === 'lab'));
  if (updateHash) history.replaceState(null, '', v === 'lab' ? '#lab' : '#tracker');
  if (v === 'lab') loadLab().catch((err) => toast('Could not load report: ' + err.message, true));
}

let toastT;
function toast(msg, isErr = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast noprint show' + (isErr ? ' err' : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.className = 'toast noprint'), 2400);
}

function shiftMonth(key, delta, after) {
  let [y, m] = state[key].split('-').map(Number);
  m += delta;
  if (m < 1) { m = 12; y--; }
  if (m > 12) { m = 1; y++; }
  state[key] = `${y}-${pad(m)}`;
  after();
}

// ================= init =================
const combos = {};

function init() {
  state.month = todayMonth();
  state.labMonth = todayMonth();

  buildSegs();

  combos.place = makeCombo({
    inputId: 'fPlace', listId: 'placeList',
    getItems: () => state.places.map((p) => ({ label: p.place, uses: p.uses, area: p.area })),
    onPick: (it) => { if (it.area && !$('fArea').value.trim()) $('fArea').value = it.area; },
  });

  combos.venue = makeCombo({
    inputId: 'lVenue', listId: 'venueList',
    getItems: () => {
      const seen = new Set();
      const out = [];
      for (const v of state.lab.venues) { seen.add(v.venue.toLowerCase()); out.push({ label: v.venue, uses: v.uses }); }
      for (const p of state.places) if (!seen.has(p.place.toLowerCase())) out.push({ label: p.place, uses: p.uses });
      return out;
    },
  });

  // tabs
  $('tabTracker').addEventListener('click', () => setView('tracker'));
  $('tabLab').addEventListener('click', () => setView('lab'));

  // tracker
  $('prevMonth').addEventListener('click', () => shiftMonth('month', -1, load));
  $('nextMonth').addEventListener('click', () => shiftMonth('month', 1, load));
  $('addBtn').addEventListener('click', () =>
    openDrawer(todayISO().startsWith(state.month) ? todayISO() : `${state.month}-01`));
  $('closeDrawer').addEventListener('click', closeDrawers);
  $('cancelBtn').addEventListener('click', closeDrawers);
  $('deleteBtn').addEventListener('click', () => { const id = Number($('fId').value); if (id) removeRecord(id); });
  $('entryForm').addEventListener('submit', saveRecord);

  // lab
  $('labPrev').addEventListener('click', () => shiftMonth('labMonth', -1, loadLab));
  $('labNext').addEventListener('click', () => shiftMonth('labMonth', 1, loadLab));
  $('addLabBtn').addEventListener('click', () => openLabDrawer(null));
  $('closeLabDrawer').addEventListener('click', closeDrawers);
  $('labCancelBtn').addEventListener('click', closeDrawers);
  $('labDeleteBtn').addEventListener('click', () => { const id = Number($('lId').value); if (id) removeLab(id); });
  $('labForm').addEventListener('submit', saveLab);
  $('pdfBtn').addEventListener('click', downloadPdf);
  $('waBtn').addEventListener('click', shareWhatsApp);
  ['lFbs', 'lScho', 'lScr'].forEach((id) => $(id).addEventListener('input', labLiveTotal));

  // shared
  $('logoutBtn').addEventListener('click', logout);
  $('scrim').addEventListener('click', closeDrawers);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawers(); });

  // deep link: /#lab opens the report directly (handy for bookmarking / printing)
  setView(location.hash === '#lab' ? 'lab' : 'tracker');
  load().catch((err) => toast('Could not load data: ' + err.message, true));
}

document.addEventListener('DOMContentLoaded', init);
