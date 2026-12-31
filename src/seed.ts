import { id, nowIso, type SqlDb } from "./db";
import { scoreLead } from "./domain/scoring";
import { addMinutesIso, upcomingSlotStarts } from "./domain/slots";
import type { QualificationAnswers } from "./domain/types";
import { SCHEMA } from "./schema";

export const COMPANY = {
  name: "Northline Markets Academy",
  city: "Miami",
};

const CLOSERS = [
  { id: "closer-maya", name: "Maya Chen", email: "maya@northline.example", languages: "en,es", timezone: "America/New_York" },
  { id: "closer-diego", name: "Diego Alvarez", email: "diego@northline.example", languages: "es,en", timezone: "America/New_York" },
];

interface SeedLead {
  name: string;
  email: string;
  source: string;
  language: "en" | "es";
  mode: "setter" | "support";
  status: string;
  answers?: QualificationAnswers;
  daysAgo: number;
}

const LEADS: SeedLead[] = [
  { name: "Ava Morales", email: "ava.morales@example.com", source: "website", language: "en", mode: "setter", status: "qualifying", daysAgo: 0 },
  { name: "Luis Ortega", email: "luis.ortega@example.com", source: "instagram", language: "es", mode: "setter", status: "qualifying", daysAgo: 0 },
  { name: "Priya Shah", email: "priya.shah@example.com", source: "form", language: "en", mode: "setter", status: "new", daysAgo: 1 },
  { name: "Mateo Ruiz", email: "mateo.ruiz@example.com", source: "instagram", language: "es", mode: "setter", status: "new", daysAgo: 1 },
  { name: "Hannah Cole", email: "hannah.cole@example.com", source: "website", language: "en", mode: "setter", status: "nurture", daysAgo: 4, answers: warmAnswers() },
  { name: "Sofia Alvarez", email: "sofia.alvarez@example.com", source: "form", language: "es", mode: "setter", status: "nurture", daysAgo: 5, answers: warmAnswers() },
  { name: "Noah Bennett", email: "noah.bennett@example.com", source: "website", language: "en", mode: "setter", status: "nurture", daysAgo: 8, answers: coldAnswers() },
  { name: "Camila Rojas", email: "camila.rojas@example.com", source: "instagram", language: "es", mode: "setter", status: "nurture", daysAgo: 9, answers: coldAnswers() },
  { name: "Ethan Brooks", email: "ethan.brooks@example.com", source: "form", language: "en", mode: "setter", status: "booked", daysAgo: 2, answers: hotAnswers() },
  { name: "Valentina Cruz", email: "valentina.cruz@example.com", source: "website", language: "es", mode: "setter", status: "booked", daysAgo: 2, answers: hotAnswers() },
  { name: "Owen Patel", email: "owen.patel@example.com", source: "instagram", language: "en", mode: "setter", status: "booked", daysAgo: 3, answers: hotAnswers() },
  { name: "Lucia Navarro", email: "lucia.navarro@example.com", source: "form", language: "es", mode: "setter", status: "booked", daysAgo: 1, answers: hotAnswers() },
  { name: "Grace Kim", email: "grace.kim@example.com", source: "website", language: "en", mode: "setter", status: "booked", daysAgo: 3, answers: hotAnswers() },
  { name: "Andres Molina", email: "andres.molina@example.com", source: "instagram", language: "es", mode: "setter", status: "booked", daysAgo: 2, answers: hotAnswers() },
  { name: "Chloe Martin", email: "chloe.martin@example.com", source: "form", language: "en", mode: "setter", status: "showed", daysAgo: 6, answers: hotAnswers() },
  { name: "Diego Herrera", email: "diego.herrera@example.com", source: "website", language: "es", mode: "setter", status: "showed", daysAgo: 7, answers: hotAnswers() },
  { name: "Ryan Foster", email: "ryan.foster@example.com", source: "instagram", language: "en", mode: "setter", status: "showed", daysAgo: 10, answers: hotAnswers() },
  { name: "Elena Vargas", email: "elena.vargas@example.com", source: "form", language: "es", mode: "setter", status: "no_show", daysAgo: 5, answers: hotAnswers() },
  { name: "Jack Sullivan", email: "jack.sullivan@example.com", source: "website", language: "en", mode: "setter", status: "no_show", daysAgo: 6, answers: hotAnswers() },
  { name: "Paula Mendez", email: "paula.mendez@example.com", source: "instagram", language: "es", mode: "setter", status: "no_show", daysAgo: 8, answers: hotAnswers() },
  { name: "Mia Thompson", email: "mia.thompson@example.com", source: "form", language: "en", mode: "setter", status: "closed", daysAgo: 12, answers: hotAnswers() },
  { name: "Carlos Peña", email: "carlos.pena@example.com", source: "website", language: "es", mode: "setter", status: "closed", daysAgo: 14, answers: hotAnswers() },
  { name: "Isla Grant", email: "isla.grant@example.com", source: "instagram", language: "en", mode: "setter", status: "closed", daysAgo: 16, answers: hotAnswers() },
  { name: "Bruno Silva", email: "bruno.silva@example.com", source: "form", language: "es", mode: "setter", status: "lost", daysAgo: 20, answers: coldAnswers() },
  { name: "Nora Blake", email: "nora.blake@example.com", source: "website", language: "en", mode: "setter", status: "nurture", daysAgo: 18, answers: warmAnswers() },
  { name: "Tomas Iglesias", email: "tomas.iglesias@example.com", source: "instagram", language: "es", mode: "setter", status: "nurture", daysAgo: 21, answers: coldAnswers() },
  { name: "Keisha Ward", email: "keisha.ward@example.com", source: "form", language: "en", mode: "support", status: "support", daysAgo: 11 },
  { name: "Marcos Leon", email: "marcos.leon@example.com", source: "website", language: "es", mode: "support", status: "support", daysAgo: 9 },
  { name: "Ivy Chen", email: "ivy.chen@example.com", source: "instagram", language: "en", mode: "support", status: "support", daysAgo: 4 },
  { name: "Renata Diaz", email: "renata.diaz@example.com", source: "form", language: "es", mode: "support", status: "support", daysAgo: 2 },
];

