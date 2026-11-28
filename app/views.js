// DealBeacon — page renderers. All deals come from data.js (verified, sourced).
import { CHECKED_LABEL, SALE_ENDS, STORES, VERDICTS, filters, discountOf, savingOf, pctOf, money } from './data.js';
import { barChart, hbarChart } from './charts.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function catName(categories, id) {
  const c = categories.find((x) => x.id === id);
  return c ? c.name : id;
}

function verdictChip(d) {
  return `<span class="verdict ${d.verdict}">${VERDICTS[d.verdict].label}</span>`;
}

function dealCard(d, categories, rank) {
  return `<a class="deal" href="#/deal/${d.id}">
    <span class="deal-top"><span class="store-chip">${esc(d.store)}</span><span class="cat">${esc(catName(categories, d.category))}</span></span>
    <h3>${rank ? `<span class="rank">#${rank}</span> ` : ''}${esc(d.title)}</h3>
    <div class="price-row"><span class="price-now">${money(d.price)}</span><span class="price-was">${money(d.was)}</span><span class="off-badge">−${pctOf(d)}%</span></div>
    <div class="save-line">Save ${money(savingOf(d))}</div>
    ${verdictChip(d)}
    <p class="note">${esc(d.note)}</p>
    <div class="deal-meta">
      <span class="src">Checked ${esc(CHECKED_LABEL)} · ${esc(d.source)}</span>
      <span class="deal-link">View at ${esc(d.store)} ↗</span>
    </div>
  </a>`;
}

function heroStats(list) {
  const totalSave = list.reduce((s, d) => s + savingOf(d), 0);
  const avgOff = Math.round(list.reduce((s, d) => s + pctOf(d), 0) / list.length);
  const newLows = list.filter((d) => d.verdict === 'new-low').length;
  return { totalSave, avgOff, newLows };
}

function sortList(list) {
  const arr = [...list];
  if (filters.sort === 'discount') arr.sort((a, b) => discountOf(b) - discountOf(a));
  if (filters.sort === 'saving') arr.sort((a, b) => savingOf(b) - savingOf(a));
  if (filters.sort === 'price-asc') arr.sort((a, b) => a.price - b.price);
  if (filters.sort === 'price-desc') arr.sort((a, b) => b.price - a.price);
  return arr;
}

function applyFilters(list, categoryId) {
  const q = filters.q.trim().toLowerCase();
  return list.filter((d) => {
    if (categoryId && d.category !== categoryId) return false;
    if (filters.store !== 'All stores' && d.store !== filters.store) return false;
    if (filters.verdict !== 'all' && d.verdict !== filters.verdict) return false;
    if (pctOf(d) < filters.minOff) return false;
    if (q && !(d.title + ' ' + d.store + ' ' + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
}

// ---------------- Shared list section (home + category) ----------------
function listSection(el, list, categories, categoryId) {
  const filtered = sortList(applyFilters(list, categoryId));
  const grid = document.getElementById('deal-grid');
  const count = document.getElementById('result-count');
  if (!grid) return;
  grid.innerHTML = filtered.length
    ? filtered.map((d) => dealCard(d, categories)).join('')
    : `<div class="empty"><b>No deals match those filters.</b><br>Try widening the discount, clearing the search, or picking another store.</div>`;
  if (count) count.textContent = `Showing ${filtered.length} of ${list.length} deals · checked ${CHECKED_LABEL}`;
}

function filtersHtml(categories, categoryId) {
  const cats = [{ id: '', name: 'All categories' }, ...categories];
  return `<div class="filters">
    <div class="filters-row">
      <input type="search" id="f-q" placeholder="Search deals — try “AirPods”, “OLED”, “Dyson”…" aria-label="Search deals">
      <label>Store <select id="f-store" aria-label="Filter by store">
        <option>All stores</option>${STORES.map((s) => `<option>${s}</option>`).join('')}
      </select></label>
      <label>Min. discount <select id="f-minoff" aria-label="Minimum discount">
        <option value="0">Any</option><option value="20">20%+</option><option value="40">40%+</option><option value="50">50%+</option>
      </select></label>
      <label>Signal <select id="f-verdict" aria-label="Filter by deal signal">
        <option value="all">Any signal</option>
        <option value="new-low">New low</option>
        <option value="strong">Strong deal</option>
        <option value="routine">Routine sale</option>
      </select></label>
      <label>Sort <select id="f-sort" aria-label="Sort deals">
        <option value="discount">Biggest discount</option>
        <option value="saving">Biggest saving ($)</option>
        <option value="price-asc">Lowest price</option>
        <option value="price-desc">Highest price</option>
      </select></label>
    </div>
    <div class="chips" id="f-cats">
      ${cats.map((c) => `<a class="chip ${(!categoryId && !c.id) || categoryId === c.id ? 'active' : ''}" href="${c.id ? `#/category/${c.id}` : '#/'}">${esc(c.name)}</a>`).join('')}
    </div>
    <div class="result-count" id="result-count"></div>
  </div>`;
}

function wireFilters(el, list, categories, categoryId) {
  const q = document.getElementById('f-q');
  const store = document.getElementById('f-store');
  const minoff = document.getElementById('f-minoff');
  const verdict = document.getElementById('f-verdict');
  const sort = document.getElementById('f-sort');
  if (q) { q.value = filters.q; q.addEventListener('input', () => { filters.q = q.value; listSection(el, list, categories, categoryId); }); }
  if (store) { store.value = filters.store; store.addEventListener('change', () => { filters.store = store.value; listSection(el, list, categories, categoryId); }); }
  if (minoff) { minoff.value = String(filters.minOff); minoff.addEventListener('change', () => { filters.minOff = Number(minoff.value); listSection(el, list, categories, categoryId); }); }
  if (verdict) { verdict.value = filters.verdict; verdict.addEventListener('change', () => { filters.verdict = verdict.value; listSection(el, list, categories, categoryId); }); }
  if (sort) { sort.value = filters.sort; sort.addEventListener('change', () => { filters.sort = sort.value; listSection(el, list, categories, categoryId); }); }
}

// ---------------- Home ----------------
function home(el, list, categories, categoryId) {
  const stats = heroStats(list);
  const title = categoryId ? catName(categories, categoryId) : 'Black Friday 2026, checked deal by deal';
  const lede = categoryId
    ? `${list.filter((d) => d.category === categoryId).length} verified deals in ${catName(categories, categoryId)} — every price read on 28 November 2026 and cross-checked.`
    : `${list.length} real deals from Amazon, Best Buy, Walmart, Target and Dell — every price read on 28 November 2026 and cross-checked against a second source. No invented prices, no “was” prices made up after the fact.`;
  el.innerHTML = `
    <section class="hero">
      <p class="hero-meta" style="margin:0">Black Friday &amp; Cyber Monday · 28 Nov 2026</p>
      <h1>${categoryId ? esc(title) : 'Black Friday 2026,<br>checked deal by deal.'}</h1>
      <p>${esc(lede)}</p>
      <div class="hero-strip">
        <span><b>${list.length}</b> deals verified</span>
        <span><b>${money(stats.totalSave)}</b> total saving</span>
        <span><b>${stats.avgOff}%</b> average discount</span>
        <span><b>${stats.newLows}</b> new lows</span>
      </div>
    </section>
    <div class="kpis">
      <div class="kpi"><span class="k-label">Deals verified</span><div class="k-value">${list.length}</div><span class="k-sub">Across 6 categories · 5 stores</span></div>
      <div class="kpi"><span class="k-label">Total saving</span><div class="k-value">${money(stats.totalSave)}</div><span class="k-sub">If you bought one of everything</span></div>
      <div class="kpi"><span class="k-label">Average discount</span><div class="k-value">${stats.avgOff}%</div><span class="k-sub">Across all ${list.length} deals</span></div>
      <div class="kpi"><span class="k-label">New lows</span><div class="k-value">${stats.newLows}</div><span class="k-sub">Lowest price ever, on record</span></div>
    </div>
    <div class="grid2">
      <div class="chart-box"><h3>Deals by category</h3><p class="chart-sub">Verified deals per category · 28 Nov 2026</p><canvas class="chart" id="ch-cat"></canvas><p class="src">Source: DealBeacon's own deal check, 28 Nov 2026.</p></div>
      <div class="chart-box"><h3>Biggest savings</h3><p class="chart-sub">Dollars saved vs the usual price · top 6</p><canvas class="chart" id="ch-save"></canvas><p class="src">Source: DealBeacon's own deal check, 28 Nov 2026.</p></div>
    </div>
    <h2>All deals</h2>
    <div class="legend">
      <span><span class="verdict new-low">NEW LOW</span> lowest price ever</span>
      <span><span class="verdict strong">STRONG DEAL</span> genuine saving</span>
      <span><span class="verdict routine">ROUTINE SALE</span> modest cut</span>
    </div>
    ${filtersHtml(categories, categoryId)}
    <div class="deals" id="deal-grid"></div>
    <div class="section-nav">
      <a href="#/top">Top 10 by discount →</a>
      <a href="#/how">How we check prices →</a>
    </div>`;
  const catData = categories.map((c) => ({ label: c.name.split(' ')[0], value: list.filter((d) => d.category === c.id).length }));
  barChart(document.getElementById('ch-cat'), catData, { format: (v) => String(v) });
  const topSave = [...list].sort((a, b) => savingOf(b) - savingOf(a)).slice(0, 6)
    .map((d) => ({ label: d.title.length > 22 ? d.title.slice(0, 22) + '…' : d.title, value: Math.round(savingOf(d)) }));
  hbarChart(document.getElementById('ch-save'), topSave, { format: (v) => '$' + v });
  wireFilters(el, list, categories, categoryId);
  listSection(el, list, categories, categoryId);
}

// ---------------- Top deals ----------------
function topView(el, list, categories) {
  const top = [...list].sort((a, b) => discountOf(b) - discountOf(a)).slice(0, 10);
  el.innerHTML = `
    <p class="kicker">Top deals · Top 10</p>
    <h1>The steepest cuts of Black Friday 2026</h1>
    <p class="lede">Ranked by discount against the usual price. Every one of these was verified on 28 November 2026 — price, store, and source are on each card.</p>
    <div class="deals">${top.map((d, i) => dealCard(d, categories, i + 1)).join('')}</div>
    <div class="section-nav"><a href="#/">← All ${list.length} deals</a><a href="#/how">How we check prices →</a></div>`;
}

// ---------------- Deal detail ----------------
function dealDetail(el, list, categories, id) {
  const d = list.find((x) => x.id === id);
  if (!d) { el.innerHTML = `<p class="kicker">Not found</p><h1>That deal isn't on the board</h1><p class="lede">It may have been removed after its price could not be verified.</p><p><a class="back" href="#/">← Back to all deals</a></p>`; return; }
  const v = VERDICTS[d.verdict];
  el.innerHTML = `
    <p style="margin:14px 0 0"><a class="back" href="#/">← All deals</a></p>
    <div class="detail-card">
      <span class="store-chip">${esc(d.store)}</span> <span class="cat" style="margin-left:8px">${esc(catName(categories, d.category))}</span>
      <h1>${esc(d.title)}</h1>
      <div class="detail-price">
        <span class="price-now">${money(d.price)}</span>
        <span class="price-was">${money(d.was)}</span>
        <span class="off-badge">−${pctOf(d)}%</span>
      </div>
      <p class="save-line" style="font-size:15px">You save ${money(savingOf(d))} vs the usual price</p>
      <div class="verdict-box ${d.verdict}">
        <b>${v.label}</b>
        ${esc(v.blurb)} ${esc(d.note)}
      </div>
      <div class="detail-grid">
        <div class="fact"><div class="f-label">Store</div><div class="f-value">${esc(d.store)}</div><div class="f-sub">${esc(SALE_ENDS[d.store] || '')}</div></div>
        <div class="fact"><div class="f-label">Checked</div><div class="f-value">${esc(CHECKED_LABEL)}</div><div class="f-sub">Price read on 28 Nov 2026</div></div>
        <div class="fact"><div class="f-label">Source</div><div class="f-value" style="font-size:14px;line-height:1.4">${esc(d.source)}</div><div class="f-sub">Named deals coverage, not a store listing</div></div>
      </div>
      <p><a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>
      <a class="btn ghost" href="#/">Back to all deals</a></p>
      <p class="src">The store link goes to ${esc(d.store)}'s own search for this exact product. Prices can change or sell out — check the price at the store before you buy.</p>
    </div>`;
}

// ---------------- How we check ----------------
function howView(el, list) {
  el.innerHTML = `
    <p class="kicker">Method · How we check</p>
    <h1>Real deals, checked by hand</h1>
    <p class="lede">A deal only earns a place on this board if its price was actually read on 28 November 2026. Nothing here is scraped from a store's “was” price and nothing is invented.</p>
    <ol class="how-list">
      <li><b>Find the deal.</b> Deal coverage from publications that name the store — The Shortcut, CNN Underscored, The Gadgeteer, TechSpot, TradingView, 9to5Toys, PEOPLE and others — plus the competition starter's own verified list.</li>
      <li><b>Verify the price.</b> Sale price, usual price and store are read from the source; wherever two sources agreed, both are named on the deal. A deal whose price could not be verified was left out.</li>
      <li><b>Judge the signal.</b> <span class="verdict new-low">NEW LOW</span> means the lowest price ever (or tied). <span class="verdict strong">STRONG DEAL</span> means a genuine saving well below the usual price. <span class="verdict routine">ROUTINE SALE</span> means a real but modest cut — only buy if you wanted it anyway.</li>
      <li><b>Link honestly.</b> Store links go to the store's own search for the exact product — never a guessed product page.</li>
      <li><b>Stamp the time.</b> Every deal shows when it was checked: ${esc(CHECKED_LABEL)}.</li>
    </ol>
    <div class="callout"><b>What this site is not:</b> it is not a store, it takes no commission, and it shows no ads. It is a snapshot of one day of Black Friday 2026 — prices move, and a deal can sell out. Always check the price at the store before you buy.</div>
    <div class="kpis">
      <div class="kpi"><span class="k-label">Deals verified</span><div class="k-value">${list.length}</div><span class="k-sub">28 Nov 2026</span></div>
      <div class="kpi"><span class="k-label">Sources named</span><div class="k-value">12+</div><span class="k-sub">Independent deal publications</span></div>
      <div class="kpi"><span class="k-label">Prices invented</span><div class="k-value">0</div><span class="k-sub">Unverified deals left out</span></div>
    </div>
    <div class="section-nav"><a href="#/">← All deals</a><a href="#/top">Top 10 by discount →</a></div>`;
}

// ---------------- Router ----------------
export function renderRoute(el, hash, list, categories) {
  if (hash === '#/top') return topView(el, list, categories);
  if (hash === '#/how') return howView(el, list);
  if (hash.startsWith('#/deal/')) return dealDetail(el, list, categories, hash.slice(7));
  if (hash.startsWith('#/category/')) {
    const id = hash.slice(11);
    if (categories.some((c) => c.id === id)) return home(el, list, categories, id);
  }
  return home(el, list, categories, null);
}
