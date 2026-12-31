const log = document.getElementById("chat-log");
let leadId = null;

function addBubble(role, text) {
  const item = document.createElement("p");
  item.className = role === "assistant" ? "rounded-2xl bg-[#f3efe6] px-3 py-2" : "rounded-2xl border border-[#e2d8c6] px-3 py-2";
  item.textContent = text;
  log.appendChild(item);
  log.scrollTop = log.scrollHeight;
}

async function startChat(payload) {
  const response = await fetch("/api/chat/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not start chat");
  leadId = data.lead.id;
  addBubble("assistant", data.reply);
  return data;
}

async function sendChat(text) {
  if (!leadId) {
    await startChat({ name: "Website visitor", source: "website", text });
    return;
  }
  addBubble("user", text);
  const response = await fetch("/api/chat/message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ leadId, text }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not send message");
  addBubble("assistant", data.reply);
}

document.getElementById("chat-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.getElementById("chat-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  try {
    await sendChat(text);
  } catch (error) {
    addBubble("assistant", error.message);
  }
});

document.getElementById("lead-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    const text = data.message || "Hello, I want to learn more.";
    addBubble("user", text);
    const result = await startChat({
      name: data.name,
      email: data.email,
      source: "form",
      text,
    });
    document.getElementById("form-status").textContent = "The setter replied in the chat.";
    form.reset();
    return result;
  } catch (error) {
    document.getElementById("form-status").textContent = error.message;
  }
});

startChat({ name: "Website visitor", source: "website" }).catch((error) => addBubble("assistant", error.message));
