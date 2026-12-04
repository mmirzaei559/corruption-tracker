const els = {
  stats: document.getElementById('stats'),
  coverage: document.getElementById('coverage'),
  q: document.getElementById('q'),
  category: document.getElementById('category'),
  status: document.getElementById('status'),
  sort: document.getElementById('sort'),
  count: document.getElementById('count'),
  reset: document.getElementById('reset'),
  list: document.getElementById('event-list'),
  empty: document.getElementById('empty'),
  methodCopy: document.getElementById('method-copy'),
  disclaimer: document.getElementById('disclaimer'),
  detail: document.getElementById('detail'),
  detailBody: document.getElementById('detail-body'),
  detailClose: document.getElementById('detail-close'),
};

const state = { query: '', category: '', status: '', sort: 'newest', events: [] };

const STATUS_LABEL = {
  documented: 'Documented',
  allegation: 'Allegation',
  investigation: 'Investigation',
  finding: 'Official finding',
};

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
}

function matches(event) {
  if (state.category && event.category !== state.category) return false;
  if (state.status && event.status !== state.status) return false;
  if (!state.query) return true;
  const hay = [
    event.title,
    event.category,
    event.summary,
    (event.actors || []).join(' '),
    (event.sources || []).map((s) => s.name).join(' '),
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(state.query);
}

function sorted(events) {
  const copy = [...events];
  if (state.sort === 'oldest') copy.sort((a, b) => a.date.localeCompare(b.date));
  else if (state.sort === 'title') copy.sort((a, b) => a.title.localeCompare(b.title));
  else copy.sort((a, b) => b.date.localeCompare(a.date));
  return copy;
}

function render() {
  const shown = sorted(state.events.filter(matches));
  els.count.textContent = `${shown.length} ${shown.length === 1 ? 'entry' : 'entries'}`;
  els.empty.hidden = shown.length !== 0;

  els.list.innerHTML = shown
    .map(
      (event, i) => `
      <li class="event" data-index="${state.events.indexOf(event)}" tabindex="0" role="button" aria-label="Open: ${esc(event.title)}">
        <div class="event-top">
          <span class="event-date">${esc(fmtDate(event.date))}</span>
          <span class="event-cat">${esc(event.category)}</span>
          <span class="badge badge-${esc(event.status)}">${esc(STATUS_LABEL[event.status] || event.status)}</span>
        </div>
        <h3>${esc(event.title)}</h3>
        <p class="event-summary">${esc(event.summary)}</p>
        <div class="event-meta">
          ${(event.actors || []).slice(0, 3).map((a) => `<span class="actor">${esc(a)}</span>`).join('')}
          <span class="source-count">${(event.sources || []).length} sources ↗</span>
        </div>
      </li>`
    )
    .join('');

  els.list.querySelectorAll('.event').forEach((node) => {
    const open = () => showDetail(state.events[Number(node.dataset.index)]);
    node.addEventListener('click', open);
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

function showDetail(event) {
  if (!event) return;
  els.detailBody.innerHTML = `
    <div class="meta-row">
      <span class="badge badge-${esc(event.status)}">${esc(STATUS_LABEL[event.status] || event.status)}</span>
      <span class="detail-date">${esc(fmtDate(event.date))}</span>
      <span class="detail-cat">${esc(event.category)}</span>
    </div>
    <h2>${esc(event.title)}</h2>
    <p class="detail-summary">${esc(event.summary)}</p>
    ${event.note ? `<p class="detail-note">${esc(event.note)}</p>` : ''}
    <h4>Actors</h4>
    <div class="detail-actors">${(event.actors || []).map((a) => `<span class="actor">${esc(a)}</span>`).join('')}</div>
    <h4>Sources</h4>
    <ul class="detail-sources">
      ${(event.sources || [])
        .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.name)} ↗</a></li>`)
        .join('')}
    </ul>
  `;
  if (!els.detail.open) els.detail.showModal();
}

function setupFilters(events) {
  const categories = [...new Set(events.map((e) => e.category))].sort();
  const statuses = [...new Set(events.map((e) => e.status))];
  els.category.innerHTML =
    '<option value="">All categories</option>' +
    categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  els.status.innerHTML =
    '<option value="">All statuses</option>' +
    statuses.map((s) => `<option value="${esc(s)}">${esc(STATUS_LABEL[s] || s)}</option>`).join('');
}

function renderStats(data) {
  const sources = data.events.reduce((n, e) => n + (e.sources || []).length, 0);
  const categories = new Set(data.events.map((e) => e.category)).size;
  const cells = [
    [data.events.length, 'curated entries'],
    [categories, 'categories'],
    [sources, 'linked sources'],
    ['2025–26', 'coverage window'],
  ];
  els.stats.innerHTML = cells
    .map(([n, label]) => `<li><span class="stat-num">${esc(n)}</span><span class="stat-label">${esc(label)}</span></li>`)
    .join('');
  els.coverage.textContent = `Coverage starts ${fmtDate(data.meta.coverageStart)} · last updated ${fmtDate(data.meta.updated)} · ${data.events.length} entries, each with source links.`;
  els.methodCopy.textContent = data.meta.methodology;
  els.disclaimer.textContent = data.meta.disclaimer;
}

async function init() {
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.events = data.events;

    const params = new URLSearchParams(location.search);
    const qRaw = params.get('q') || '';
    state.query = qRaw.trim().toLowerCase();
    state.category = params.get('category') || '';
    state.status = params.get('status') || '';
    state.sort = params.get('sort') || 'newest';

    renderStats(data);
    setupFilters(data.events);

    els.q.value = qRaw;
    if ([...els.category.options].some((o) => o.value === state.category)) els.category.value = state.category;
    else state.category = '';
    if ([...els.status.options].some((o) => o.value === state.status)) els.status.value = state.status;
    else state.status = '';
    els.sort.value = state.sort;

    render();
  } catch (error) {
    els.list.innerHTML = '';
    els.empty.hidden = false;
    els.empty.textContent = `Could not load the dataset (${error.message}). If you opened the file directly, serve the folder over HTTP instead.`;
  }
}

els.q.addEventListener('input', (e) => {
  state.query = e.target.value.trim().toLowerCase();
  render();
});
els.category.addEventListener('change', (e) => {
  state.category = e.target.value;
  render();
});
els.status.addEventListener('change', (e) => {
  state.status = e.target.value;
  render();
});
els.sort.addEventListener('change', (e) => {
  state.sort = e.target.value;
  render();
});
els.reset.addEventListener('click', () => {
  state.query = '';
  state.category = '';
  state.status = '';
  state.sort = 'newest';
  els.q.value = '';
  els.category.value = '';
  els.status.value = '';
  els.sort.value = 'newest';
  render();
});
els.detailClose.addEventListener('click', () => els.detail.close());
els.detail.addEventListener('click', (e) => {
  if (e.target === els.detail) els.detail.close();
});

init();
