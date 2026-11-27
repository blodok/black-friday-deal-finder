import { CHECKED_ON, DEALS, SIGNAL_LABELS, CATEGORIES, STORES, discountPct, savings } from "./data.js";

const grid = document.getElementById("deal-grid");
const detail = document.getElementById("detail");
const empty = document.getElementById("empty");
const count = document.getElementById("result-count");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const storeSelect = document.getElementById("store");
const discountSelect = document.getElementById("discount");
const sortSelect = document.getElementById("sort");
const newlowCheck = document.getElementById("newlow");

document.getElementById("checked-on").textContent = CHECKED_ON;

const totalSaved = DEALS.reduce((sum, d) => sum + savings(d), 0);
const bestPct = Math.max(...DEALS.map(discountPct));
const newLows = DEALS.filter((d) => d.signal === "new-low").length;
document.getElementById("stats").textContent =
  `${DEALS.length} deals · $${Math.round(totalSaved).toLocaleString("en-US")} total savings · up to ${bestPct}% off · ${newLows} new lows`;

for (const c of CATEGORIES) {
  const option = document.createElement("option");
  option.value = c;
  option.textContent = c === "All" ? "All categories" : c;
  categorySelect.appendChild(option);
}
for (const s of STORES) {
  const option = document.createElement("option");
  option.value = s;
  option.textContent = s === "All" ? "All stores" : s;
  storeSelect.appendChild(option);
}

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, "");
}

function dealCard(deal) {
  const pct = discountPct(deal);
  const card = document.createElement("article");
  card.className = "deal-card";
  card.innerHTML = `
    <div class="deal-top">
      <span class="store">${deal.store}</span>
      <span class="category">${deal.category}</span>
      <span class="signal signal-${deal.signal}">${SIGNAL_LABELS[deal.signal]}</span>
    </div>
    <h2><a href="#/deal/${deal.id}">${deal.product}</a></h2>
    <p class="prices">
      <span class="sale">${money(deal.sale)}</span>
      <span class="usual"><s>${money(deal.usual)}</s></span>
      <span class="pct">−${pct}%</span>
    </p>
    <p class="save">You save ${money(savings(deal))}</p>
    <p class="evidence">${deal.evidence}</p>
    <p class="checked">Price checked ${CHECKED_ON} · via ${deal.source}, ${deal.sourceDate}</p>
    <a class="cta" href="${deal.url}" target="_blank" rel="noopener">View at ${deal.store} ↗</a>`;
  return card;
}

function currentFilters() {
  return {
    q: searchInput.value.trim().toLowerCase(),
    category: categorySelect.value,
    store: storeSelect.value,
    minPct: Number(discountSelect.value),
    sort: sortSelect.value,
    newlow: newlowCheck.checked,
  };
}

function applyFilters(list, f) {
  let out = list.filter((d) => {
    if (f.category !== "All" && d.category !== f.category) return false;
    if (f.store !== "All" && d.store !== f.store) return false;
    if (discountPct(d) < f.minPct) return false;
    if (f.newlow && d.signal !== "new-low") return false;
    if (f.q) {
      const hay = `${d.product} ${d.store} ${d.category} ${SIGNAL_LABELS[d.signal]}`.toLowerCase();
      if (!hay.includes(f.q)) return false;
    }
    return true;
  });
  const by = {
    pct: (a, b) => discountPct(b) - discountPct(a),
    saved: (a, b) => savings(b) - savings(a),
    "price-asc": (a, b) => a.sale - b.sale,
    "price-desc": (a, b) => b.sale - a.sale,
  };
  return out.sort(by[f.sort]);
}

function renderList() {
  const list = applyFilters(DEALS, currentFilters());
  grid.replaceChildren(...list.map(dealCard));
  count.textContent = list.length === DEALS.length
    ? `Showing all ${DEALS.length} deals`
    : `Showing ${list.length} of ${DEALS.length} deals`;
  empty.hidden = list.length > 0;
  grid.hidden = list.length === 0;
}

function renderDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) {
    detail.hidden = true;
    return;
  }
  const pct = discountPct(deal);
  detail.innerHTML = `
    <p class="back"><a href="#/">← Back to all deals</a></p>
    <div class="deal-top">
      <span class="store">${deal.store}</span>
      <span class="category">${deal.category}</span>
      <span class="signal signal-${deal.signal}">${SIGNAL_LABELS[deal.signal]}</span>
    </div>
    <h2>${deal.product}</h2>
    <p class="prices big">
      <span class="sale">${money(deal.sale)}</span>
      <span class="usual"><s>${money(deal.usual)}</s></span>
      <span class="pct">−${pct}%</span>
    </p>
    <p class="save">You save ${money(savings(deal))} off the usual price of ${money(deal.usual)}.</p>
    <h3>Is it really a deal?</h3>
    <p class="evidence">${deal.evidence}</p>
    <h3>How this price was checked</h3>
    <p class="checked">Price checked ${CHECKED_ON}. Read via ${deal.source} (${deal.sourceDate}). The link below opens the store's listing for this exact product — check the price at checkout before you buy, because Black Friday prices move fast.</p>
    <a class="cta" href="${deal.url}" target="_blank" rel="noopener">View at ${deal.store} ↗</a>`;
  detail.hidden = false;
  grid.hidden = true;
  count.textContent = "";
  empty.hidden = true;
  detail.scrollIntoView({ block: "start" });
}

function route() {
  const match = window.location.hash.match(/^#\/deal\/([\w-]+)$/);
  if (match) {
    renderDetail(match[1]);
  } else {
    detail.hidden = true;
    renderList();
  }
}

for (const el of [searchInput, categorySelect, storeSelect, discountSelect, sortSelect, newlowCheck]) {
  el.addEventListener("input", () => {
    if (window.location.hash.startsWith("#/deal/")) window.location.hash = "#/";
    renderList();
  });
}

window.addEventListener("hashchange", route);
route();
