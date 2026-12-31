const log = document.getElementById("support-log");
let leadId = null;

function addBubble(role, text) {
  const item = document.createElement("p");
  item.className = role === "assistant" ? "rounded-2xl bg-[#f3efe6] px-3 py-2" : "rounded-2xl border border-[#e2d8c6] px-3 py-2";
  item.textContent = text;
  log.appendChild(item);
}

async function boot() {
  const response = await fetch("/api/chat/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Enrolled student", source: "support", mode: "support" }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not start support");
  leadId = data.lead.id;
  addBubble("assistant", data.reply);
}

document.getElementById("support-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.getElementById("support-input");
  const text = input.value.trim();
  if (!text || !leadId) return;
  input.value = "";
  addBubble("user", text);
  try {
    const response = await fetch("/api/chat/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, text }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not send the support message");
    addBubble("assistant", data.reply);
  } catch (error) {
    addBubble("assistant", error.message);
  }
});

boot().catch((error) => addBubble("assistant", error.message));
