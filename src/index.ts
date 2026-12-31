import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  bootstrap,
  getLeadDetail,
  handleMessage,
  inboundWebhook,
  listDashboard,
  listOutbox,
  markAppointment,
  resetDemo,
  runJobs,
  startConversation,
  type AppEnv,
} from "./app";
import { createLlmProvider } from "./providers/llm";
import { allowRequest, clientKey, secretsMatch } from "./security";
import { durableObjectSql } from "./storage/adapters";
import { SetterStore } from "./storage/durable";

export { SetterStore };

type Bindings = {
  SETTER: DurableObjectNamespace<SetterStore>;
  AI?: Ai;
  ASSETS: Fetcher;
  STORAGE?: string;
  DEMO_MODE?: string;
  LLM_MODEL?: string;
  INBOUND_WEBHOOK_SECRET?: string;
};

function appEnv(env: Bindings): AppEnv {
  return {
    db: durableObjectSql(env.SETTER.getByName("northline-markets")),
    llm: createLlmProvider(env.AI, env.LLM_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast"),
  };
}

function limited(request: Request, bucket: string, limit: number): boolean {
  return allowRequest(`${bucket}:${clientKey(request)}`, limit, 10 * 60 * 1000);
}

const app = new Hono<{ Bindings: Bindings }>();
app.use("/api/chat/*", cors({ origin: "*", allowMethods: ["POST", "OPTIONS"], allowHeaders: ["Content-Type"] }));
app.use("/api/webhooks/*", cors({ origin: "*", allowMethods: ["POST", "OPTIONS"], allowHeaders: ["Content-Type", "x-inbound-secret"] }));

app.onError((error, c) => {
  console.error(JSON.stringify({ event: "request.error", message: error.message }));
  return c.json({ error: error.message }, 400);
});

app.get("/api/health", async (c) => {
  const runtime = appEnv(c.env);
  await bootstrap(runtime);
  return c.json({
    ok: true,
    service: "course-setter-agent",
    storage: "durable-object-sqlite",
    llm: runtime.llm.name,
    model: runtime.llm.model,
    demoMode: c.env.DEMO_MODE !== "false",
  });
});

app.get("/api/dashboard", async (c) => c.json(await listDashboard(appEnv(c.env))));
app.get("/api/outbox", async (c) => c.json(await listOutbox(appEnv(c.env))));
app.get("/api/leads/:id", async (c) => {
  const detail = await getLeadDetail(appEnv(c.env), c.req.param("id"));
  if (!detail) return c.json({ error: "Lead not found" }, 404);
  return c.json(detail);
});

app.post("/api/chat/start", async (c) => {
  if (!limited(c.req.raw, "chat-start", 30)) return c.json({ error: "Too many requests. Try again shortly." }, 429);
  return c.json(await startConversation(appEnv(c.env), await c.req.json()));
});

app.post("/api/chat/message", async (c) => {
  if (!limited(c.req.raw, "chat-message", 60)) return c.json({ error: "Too many requests. Try again shortly." }, 429);
  const body = await c.req.json<{ leadId?: string; text?: string }>();
  return c.json(await handleMessage(appEnv(c.env), body.leadId ?? "", body.text));
});

app.post("/api/webhooks/inbound", async (c) => {
  if (!limited(c.req.raw, "inbound", 40)) return c.json({ error: "Too many requests. Try again shortly." }, 429);
  const expected = c.env.INBOUND_WEBHOOK_SECRET;
  if (expected) {
    const provided = c.req.header("x-inbound-secret") ?? "";
    if (!secretsMatch(provided, expected)) return c.json({ error: "Unauthorized" }, 401);
  }
  return c.json(await inboundWebhook(appEnv(c.env), await c.req.json()));
});

app.post("/api/appointments/:id/status", async (c) => {
  const body = await c.req.json<{ status?: "showed" | "no_show" | "closed" }>();
  if (!body.status) return c.json({ error: "Status is required." }, 400);
  return c.json(await markAppointment(appEnv(c.env), c.req.param("id"), body.status));
});

app.post("/api/jobs/run", async (c) => {
  if (!limited(c.req.raw, "jobs", 12)) return c.json({ error: "Too many requests. Try again shortly." }, 429);
  return c.json(await runJobs(appEnv(c.env)));
});

app.post("/api/demo/reset", async (c) => {
  await resetDemo(appEnv(c.env));
  return c.json({ ok: true });
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(runJobs(appEnv(env)));
  },
};
