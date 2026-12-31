const state = { view: "dashboard", data: null };

const titles = {
  dashboard: "Funnel",
  leads: "Leads",
  calendar: "Closer calendar",
  outbox: "Outbox",
  inbound: "Instagram / form",
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

async function api(path, options) {
  const response = await fetch(path, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Request failed");
  return payload;
}

function metricCard(label, value) {
  return `<article class="rounded-2xl bg-white p-4"><p class="text-xs uppercase tracking-[0.16em] text-[#8a7040]">${escapeHtml(label)}</p><p class="font-display mt-2 text-3xl">${escapeHtml(value)}</p></article>`;
}

function renderMetrics(data) {
  const m = data.metrics;
  document.getElementById("metrics").innerHTML = [
    metricCard("Leads", m.leads),
    metricCard("Qualified", m.qualified),
    metricCard("Booked", m.booked),
    metricCard("Showed", m.showed),
    metricCard("Closed", m.closed),
    metricCard("No-show rate", `${m.noShowRate}%`),
  ].join("");
}

function renderDashboard(data) {
  const sources = data.sources.map((row) => `<li class="flex justify-between border-b border-[#efe6d6] py-2"><span>${escapeHtml(row.source)}</span><strong>${escapeHtml(row.count)}</strong></li>`).join("");
  const bands = ["hot", "warm", "cold"].map((band) => {
    const count = data.leads.filter((lead) => lead.score_band === band).length;
    return `<div class="rounded-2xl bg-white p-4"><p class="text-sm capitalize text-[#5d6b73]">${band}</p><p class="font-display text-3xl">${count}</p></div>`;
  }).join("");
  document.getElementById("view").innerHTML = `
    <div class="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <section class="rounded-3xl bg-white p-5">
        <h3 class="font-display text-2xl">Score bands</h3>
        <div class="mt-4 grid gap-3 sm:grid-cols-3">${bands}</div>
      </section>
      <section class="rounded-3xl bg-white p-5">
        <h3 class="font-display text-2xl">Source breakdown</h3>
        <ul class="mt-3">${sources}</ul>
      </section>
    </div>`;
}

function renderLeads(data) {
  const rows = data.leads.map((lead) => `
    <tr class="border-b border-[#efe6d6]">
      <td class="py-3 pr-3"><button class="text-left underline" data-lead="${escapeHtml(lead.id)}">${escapeHtml(lead.name)}</button></td>
      <td class="py-3 pr-3">${escapeHtml(lead.source)}</td>
      <td class="py-3 pr-3">${escapeHtml(lead.language)}</td>
      <td class="py-3 pr-3">${escapeHtml(lead.status)}</td>
      <td class="py-3 pr-3">${escapeHtml(lead.score_band || "—")}</td>
      <td class="py-3">${escapeHtml(lead.score ?? "—")}</td>
    </tr>`).join("");
  document.getElementById("view").innerHTML = `
    <div class="overflow-x-auto rounded-3xl bg-white p-5">
      <table class="w-full text-left text-sm">
        <thead><tr class="text-[#5d6b73]"><th class="pb-2">Lead</th><th>Source</th><th>Lang</th><th>Status</th><th>Band</th><th>Score</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderCalendar(data) {
  const rows = data.appointments.map((item) => `
    <article class="rounded-2xl border border-[#efe6d6] p-4">
      <p class="text-xs uppercase tracking-[0.16em] text-[#8a7040]">${escapeHtml(item.status)}</p>
      <h3 class="font-display mt-1 text-xl">${escapeHtml(item.lead_name)}</h3>
      <p class="text-sm text-[#5d6b73]">${escapeHtml(item.closer_name)} · ${escapeHtml(new Date(item.starts_at).toLocaleString())}</p>
      <div class="mt-3 flex flex-wrap gap-2 text-sm">
        <button data-appt="${escapeHtml(item.id)}" data-status="showed" class="rounded-full border px-3 py-1">Showed</button>
        <button data-appt="${escapeHtml(item.id)}" data-status="no_show" class="rounded-full border px-3 py-1">No-show</button>
        <button data-appt="${escapeHtml(item.id)}" data-status="closed" class="rounded-full border px-3 py-1">Closed</button>
      </div>
    </article>`).join("");
  document.getElementById("view").innerHTML = `<div class="grid gap-3 md:grid-cols-2">${rows || "<p>No appointments yet.</p>"}</div>`;
}

async function renderOutbox() {
  const data = await api("/api/outbox");
  document.getElementById("view").innerHTML = data.messages.map((item) => `
    <article class="mb-3 rounded-2xl bg-white p-4">
      <p class="text-xs uppercase tracking-[0.16em] text-[#8a7040]">${escapeHtml(item.subject)}</p>
      <p class="mt-2 whitespace-pre-wrap text-sm">${escapeHtml(item.body)}</p>
    </article>`).join("") || "<p>Outbox is empty.</p>";
}

async function openLead(id) {
  const detail = await api(`/api/leads/${id}`);
  const transcript = detail.messages.map((message) => `
    <article class="rounded-2xl ${message.role === "assistant" ? "bg-[#f3efe6]" : "bg-white border border-[#e2d8c6]"} p-3">
      <p class="text-xs uppercase tracking-[0.14em] text-[#8a7040]">${escapeHtml(message.role)} · ${escapeHtml(message.llm_source)}</p>
      <p class="mt-1 whitespace-pre-wrap text-sm">${escapeHtml(message.body)}</p>
    </article>`).join("");
  const drawer = document.getElementById("drawer");
  drawer.classList.remove("hidden");
  drawer.innerHTML = `
    <button id="close-drawer" class="text-sm underline">Close</button>
    <h3 class="font-display mt-3 text-3xl">${escapeHtml(detail.lead.name)}</h3>
    <p class="mt-1 text-sm text-[#5d6b73]">${escapeHtml(detail.lead.email)} · ${escapeHtml(detail.lead.status)} · ${escapeHtml(detail.lead.score_band || "unscored")}</p>
    <p class="mt-3 text-sm">${escapeHtml(detail.lead.score_rationale || "Qualification is still in progress.")}</p>
    <div class="mt-4 space-y-2">${transcript}</div>`;
  document.getElementById("close-drawer").onclick = () => drawer.classList.add("hidden");
}

function renderInbound() {
  document.getElementById("view").innerHTML = `
    <form id="inbound-form" class="max-w-xl rounded-3xl bg-white p-5">
      <h3 class="font-display text-2xl">Simulate an inbound DM or form</h3>
      <p class="mt-2 text-sm text-[#5d6b73]">This posts to <code>/api/webhooks/inbound</code>, the same endpoint ManyChat, Instagram, WhatsApp, or Telegram can call later.</p>
      <label class="mt-4 block text-sm">Channel
        <select name="channel" class="mt-1 w-full rounded-xl border border-[#e2d8c6] px-3 py-2">
          <option value="instagram">Instagram DM</option>
          <option value="form">Form webhook</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="telegram">Telegram</option>
        </select>
      </label>
      <label class="mt-3 block text-sm">Name<input name="name" required class="mt-1 w-full rounded-xl border border-[#e2d8c6] px-3 py-2" /></label>
      <label class="mt-3 block text-sm">Email<input name="email" type="email" class="mt-1 w-full rounded-xl border border-[#e2d8c6] px-3 py-2" /></label>
      <label class="mt-3 block text-sm">Message<textarea name="text" rows="3" required class="mt-1 w-full rounded-xl border border-[#e2d8c6] px-3 py-2"></textarea></label>
      <button class="mt-4 rounded-xl bg-[#0e2a3a] px-4 py-2 text-white">Send inbound message</button>
      <p id="inbound-status" class="mt-3 whitespace-pre-wrap text-sm"></p>
    </form>`;
  document.getElementById("inbound-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const result = await api("/api/webhooks/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    document.getElementById("inbound-status").textContent = result.reply;
  });
}

async function load() {
  document.getElementById("status").textContent = "Loading academy desk…";
  state.data = await api("/api/dashboard");
  renderMetrics(state.data);
  document.getElementById("view-title").textContent = titles[state.view];
  if (state.view === "dashboard") renderDashboard(state.data);
  if (state.view === "leads") renderLeads(state.data);
  if (state.view === "calendar") renderCalendar(state.data);
  if (state.view === "outbox") await renderOutbox();
  if (state.view === "inbound") renderInbound();
  document.getElementById("status").textContent = `${state.data.company} · ${state.data.metrics.leads} setter leads`;
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.getAttribute("data-view");
    load().catch((error) => {
      document.getElementById("status").textContent = error.message;
    });
  });
});

document.getElementById("view").addEventListener("click", async (event) => {
  const leadId = event.target.getAttribute?.("data-lead");
  if (leadId) openLead(leadId).catch((error) => {
    document.getElementById("status").textContent = error.message;
  });
  const appointmentId = event.target.getAttribute?.("data-appt");
  if (appointmentId) {
    await api(`/api/appointments/${appointmentId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: event.target.getAttribute("data-status") }),
    });
    await load();
  }
});

async function runJobs() {
  const result = await api("/api/jobs/run", { method: "POST" });
  document.getElementById("status").textContent = `Jobs ran: ${result.reminders} reminders, ${result.nurtured} nurture, ${result.noShows} no-shows`;
  await load();
}

document.getElementById("run-jobs")?.addEventListener("click", () => runJobs().catch((error) => {
  document.getElementById("status").textContent = error.message;
}));
document.getElementById("run-jobs-mobile")?.addEventListener("click", () => runJobs().catch((error) => {
  document.getElementById("status").textContent = error.message;
}));
async function resetDesk() {
  await api("/api/demo/reset", { method: "POST" });
  await load();
}
document.getElementById("reset-demo")?.addEventListener("click", () => resetDesk().catch((error) => {
  document.getElementById("status").textContent = error.message;
}));
document.getElementById("reset-demo-mobile")?.addEventListener("click", () => resetDesk().catch((error) => {
  document.getElementById("status").textContent = error.message;
}));

load().catch((error) => {
  document.getElementById("status").textContent = error.message;
});