function hotAnswers(): QualificationAnswers {
  return {
    experience: "intermediate",
    capitalRange: "5_20k",
    goal: "process",
    timeCommitment: "6h_plus",
    educationBudget: "1500_3000",
    timeline: "this_month",
    decisionMaker: "self",
  };
}

function warmAnswers(): QualificationAnswers {
  return {
    experience: "beginner",
    capitalRange: "1_5k",
    goal: "skill",
    timeCommitment: "3_6h",
    educationBudget: "500_1500",
    timeline: "1_3_months",
    decisionMaker: "shared",
  };
}

function coldAnswers(): QualificationAnswers {
  return {
    experience: "none",
    capitalRange: "under_1k",
    goal: "income_seeking",
    timeCommitment: "under_3h",
    educationBudget: "under_500",
    timeline: "later",
    decisionMaker: "other",
  };
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export function seedLeadCount(): number {
  return LEADS.length;
}

export async function ensureSlots(db: SqlDb): Promise<void> {
  const starts = upcomingSlotStarts();
  for (const closer of CLOSERS) {
    for (const startsAt of starts) {
      await db.prepare(
        "INSERT OR IGNORE INTO slots (id, closer_id, starts_at, ends_at, lead_id) VALUES (?, ?, ?, ?, NULL)",
      ).bind(`${closer.id}-${startsAt}`, closer.id, startsAt, addMinutesIso(startsAt, 45)).run();
    }
  }
}

export async function ensureSeeded(db: SqlDb): Promise<void> {
  await db.exec?.(SCHEMA);
  const existing = await db.prepare("SELECT COUNT(*) AS count FROM leads").first<{ count: number }>();
  if ((existing?.count ?? 0) > 0) {
    await ensureSlots(db);
    return;
  }
  await resetDemo(db);
}

export async function resetDemo(db: SqlDb): Promise<void> {
  await db.exec?.(SCHEMA);
  for (const table of ["escalations", "outbox", "appointments", "messages", "slots", "leads", "closers", "settings"]) {
    await db.prepare(`DELETE FROM ${table}`).run();
  }

  const now = nowIso();
  await db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").bind("company", COMPANY.name).run();
  for (const closer of CLOSERS) {
    await db.prepare(
      "INSERT INTO closers (id, name, email, languages, timezone) VALUES (?, ?, ?, ?, ?)",
    ).bind(closer.id, closer.name, closer.email, closer.languages, closer.timezone).run();
  }
  await ensureSlots(db);

  const openSlots = await db.prepare(
    "SELECT id, closer_id, starts_at, ends_at FROM slots WHERE lead_id IS NULL ORDER BY starts_at ASC",
  ).all<{ id: string; closer_id: string; starts_at: string; ends_at: string }>();
  let slotIndex = 0;

  for (const item of LEADS) {
    const leadId = id();
    const created = daysAgoIso(item.daysAgo);
    const scored = item.answers ? scoreLead(item.answers, item.language) : null;
    await db.prepare(
      `INSERT INTO leads (
        id, name, email, phone, source, language, mode, status, experience, capital_range, goal,
        time_commitment, education_budget, timeline, decision_maker, score, score_band, score_rationale,
        pending_field, offered_slots, nurture_step, last_contact_at, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
    ).bind(
      leadId,
      item.name,
      item.email,
      item.source,
      item.language,
      item.mode,
      item.status,
      item.answers?.experience ?? null,
      item.answers?.capitalRange ?? null,
      item.answers?.goal ?? null,
      item.answers?.timeCommitment ?? null,
      item.answers?.educationBudget ?? null,
      item.answers?.timeline ?? null,
      item.answers?.decisionMaker ?? null,
      scored?.score ?? null,
      scored?.band ?? null,
      scored?.rationale ?? null,
      item.status === "qualifying" ? "experience" : null,
      item.status === "nurture" ? 1 : 0,
      created,
      created,
      now,
    ).run();

    await db.prepare(
      "INSERT INTO messages (id, lead_id, role, body, language, llm_source, guardrail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(
      id(),
      leadId,
      "assistant",
      item.language === "es"
        ? "Hola, soy el asistente de Northline Markets Academy. ¿En qué te ayudo?"
        : "Hi, I am the Northline Markets Academy assistant. How can I help?",
      item.language,
      "seed",
      "pass",
      created,
    ).run();

    if (["booked", "showed", "no_show", "closed"].includes(item.status)) {
      const slot = openSlots.results[slotIndex];
      slotIndex += 1;
      if (!slot) continue;
      await db.prepare("UPDATE slots SET lead_id = ? WHERE id = ? AND lead_id IS NULL").bind(leadId, slot.id).run();
      const appointmentStatus = item.status === "booked" ? "booked" : item.status === "no_show" ? "no_show" : "showed";
      const startsAt = item.status === "booked"
        ? slot.starts_at
        : daysAgoIso(Math.max(item.daysAgo - 1, 1));
      await db.prepare(
        `INSERT INTO appointments (
          id, lead_id, closer_id, slot_id, starts_at, ends_at, status,
          reminder_24h_sent, reminder_1h_sent, noshow_followup_sent, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        id(),
        leadId,
        slot.closer_id,
        slot.id,
        startsAt,
        addMinutesIso(startsAt, 45),
        appointmentStatus,
        item.status === "booked" ? 0 : 1,
        item.status === "booked" ? 0 : 1,
        item.status === "no_show" ? 1 : 0,
        created,
        now,
      ).run();
    }
  }
}
