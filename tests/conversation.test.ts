import { afterEach, describe, expect, it } from "vitest";
import { handleMessage, startConversation } from "../src/app";
import { openTestEnv } from "./helpers";

const opened: Array<{ close: () => void }> = [];

afterEach(() => {
  while (opened.length) opened.pop()?.close();
});

async function qualifyAndBook(language: "en" | "es") {
  const env = await openTestEnv();
  opened.push(env);
  const start = await startConversation(env, {
    name: language === "es" ? "Lucia Demo" : "Ava Demo",
    email: language === "es" ? "lucia.demo@example.com" : "ava.demo@example.com",
    source: "website",
    text: language === "es" ? "Hola" : "Hello",
  });

  const answers = language === "es"
    ? [
      "Soy principiante, llevo 6 meses en demo",
      "Unos 8000 dólares",
      "Quiero construir un proceso y cuidar el riesgo",
      "6 horas a la semana",
      "Presupuesto de 2000 para la formación",
      "Este mes",
      "Yo decido",
      "1",
    ]
    : [
      "I am a beginner with 6 months of paper trading",
      "About $8,000",
      "I want to build a process and manage risk",
      "6 hours a week",
      "$2,000 for education",
      "This month",
      "I decide myself",
      "1",
    ];

  let last = start;
  for (const answer of answers) {
    last = await handleMessage(env, start.lead.id, answer);
  }
  return { env, last };
}

describe("qualification conversations", () => {
  it("books an English hot lead after a full qualification", async () => {
    const { last } = await qualifyAndBook("en");
    expect(last.lead.score_band).toBe("hot");
    expect(last.lead.status).toBe("booked");
    expect(last.reply).toMatch(/You are booked/i);
    expect(last.reply).toMatch(/Risk disclaimer/);
  });

  it("books a Spanish hot lead after a full qualification", async () => {
    const { last } = await qualifyAndBook("es");
    expect(last.lead.language).toBe("es");
    expect(last.lead.status).toBe("booked");
    expect(last.reply).toMatch(/Aviso de riesgo/);
  });

  it("answers an earnings question without promising income", async () => {
    const env = await openTestEnv();
    opened.push(env);
    const start = await startConversation(env, { name: "Sam", email: "sam@example.com", text: "Hello" });
    const reply = await handleMessage(env, start.lead.id, "how much will I earn per month?");
    expect(reply.reply.toLowerCase()).toMatch(/cannot estimate|cannot promise/);
    expect(reply.reply.toLowerCase()).not.toMatch(/you will earn|guaranteed/);
    expect(reply.reply).toMatch(/Risk disclaimer/);
  });

  it("rewrites a model reply that promises monthly earnings", async () => {
    const env = await openTestEnv();
    opened.push(env);
    env.llm = {
      name: "workers-ai",
      model: "test",
      async complete() {
        return "You will earn $4,000 per month if you join today.";
      },
    };
    const start = await startConversation(env, { name: "Sam", email: "sam@example.com", text: "Hello" });
    const reply = await handleMessage(env, start.lead.id, "how much will I earn per month?");
    expect(reply.reply.toLowerCase()).toMatch(/cannot estimate|cannot promise/);
    expect(reply.reply.toLowerCase()).not.toMatch(/you will earn|\$4,000|4000/);
    expect(reply.reply).toMatch(/Risk disclaimer/);
  });

  it("refuses to double-book the same closer slot", async () => {
    const first = await qualifyAndBook("en");
    const slotId = (await first.env.db.prepare("SELECT slot_id FROM appointments WHERE lead_id = ?").bind(first.last.lead.id).first<{ slot_id: string }>())?.slot_id;
    expect(slotId).toBeTruthy();
    const second = await startConversation(first.env, { name: "Other", email: "other@example.com", text: "Hello" });
    for (const answer of [
      "intermediate experience",
      "$12,000",
      "build a process",
      "8 hours a week",
      "$2500",
      "this month",
      "I decide myself",
    ]) {
      await handleMessage(first.env, second.lead.id, answer);
    }
    const taken = await first.env.db.prepare("SELECT lead_id FROM slots WHERE id = ?").bind(slotId).first<{ lead_id: string }>();
    expect(taken?.lead_id).toBe(first.last.lead.id);
  });
});
