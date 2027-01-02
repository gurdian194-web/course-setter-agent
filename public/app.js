const state = { view: "dashboard", data: null, filter: "all" };

const titles = {
  dashboard: "Funnel",
  leads: "Leads",
  calendar: "Closer calendar",
  outbox: "Outbox",
  inbound: "Instagram / form",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ICONS = {
  funnel: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17 14.2a5.5 5.5 0 0 1 3.5 4.8"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
  inbox: '<path d="M4 13.5 6.5 5.5h11l2.5 8v5H4z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.6 2.5 13.4 0 16M12 4c-2.5 2.6-2.5 13.4 0 16"/>',
  help: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 1.9-2.2 3.3M12 16.6v.01"/>',
  bolt: '<path d="M13 3.5 6 13.5h5l-1 7 7-10h-5z"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M5 4.5V8h3.5"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="m7 7 10 10M17 7 7 17"/>',
  star: '<path d="m12 4.5 2.3 4.8 5.2.6-3.9 3.6 1 5.2L12 16.1l-4.6 2.6 1-5.2-3.9-3.6 5.2-.6z"/>',
  alert: '<path d="M12 4.5 3.5 19h17z"/><path d="M12 10v4"/>',
  arrow: '<path d="M5 12h13"/><path d="m13 6 6 6-6 6"/>',
  down: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2v.01"/>',
  form: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  send: '<path d="M4.5 12 19.5 5l-4 14-4-5.5z"/><path d="m11.5 13.5 8-8.5"/>',
};

function icon(name, attrs = "") {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${attrs}>${ICONS[name] || ""}</svg>`;
}

function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((slot) => { slot.outerHTML = icon(slot.dataset.icon); });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

/* ---------- Network + feedback ---------- */
let inflight = 0;
function progress(on) {
  const bar = document.getElementById("progress");
  inflight = Math.max(0, inflight + (on ? 1 : -1));
  bar.classList.toggle("is-busy", inflight > 0);
  bar.classList.toggle("is-done", inflight === 0);
}

async function api(path, options) {
  progress(true);
  try {
    const response = await fetch(path, options);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Request failed");
    return payload;
  } finally {
    progress(false);
  }
}

function setStatus(text) {
  document.getElementById("status").textContent = text;
}

function toast(text, kind = "ok") {
  const root = document.getElementById("toasts");
  const el = document.createElement("div");
  el.className = `toast ${kind === "error" ? "error" : ""}`;
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.innerHTML = `${icon(kind === "error" ? "alert" : "check")}<span>${escapeHtml(text)}</span>`;
  root.appendChild(el);
  window.setTimeout(() => { el.classList.add("out"); window.setTimeout(() => el.remove(), 240); }, 3400);
}

async function busy(button, task) {
  if (!button) return task();
  const original = button.innerHTML;
  button.classList.add("is-busy");
  button.innerHTML = `<span class="spin" aria-hidden="true"></span>${escapeHtml(button.textContent.trim())}`;
  try {
    return await task();
  } finally {
    button.classList.remove("is-busy");
    button.innerHTML = original;
  }
}

/* ---------- Helpers ---------- */
const cap = (s) => { const t = String(s ?? "").replaceAll("_", " "); return t ? t[0].toUpperCase() + t.slice(1) : t; };
const BAND_COLOR = { hot: "var(--hot)", warm: "var(--warm)", cold: "var(--cold)" };

function bandPill(band) {
  if (!band) return `<span class="pill outline"><i></i>Unscored</span>`;
  return `<span class="pill ${["hot", "warm", "cold"].includes(band) ? band : "outline"}"><i></i>${escapeHtml(cap(band))}</span>`;
}

function statusPill(status) {
  const tone = { booked: "blue", showed: "green", closed: "green", no_show: "hot", nurture: "warm", qualifying: "cold", new: "outline", lost: "outline", support: "outline", scheduled: "blue" }[status] || "outline";
  return `<span class="pill ${tone}"><i></i>${escapeHtml(cap(status))}</span>`;
}

function langPill(lang) {
  return `<span class="pill lang">${escapeHtml(String(lang || "en").slice(0, 2).toUpperCase())}</span>`;
}

function scoreRing(score, band, big = false) {
  if (score === null || score === undefined || score === "") return `<span class="score-ring"><span class="muted">–</span></span>`;
  const v = Math.max(0, Math.min(100, Number(score)));
  const r = 16;
  const len = 2 * Math.PI * r;
  return `<span class="score-ring" style="--c:${BAND_COLOR[band] || "var(--blue)"};--off:${(len * (1 - v / 100)).toFixed(1)}" aria-label="Score ${v}">
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle class="t" cx="20" cy="20" r="${r}"/><circle class="a" cx="20" cy="20" r="${r}"/></svg>${big ? `<span class="num">${v}</span>` : v}</span>`;
}

function prettyValue(key, value) {
  let text = String(value).trim();
  const money = key === "Capital range" || key === "Education budget";
  text = text.replace(/^(\d+k?)_(\d+k?)$/i, (_, lo, hi) => ((lo = /k$/i.test(hi) && !/k$/i.test(lo) ? `${lo}k` : lo), money ? `$${lo}–$${hi}` : `${lo}–${hi}`));
  text = text.replace(/^(\d+k?)_plus$/i, (_, n) => (money ? `$${n}+` : `${n}+`)).replace(/^(\w+?)_plus$/i, "$1+");
  text = text.replace(/^(\d+)_(\d+)_([a-z]+)$/i, "$1–$2 $3");
  text = text.replace(/^under_(\d+k?)$/i, (_, n) => (money ? `Under $${n}` : `Under ${n}`));
  return cap(text);
}

function initials(name) {
  const parts = String(name || "").split(/\s+/).filter(Boolean);
  return parts.length ? parts.slice(0, 2).map((p) => p[0]).join("").toUpperCase() : "?";
}

function roll(root) {
  root.querySelectorAll("[data-roll]").forEach((el) => {
    const target = Number(el.dataset.roll);
    const show = (v) => `${Math.round(v)}${el.dataset.suffix || ""}`;
    if (reduceMotion || !Number.isFinite(target)) { el.textContent = show(target); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 1100);
      el.textContent = show(target * (1 - Math.pow(1 - t, 4)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function emptyState(title, text) {
  return `<div class="empty">
    <svg viewBox="0 0 90 54" fill="none" aria-hidden="true"><rect x="8" y="6" width="74" height="9" rx="4.5" fill="#dfe5ff"/><rect x="22" y="22" width="46" height="9" rx="4.5" fill="#cfeef0"/><rect x="36" y="38" width="18" height="9" rx="4.5" fill="#2ee6d6"/></svg>
    <h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></div>`;
}

function viewHead(eyebrow, title, lede, actions = "") {
  return `<div class="view-head">
    <div><p class="label">${eyebrow}</p><h1>${title}</h1>${lede ? `<p>${lede}</p>` : ""}</div>
    ${actions ? `<div class="actions">${actions}</div>` : ""}
  </div>`;
}

function when(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/* ---------- Dashboard ---------- */
function renderDashboard(data) {
  const m = data.metrics;
  const stages = [
    ["Leads", m.leads],
    ["Qualified", m.qualified],
    ["Booked", m.booked],
    ["Showed", m.showed],
    ["Closed", m.closed],
  ];
  const top = Math.max(m.leads, 1);
  const funnel = stages.map(([name, n], i) => {
    const w = Math.max(6, Math.round((n / top) * 100));
    const row = `<div class="stage-row"><span class="name">${name}</span><div class="bar-track"><span class="bar" style="--w:${w}%;--d:${i * 130}ms"></span></div><span class="n" data-roll="${n}">${n}</span></div>`;
    if (i === stages.length - 1) return row;
    const next = stages[i + 1][1];
    const pct = n ? Math.round((next / n) * 100) : 0;
    return `${row}<div class="conv"><span>${icon("down")}${pct}% move on</span></div>`;
  }).join("");
  const arcLen = Math.PI * 80;
  const ns = Math.max(0, Math.min(100, m.noShowRate));
  const closeRate = m.showed ? Math.round((m.closed / m.showed) * 100) : 0;

  const setter = data.leads.filter((lead) => lead.mode !== "support");
  const bands = ["hot", "warm", "cold"].map((band) => [band, setter.filter((lead) => lead.score_band === band).length]);
  const bandTotal = bands.reduce((s, [, n]) => s + n, 0) || 1;
  const srcMax = Math.max(...data.sources.map((row) => Number(row.count)), 1);
  const srcIcon = { instagram: "instagram", form: "form", website: "globe", support: "help" };
  const upcoming = data.appointments.filter((a) => a.status === "scheduled" || a.status === "booked").slice(0, 4);

  return `
    ${viewHead(escapeHtml(data.company), "The narrowing.", "From every conversation to the few calls worth a closer's time. Qualified honestly, never promised profits.", `<a class="btn" href="/site.html">${icon("globe")}Academy site</a>`)}
    <div class="stack stagger">
      <section class="card hero" aria-label="Enrollment funnel">
        <div style="position:relative">
          <p class="label">Setter funnel · this cohort</p>
          <h2>${m.leads} conversations, ${m.closed} enrollments</h2>
          <div class="funnel" style="position:relative">${funnel}<span class="drops" aria-hidden="true" style="--fall:${stages.length * 64}px"><i></i><i></i><i></i></span></div>
        </div>
        <div class="hero-side">
          <div class="gauge" style="--len:${arcLen.toFixed(1)};--off:${(arcLen * (1 - ns / 100)).toFixed(1)}" aria-label="No-show rate ${ns}%">
            <svg viewBox="0 0 200 112" aria-hidden="true">
              <defs><linearGradient id="gaugeGrad" x1="0" x2="1"><stop offset="0" stop-color="#2ee6d6"/><stop offset="1" stop-color="#f43f5e"/></linearGradient></defs>
              <path class="track" d="M20 100a80 80 0 0 1 160 0"/>
              <path class="arc" d="M20 100a80 80 0 0 1 160 0"/>
            </svg>
            <div class="center"><span class="num" data-roll="${ns}" data-suffix="%">${ns}%</span><span>no-show rate</span></div>
          </div>
          <div style="display:grid;gap:8px">
            <div class="side-stat"><span>Close rate on shows</span><span class="num" data-roll="${closeRate}" data-suffix="%">${closeRate}%</span></div>
            <div class="side-stat"><span>Calls on the calendar</span><span class="num" data-roll="${upcoming.length}">${upcoming.length}</span></div>
          </div>
        </div>
      </section>
      <div class="grid-2">
        <section class="card">
          <div class="card-h"><h2>Score bands</h2><span class="label">${bands.reduce((s, [, n]) => s + n, 0)} scored</span></div>
          <div class="card-b">
            <div class="bands">${bands.map(([band, n]) => (n ? `<b style="flex:${n};background:${BAND_COLOR[band]}"></b>` : "")).join("")}</div>
            <div class="band-list">${bands.map(([band, n]) => `
              <div class="band-item"><span class="label"><i style="background:${BAND_COLOR[band]}"></i>${cap(band)}</span><span class="num" data-roll="${n}">${n}</span><span class="label">${Math.round((n / bandTotal) * 100)}%</span></div>`).join("")}</div>
          </div>
        </section>
        <section class="card">
          <div class="card-h"><h2>Where leads come from</h2></div>
          <div class="card-b src filled-target">${data.sources.map((row) => `
            <div class="src-row">
              <span class="ico">${icon(srcIcon[row.source] || "inbox")}</span>
              <span style="min-width:0"><span class="nm">${escapeHtml(cap(row.source))}</span><span class="meter" style="display:block"><b style="--p:${(Number(row.count) / srcMax).toFixed(3)}"></b></span></span>
              <span class="num" data-roll="${Number(row.count)}">${escapeHtml(row.count)}</span>
            </div>`).join("")}</div>
        </section>
      </div>
      <section class="card">
        <div class="card-h"><h2>Hottest leads</h2><button class="btn btn-quiet btn-sm" data-goto="leads">All leads${icon("arrow")}</button></div>
        ${leadRows([...setter].sort((a, b) => (b.score ?? -1) - (a.score ?? -1)).slice(0, 5))}
      </section>
    </div>`;
}

/* ---------- Leads ---------- */
function leadRows(rows, { head = true } = {}) {
  if (!rows.length) return emptyState("No leads here", "New DMs and form fills show up here once the setter replies.");
  return `
    ${head ? `<div class="rows-head"><span></span><span>Lead</span><span class="c-src">Source</span><span>Status</span><span>Band</span><span>Score</span></div>` : ""}
    <div class="rows filled-target">${rows.map((lead) => `
      <button class="lead-row" data-lead="${escapeHtml(lead.id)}" style="--edge:${BAND_COLOR[lead.score_band] || "var(--blue)"}">
        <span class="avatar">${escapeHtml(initials(lead.name))}</span>
        <span style="min-width:0"><span class="who">${escapeHtml(lead.name)}</span><span class="sub">${escapeHtml(lead.email)}</span></span>
        <span class="c-src"><span class="muted" style="font-size:13px">${escapeHtml(cap(lead.source))}</span>${langPill(lead.language)}</span>
        <span class="c-status">${statusPill(lead.status)}</span>
        <span class="c-band">${bandPill(lead.score_band)}</span>
        ${scoreRing(lead.score, lead.score_band)}
      </button>`).join("")}
    </div>`;
}

const FILTERS = [
  ["all", "All", () => true],
  ["hot", "Hot", (l) => l.score_band === "hot"],
  ["booked", "Booked", (l) => ["booked", "showed", "no_show", "closed"].includes(l.status)],
  ["nurture", "Nurture", (l) => l.status === "nurture"],
  ["qualifying", "Qualifying", (l) => l.status === "qualifying" || l.status === "new"],
  ["support", "Support", (l) => l.mode === "support" || l.status === "support"],
];

function renderLeads(data) {
  const active = FILTERS.find(([k]) => k === state.filter) || FILTERS[0];
  const rows = data.leads.filter(active[2]);
  return `
    ${viewHead("Pipeline", "Leads", "Every conversation the setter had, with its score and where it stands.")}
    <div class="stack stagger">
      <div class="seg" role="tablist" aria-label="Filter leads">${FILTERS.map(([k, label, test]) => `<button role="tab" aria-selected="${k === active[0]}" class="seg-btn ${k === active[0] ? "is-active" : ""}" data-filter="${k}">${label} <span class="muted">${data.leads.filter(test).length}</span></button>`).join("")}</div>
      <section class="card">${leadRows(rows)}</section>
    </div>`;
}

/* ---------- Calendar ---------- */
function renderCalendar(data) {
  const items = data.appointments;
  return `
    ${viewHead("Two closers · no double booking", "Closer calendar", "Mark each call after it happens. No-shows get an automatic follow-up on the next job run.")}
    ${items.length ? `<div class="appts stagger">${items.map((item) => {
      const d = when(item.starts_at);
      return `
        <article class="card appt">
          <div class="top">
            <span class="when">${d ? `<span>${d.toLocaleString("en-US", { month: "short" })}</span><b>${d.getDate()}</b>` : "<b>·</b>"}</span>
            <div style="min-width:0;flex:1">
              <h3>${escapeHtml(item.lead_name)}</h3>
              <p class="meta">${escapeHtml(item.closer_name)} · ${d ? escapeHtml(d.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })) : ""}</p>
            </div>
            ${statusPill(item.status)}
          </div>
          <div class="acts">
            <button data-appt="${escapeHtml(item.id)}" data-status="showed" class="btn btn-sm">${icon("check")}Showed</button>
            <button data-appt="${escapeHtml(item.id)}" data-status="no_show" class="btn btn-sm">${icon("x")}No-show</button>
            <button data-appt="${escapeHtml(item.id)}" data-status="closed" class="btn btn-sm btn-ink">${icon("star")}Closed</button>
          </div>
        </article>`;
    }).join("")}</div>` : `<section class="card">${emptyState("No appointments yet", "When a lead is ready, the setter offers two closer slots and books one.")}</section>`}`;
}

/* ---------- Outbox ---------- */
async function renderOutbox() {
  const data = await api("/api/outbox");
  return `
    ${viewHead("Demo outbox · nothing leaves this machine", "Outbox", "Reminders, nurture and no-show follow-ups, newest first.")}
    ${data.messages.length ? `<div class="mails stagger">${data.messages.map((item) => `
      <article class="card mail">
        <div class="meta">${item.channel ? `<span class="pill blue"><i></i>${escapeHtml(cap(item.channel))}</span>` : ""}${item.to_addr ? `<span>${escapeHtml(item.to_addr)}</span>` : ""}</div>
        <h3>${escapeHtml(item.subject)}</h3>
        <pre>${escapeHtml(item.body)}</pre>
      </article>`).join("")}</div>` : `<section class="card">${emptyState("Outbox is empty", "Run reminders and nurture to see what the setter would send.")}</section>`}`;
}

/* ---------- Inbound ---------- */
function renderInbound() {
  return `
    ${viewHead("Webhook simulator", "Instagram / form", "Posts to <b>/api/webhooks/inbound</b>, the same endpoint ManyChat, Instagram, WhatsApp or Telegram can call later.")}
    <div class="grid-2 stagger">
      <form id="inbound-form" class="card">
        <div class="card-h"><h2>Simulate an inbound message</h2></div>
        <div class="card-b" style="display:grid;gap:14px">
          <label class="field">Channel
            <select name="channel" class="select">
              <option value="instagram">Instagram DM</option>
              <option value="form">Form webhook</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telegram">Telegram</option>
            </select>
          </label>
          <label class="field">Name<input name="name" required class="input" placeholder="Camila Reyes" /></label>
          <label class="field">Email<input name="email" type="email" class="input" placeholder="camila@example.com" /></label>
          <label class="field">Message<textarea name="text" rows="3" required class="textarea" placeholder="Hola, quiero aprender a operar con un proceso."></textarea></label>
          <div><button class="btn btn-ink" type="submit">${icon("send")}Send inbound message</button></div>
          <p id="inbound-status" class="inbound-result" aria-live="polite"></p>
        </div>
      </form>
      <section class="card">
        <div class="card-h"><h2>What the setter does</h2>${icon("shield", 'width="20" height="20" style="color:var(--blue)"')}</div>
        <div class="card-b" style="display:grid;gap:12px;color:var(--text-2)">
          <p><b style="color:var(--ink)">Replies in the lead's language.</b> English or Spanish, detected from the first message.</p>
          <p><b style="color:var(--ink)">Qualifies honestly.</b> Experience, capital range, goal, time, education budget, timeline and decision maker.</p>
          <p><b style="color:var(--ink)">Never promises profits.</b> A guardrail checks every reply before it goes out.</p>
          <p><b style="color:var(--ink)">Books a closer.</b> Offers two open slots and locks one, with reminders 24 hours and 1 hour before.</p>
        </div>
      </section>
    </div>`;
}

/* ---------- Drawer ---------- */
let lastFocus = null;
function closeDrawer() {
  document.getElementById("drawer").classList.remove("open");
  document.getElementById("scrim").classList.remove("open");
  lastFocus?.focus?.();
}

async function openLead(id) {
  const drawer = document.getElementById("drawer");
  if (!drawer.classList.contains("open")) lastFocus = document.activeElement;
  const detail = await api(`/api/leads/${id}`);
  const lead = detail.lead;
  const facts = [
    ["Experience", lead.experience],
    ["Capital range", lead.capital_range],
    ["Goal", lead.goal],
    ["Time", lead.time_commitment],
    ["Education budget", lead.education_budget],
    ["Timeline", lead.timeline],
    ["Decision maker", lead.decision_maker],
    ["Phone", lead.phone],
  ].filter(([, v]) => v).map(([k, v]) => [k, prettyValue(k, v)]);
  drawer.innerHTML = `
    <div class="drawer-h">
      ${lead.score === null || lead.score === undefined ? "" : scoreRing(lead.score, lead.score_band, true)}
      <div style="flex:1;min-width:0">
        <p class="label">${escapeHtml(cap(lead.source))} · ${escapeHtml(lead.email)}</p>
        <h2 id="drawer-title">${escapeHtml(lead.name)}</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${statusPill(lead.status)}${bandPill(lead.score_band)}${langPill(lead.language)}</div>
      </div>
      <button id="close-drawer" class="btn btn-quiet btn-icon" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="drawer-b">
      <p class="rationale">${escapeHtml(lead.score_rationale || "Qualification is still in progress.")}</p>
      ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div class="fact"><span>${k}</span><b>${escapeHtml(v)}</b></div>`).join("")}</div>` : ""}
      <div>
        <p class="label" style="margin-bottom:10px">Conversation · ${detail.messages.length} messages</p>
        <div class="thread">${detail.messages.map((message, i) => {
          const bot = message.role === "assistant";
          return `<div class="bubble ${bot ? "assistant" : "user"}" style="animation-delay:${Math.min(i, 10) * 40}ms"><span class="who">${bot ? "Setter" : escapeHtml(lead.name.split(" ")[0] || "Lead")}${bot && message.llm_source ? ` · <span style="font-weight:600;opacity:.75">${escapeHtml(message.llm_source)}</span>` : ""}${bot && message.guardrail && message.guardrail !== "none" ? ` <span class="pill green" style="height:18px;font-size:10.5px">${icon("shield", 'width="11" height="11"')}${escapeHtml(cap(message.guardrail))}</span>` : ""}</span>${escapeHtml(message.body)}</div>`;
        }).join("") || `<p class="muted">No messages yet.</p>`}</div>
      </div>
    </div>`;
  drawer.classList.add("open");
  document.getElementById("scrim").classList.add("open");
  requestAnimationFrame(() => drawer.querySelector(".score-ring")?.closest(".drawer-h")?.classList.add("filled"));
  window.setTimeout(() => document.getElementById("close-drawer")?.focus(), 60);
}

/* ---------- Render ---------- */
async function load(animate = true) {
  state.data = await api("/api/dashboard");
  const data = state.data;
  document.getElementById("view-title").textContent = titles[state.view];
  document.title = `${titles[state.view]} · Northline setter desk`;
  document.querySelectorAll(".nav-btn[data-view], .tabbar button").forEach((button) => {
    const on = button.dataset.view === state.view;
    button.classList.toggle("is-active", on);
    if (on) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const view = document.getElementById("view");
  let html = "";
  if (state.view === "dashboard") html = renderDashboard(data);
  if (state.view === "leads") html = renderLeads(data);
  if (state.view === "calendar") html = renderCalendar(data);
  if (state.view === "outbox") html = await renderOutbox();
  if (state.view === "inbound") html = renderInbound();
  view.innerHTML = html;
  if (animate) { view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter"); }
  roll(view);
  requestAnimationFrame(() => {
    view.querySelectorAll(".filled-target").forEach((el) => el.classList.add("filled"));
    view.querySelector(".gauge")?.classList.add("on");
  });
  setStatus(`${data.company} · ${data.metrics.leads} setter leads`);
}

function fail(error) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  setStatus(message);
  toast(message, "error");
}

function go(view) {
  if (!titles[view]) return;
  state.view = view;
  load().catch(fail);
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

hydrateIcons();
document.getElementById("scrim").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.getElementById("drawer").classList.contains("open")) closeDrawer();
});

document.addEventListener("click", async (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  try {
    const nav = target.closest("[data-view]");
    if (nav) { go(nav.dataset.view); return; }
    const goto = target.closest("[data-goto]");
    if (goto) { go(goto.dataset.goto); return; }
    const filter = target.closest("[data-filter]");
    if (filter) {
      state.filter = filter.dataset.filter;
      const view = document.getElementById("view");
      view.innerHTML = renderLeads(state.data);
      roll(view);
      requestAnimationFrame(() => view.querySelectorAll(".filled-target").forEach((el) => el.classList.add("filled")));
      return;
    }
    const lead = target.closest("[data-lead]");
    if (lead) { await openLead(lead.dataset.lead); return; }
    if (target.closest("#close-drawer")) { closeDrawer(); return; }
    const appt = target.closest("[data-appt]");
    if (appt) {
      await busy(appt, () => api(`/api/appointments/${appt.dataset.appt}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: appt.dataset.status }),
      }));
      await load(false);
      toast(`Marked as ${cap(appt.dataset.status).toLowerCase()}.`);
      return;
    }
    const jobs = target.closest("#run-jobs, #run-jobs-mobile");
    if (jobs) {
      const result = await busy(jobs, () => api("/api/jobs/run", { method: "POST" }));
      await load();
      setStatus(`Jobs ran: ${result.reminders} reminders, ${result.nurtured} nurture, ${result.noShows} no-shows`);
      toast(`${result.reminders} reminders, ${result.nurtured} nurture, ${result.noShows} no-shows.`);
      return;
    }
    const reset = target.closest("#reset-demo, #reset-demo-mobile");
    if (reset) {
      await busy(reset, () => api("/api/demo/reset", { method: "POST" }));
      closeDrawer();
      await load();
      toast("Sample data restored.");
    }
  } catch (error) {
    fail(error);
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "inbound-form") return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const submit = form.querySelector("[type=submit]");
  try {
    const result = await busy(submit, () => api("/api/webhooks/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }));
    document.getElementById("inbound-status").textContent = result.reply;
    toast("The setter replied.");
  } catch (error) {
    fail(error);
  }
});

load().catch((error) => {
  setStatus(error.message);
  document.getElementById("view").innerHTML = `
    <div class="error-card" role="alert">
      <p style="font-weight:700">Couldn't load the setter desk</p>
      <p class="muted">${escapeHtml(error.message)}</p>
      <button class="btn" onclick="location.reload()">${icon("reset")}Try again</button>
    </div>`;
});
