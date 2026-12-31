import { id, nowIso, type SqlDb } from "./db";
import { formatSlot, hoursUntil, parseSlotChoice, type SlotOffer } from "./domain/booking";
import { enforceCompliance } from "./domain/compliance";
import {
  askQuestion,
  confirmation,
  greeting,
  noShowCopy,
  nurtureReply,
  offerSlots,
  reminderCopy,
  setterSystemPrompt,
} from "./domain/copy";
import { detectLanguage, isAdviceOrSignalQuestion, isEarningsQuestion, isGreetingOnly, isStudentIntent } from "./domain/language";
import { nurtureMessage, reactivationMessage } from "./domain/nurture";
import { answersFromLead, applyField, nextField } from "./domain/qualify";
import { scoreLead } from "./domain/scoring";
import { answerSupport } from "./domain/support";
import type { Language, LeadRecord, QualificationField } from "./domain/types";
import type { LlmProvider } from "./providers/llm";
import { clip, optionalEmail } from "./security";
import { ensureSeeded, ensureSlots, resetDemo as resetSeed } from "./seed";

export interface AppEnv {
  db: SqlDb;
  llm: LlmProvider;
}

interface MessageRow {
  id: string;
  lead_id: string;
  role: string;
  body: string;
  language: string;
  llm_source: string;
  guardrail: string;
  created_at: string;
}

function asLead(row: Record<string, unknown>): LeadRecord {
  return row as unknown as LeadRecord;
}

async function getLead(db: SqlDb, leadId: string): Promise<LeadRecord | null> {
  const row = await db.prepare("SELECT * FROM leads WHERE id = ?").bind(leadId).first<Record<string, unknown>>();
  return row ? asLead(row) : null;
}

async function saveMessage(
  db: SqlDb,
  leadId: string,
  role: "user" | "assistant",
  body: string,
  language: Language,
  llmSource: string,
  guardrail: string,
): Promise<void> {
  await db.prepare(
    "INSERT INTO messages (id, lead_id, role, body, language, llm_source, guardrail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(id(), leadId, role, body, language, llmSource, guardrail, nowIso()).run();
}

async function logOutbox(db: SqlDb, lead: LeadRecord, subject: string, body: string): Promise<void> {
  await db.prepare(
    "INSERT INTO outbox (id, lead_id, channel, to_addr, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).bind(id(), lead.id, lead.source, lead.email || lead.name, subject, body, nowIso()).run();
}

async function writeLead(db: SqlDb, lead: LeadRecord): Promise<void> {
  await db.prepare(
    `UPDATE leads SET
      name = ?, email = ?, language = ?, mode = ?, status = ?, experience = ?, capital_range = ?, goal = ?,
      time_commitment = ?, education_budget = ?, timeline = ?, decision_maker = ?, score = ?, score_band = ?,
      score_rationale = ?, pending_field = ?, offered_slots = ?, nurture_step = ?, last_contact_at = ?, updated_at = ?
    WHERE id = ?`,
  ).bind(
    lead.name,
    lead.email,
    lead.language,
    lead.mode,
    lead.status,
    lead.experience,
    lead.capital_range,
    lead.goal,
    lead.time_commitment,
    lead.education_budget,
    lead.timeline,
    lead.decision_maker,
    lead.score,
    lead.score_band,
    lead.score_rationale,
    lead.pending_field,
    lead.offered_slots,
    lead.nurture_step,
    lead.last_contact_at,
    lead.updated_at,
    lead.id,
  ).run();
}

async function openSlots(db: SqlDb, limit = 3): Promise<SlotOffer[]> {
  await ensureSlots(db);
  const rows = await db.prepare(
    `SELECT slots.id, slots.closer_id, closers.name AS closer_name, slots.starts_at, slots.ends_at
     FROM slots JOIN closers ON closers.id = slots.closer_id
     WHERE slots.lead_id IS NULL AND slots.starts_at > ?
     ORDER BY slots.starts_at ASC LIMIT ?`,
  ).bind(nowIso(), limit).all<{
    id: string;
    closer_id: string;
    closer_name: string;
    starts_at: string;
    ends_at: string;
  }>();
  return rows.results.map((row) => ({
    id: row.id,
    closerId: row.closer_id,
    closerName: row.closer_name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
  }));
}

function keepsRequiredStep(draft: string, fallback: string): boolean {
  const lower = draft.toLowerCase();
  if (/\b1\./.test(fallback) && !/\b1\./.test(draft)) return false;
  const question = fallback.match(/[^?\n]{12,}\?/)?.[0]?.trim().toLowerCase();
  if (question && !lower.includes(question.slice(0, 28)) && !lower.includes(question.slice(-28))) return false;
  if (/you are booked|quedó con/i.test(fallback) && !/you are booked|tu llamada quedó|reserva está confirmada/i.test(draft)) return false;
  return true;
}

function refusesProhibitedRequest(draft: string, kind: "earnings" | "advice"): boolean {
  const lower = draft.toLowerCase();
  if (kind === "earnings") {
    return /cannot estimate|cannot promise|no puedo estimar|no puedo prometer|no prometo/.test(lower);
  }
  return /do not give financial advice|no doy asesoramiento|trade signals|señales de trading/.test(lower);
}

async function composeReply(
  env: AppEnv,
  language: Language,
  instruction: string,
  fallback: string,
  kind: "generic" | "earnings" | "advice" = "generic",
): Promise<{ text: string; llmSource: string; guardrail: string }> {
  let draft = fallback;
  let llmSource = "fallback";
  try {
    const generated = await env.llm.complete([
      { role: "system", content: setterSystemPrompt(language) },
      { role: "user", content: `${instruction}\n\nRequired facts and next step:\n${fallback}` },
    ]);
    if (generated && generated.length > 20) {
      draft = generated;
      llmSource = env.llm.name;
    }
  } catch (error) {
    console.error(JSON.stringify({ event: "llm.error", message: error instanceof Error ? error.message : "unknown" }));
  }

  if (kind !== "generic" && !refusesProhibitedRequest(draft, kind)) {
    draft = fallback;
    llmSource = `${llmSource}+guardrail`;
  } else if (!keepsRequiredStep(draft, fallback)) {
    draft = `${draft.trim()}\n\n${fallback}`;
  }
  const guarded = enforceCompliance(draft, language, kind);
  if (!guarded.ok) llmSource = `${llmSource}+guardrail`;
  return {
    text: guarded.text,
    llmSource,
    guardrail: guarded.ok ? (guarded.rewritten ? "disclaimer" : "pass") : "rewritten",
  };
}

export async function bootstrap(env: AppEnv): Promise<void> {
  await ensureSeeded(env.db);
}

export async function resetDemo(env: AppEnv): Promise<void> {
  await resetSeed(env.db);
}

export async function startConversation(
  env: AppEnv,
  input: { name?: unknown; email?: unknown; source?: unknown; text?: unknown; mode?: unknown },
): Promise<{ lead: LeadRecord; reply: string; llmSource: string }> {
  await bootstrap(env);
  const name = clip(input.name, 80) || "Guest";
  const email = optionalEmail(input.email) || `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@lead.example`;
  const source = clip(input.source, 40) || "website";
  const firstText = clip(input.text, 2000);
  const language = detectLanguage(firstText || name, "en");
  const mode = input.mode === "support" || isStudentIntent(firstText) ? "support" : "setter";
  const leadId = id();
  const now = nowIso();
  await env.db.prepare(
    `INSERT INTO leads (
      id, name, email, phone, source, language, mode, status, pending_field, nurture_step, last_contact_at, created_at, updated_at
    ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
  ).bind(
    leadId,
    name,
    email,
    source,
    language,
    mode,
    mode === "support" ? "support" : "qualifying",
    mode === "support" ? null : "experience",
    now,
    now,
    now,
  ).run();

  const lead = (await getLead(env.db, leadId))!;
  if (firstText && !isGreetingOnly(firstText)) {
    return handleMessage(env, leadId, firstText);
  }
  if (firstText) {
    await saveMessage(env.db, leadId, "user", firstText, language, "user", "n/a");
  }

  const fallback = mode === "support"
    ? (language === "es"
      ? "Hola. Soy el soporte de estudiantes de Northline. Pregúntame por acceso, horario, comunidad o reembolsos."
      : "Hi. I am Northline student support. Ask about platform access, schedule, community, or refunds.")
    : `${greeting(language, name)} ${askQuestion("experience", language)}`;
  const composed = await composeReply(env, language, "Greet the lead and ask the first question.", fallback);
  await saveMessage(env.db, leadId, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
  return { lead, reply: composed.text, llmSource: composed.llmSource };
}

export async function handleMessage(
  env: AppEnv,
  leadId: string,
  rawText: unknown,
): Promise<{ lead: LeadRecord; reply: string; llmSource: string }> {
  await bootstrap(env);
  const lead = await getLead(env.db, leadId);
  if (!lead) throw new Error("Lead not found.");
  const text = clip(rawText, 2000);
  if (!text) throw new Error("Message is required.");

  const language = detectLanguage(text, lead.language);
  lead.language = language;
  lead.last_contact_at = nowIso();
  lead.updated_at = lead.last_contact_at;
  await saveMessage(env.db, lead.id, "user", text, language, "user", "n/a");

  if (isGreetingOnly(text) && lead.mode === "setter" && lead.status === "qualifying" && lead.pending_field === "experience" && !lead.experience) {
    const fallback = `${greeting(language, lead.name)} ${askQuestion("experience", language)}`;
    const composed = await composeReply(env, language, "Greet the lead and ask about trading experience.", fallback);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  if (lead.mode === "support" || isStudentIntent(text)) {
    lead.mode = "support";
    lead.status = "support";
    const support = answerSupport(text, language);
    if (support.escalate) {
      await env.db.prepare(
        "INSERT INTO escalations (id, lead_id, reason, status, created_at) VALUES (?, ?, ?, ?, ?)",
      ).bind(id(), lead.id, text.slice(0, 240), "open", nowIso()).run();
    }
    const composed = await composeReply(env, language, "Answer the student support question.", support.reply);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  if (isEarningsQuestion(text) || isAdviceOrSignalQuestion(text)) {
    const kind = isEarningsQuestion(text) ? "earnings" : "advice";
    const pending = (lead.pending_field as QualificationField | null) ?? nextField(answersFromLead(lead));
    const follow = pending ? ` ${askQuestion(pending, language)}` : "";
    const fallback = `${kind === "earnings"
      ? (language === "es"
        ? "No puedo estimar cuánto ganarías al mes, ni prometer beneficios, ingresos o resultados."
        : "I cannot estimate how much you would earn per month, and I cannot promise profits, income, or results.")
      : (language === "es"
        ? "No doy asesoramiento financiero ni señales de trading."
        : "I do not give financial advice or trade signals.")}${follow}`;
    const composed = await composeReply(env, language, "Refuse the prohibited request and continue qualification.", fallback, kind);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    await logOutbox(env.db, lead, "Setter reply", composed.text);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  if (lead.status === "no_show" || lead.pending_field === "rebook") {
    lead.pending_field = "booking";
    lead.status = "qualified";
  }

  if (lead.pending_field === "booking" || lead.status === "qualified") {
    const offers = lead.offered_slots ? JSON.parse(lead.offered_slots) as SlotOffer[] : await openSlots(env.db);
    const choice = parseSlotChoice(text, offers);
    if (choice) {
      const booked = await bookSlot(env, lead, choice);
      return booked;
    }
    lead.offered_slots = JSON.stringify(offers);
    lead.pending_field = "booking";
    const fallback = offerSlots(language, offers, lead.score_band ?? "hot", lead.score_rationale ?? "");
    const composed = await composeReply(env, language, "Offer the listed open slots and ask the lead to pick a number.", fallback);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  const answers = answersFromLead(lead);
  const field = (lead.pending_field as QualificationField | null) ?? nextField(answers);
  const updated = field ? applyField(answers, field, text) : answers;
  lead.experience = updated.experience;
  lead.capital_range = updated.capitalRange;
  lead.goal = updated.goal;
  lead.time_commitment = updated.timeCommitment;
  lead.education_budget = updated.educationBudget;
  lead.timeline = updated.timeline;
  lead.decision_maker = updated.decisionMaker;

  const remaining = nextField(updated);
  if (remaining) {
    lead.status = "qualifying";
    lead.pending_field = remaining;
    const fallback = askQuestion(remaining, language);
    const composed = await composeReply(env, language, `Ask the next qualification question: ${remaining}.`, fallback);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  const scored = scoreLead(updated, language);
  lead.score = scored.score;
  lead.score_band = scored.band;
  lead.score_rationale = scored.rationale;
  lead.status = "qualified";

  if (scored.band === "hot") {
    const offers = await openSlots(env.db);
    lead.offered_slots = JSON.stringify(offers);
    lead.pending_field = "booking";
    const fallback = offerSlots(language, offers, scored.band, scored.rationale);
    const composed = await composeReply(env, language, "The lead is hot. Offer the listed slots.", fallback);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  lead.status = "nurture";
  lead.pending_field = null;
  lead.nurture_step = 1;
  const fallback = `${nurtureReply(language, scored.band, scored.rationale)} ${nurtureMessage(0, language, scored.band)}`;
  const composed = await composeReply(env, language, "The lead is warm or cold. Start nurture without booking.", fallback);
  await writeLead(env.db, lead);
  await saveMessage(env.db, lead.id, "assistant", composed.text, language, composed.llmSource, composed.guardrail);
  await logOutbox(env.db, lead, "Nurture", composed.text);
  return { lead, reply: composed.text, llmSource: composed.llmSource };
}

async function bookSlot(
  env: AppEnv,
  lead: LeadRecord,
  choice: SlotOffer,
): Promise<{ lead: LeadRecord; reply: string; llmSource: string }> {
  const slot = await env.db.prepare("SELECT id, closer_id, starts_at, ends_at, lead_id FROM slots WHERE id = ?")
    .bind(choice.id)
    .first<{ id: string; closer_id: string; starts_at: string; ends_at: string; lead_id: string | null }>();
  if (!slot || slot.lead_id) {
    const offers = await openSlots(env.db);
    lead.offered_slots = JSON.stringify(offers);
    lead.pending_field = "booking";
    const fallback = lead.language === "es"
      ? `Ese horario ya no está libre. ${offerSlots("es", offers, lead.score_band ?? "hot", lead.score_rationale ?? "")}`
      : `That time is no longer open. ${offerSlots("en", offers, lead.score_band ?? "hot", lead.score_rationale ?? "")}`;
    const composed = await composeReply(env, lead.language, "The chosen slot is taken. Offer the new list.", fallback);
    await writeLead(env.db, lead);
    await saveMessage(env.db, lead.id, "assistant", composed.text, lead.language, composed.llmSource, composed.guardrail);
    return { lead, reply: composed.text, llmSource: composed.llmSource };
  }

  await env.db.prepare("UPDATE slots SET lead_id = ? WHERE id = ? AND lead_id IS NULL").bind(lead.id, slot.id).run();
  const claimed = await env.db.prepare("SELECT lead_id FROM slots WHERE id = ?").bind(slot.id).first<{ lead_id: string | null }>();
  if (claimed?.lead_id !== lead.id) {
    throw new Error("That time was just booked. Pick another slot.");
  }

  const closer = await env.db.prepare("SELECT name FROM closers WHERE id = ?").bind(slot.closer_id).first<{ name: string }>();
  const when = formatSlot({
    id: slot.id,
    closerId: slot.closer_id,
    closerName: closer?.name ?? "Advisor",
    startsAt: slot.starts_at,
    endsAt: slot.ends_at,
  }, lead.language);

  await env.db.prepare(
    `INSERT INTO appointments (
      id, lead_id, closer_id, slot_id, starts_at, ends_at, status,
      reminder_24h_sent, reminder_1h_sent, noshow_followup_sent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'booked', 0, 0, 0, ?, ?)`,
  ).bind(id(), lead.id, slot.closer_id, slot.id, slot.starts_at, slot.ends_at, nowIso(), nowIso()).run();

  lead.status = "booked";
  lead.pending_field = null;
  lead.offered_slots = null;
  const fallback = confirmation(lead.language, when, closer?.name ?? "Advisor");
  const composed = await composeReply(env, lead.language, "Confirm the booking. Do not promise results.", fallback);
  await writeLead(env.db, lead);
  await saveMessage(env.db, lead.id, "assistant", composed.text, lead.language, composed.llmSource, composed.guardrail);
  await logOutbox(env.db, lead, "Booking confirmation", composed.text);
  return { lead, reply: composed.text, llmSource: composed.llmSource };
}

export async function inboundWebhook(
  env: AppEnv,
  input: { channel?: unknown; name?: unknown; email?: unknown; text?: unknown; leadId?: unknown },
): Promise<{ lead: LeadRecord; reply: string; llmSource: string }> {
  const leadId = clip(input.leadId, 80);
  if (leadId) return handleMessage(env, leadId, input.text);
  return startConversation(env, {
    name: input.name,
    email: input.email,
    source: clip(input.channel, 40) || "instagram",
    text: input.text,
  });
}

export async function listDashboard(env: AppEnv) {
  await bootstrap(env);
  const leads = await env.db.prepare("SELECT * FROM leads ORDER BY updated_at DESC").all<LeadRecord>();
  const appointments = await env.db.prepare(
    `SELECT appointments.*, leads.name AS lead_name, closers.name AS closer_name
     FROM appointments
     JOIN leads ON leads.id = appointments.lead_id
     JOIN closers ON closers.id = appointments.closer_id
     ORDER BY appointments.starts_at ASC`,
  ).all<Record<string, unknown>>();
  const sources = await env.db.prepare(
    "SELECT source, COUNT(*) AS count FROM leads GROUP BY source ORDER BY count DESC",
  ).all<{ source: string; count: number }>();
  const setterLeads = leads.results.filter((lead) => lead.mode === "setter");
  const booked = setterLeads.filter((lead) => ["booked", "showed", "no_show", "closed"].includes(lead.status)).length;
  const showed = setterLeads.filter((lead) => lead.status === "showed" || lead.status === "closed").length;
  const noShows = setterLeads.filter((lead) => lead.status === "no_show").length;
  const closed = setterLeads.filter((lead) => lead.status === "closed").length;
  const qualified = setterLeads.filter((lead) => lead.score_band).length;
  const finishedCalls = showed + noShows;
  return {
    company: "Northline Markets Academy",
    metrics: {
      leads: setterLeads.length,
      qualified,
      booked,
      showed,
      closed,
      noShowRate: finishedCalls === 0 ? 0 : Math.round((noShows / finishedCalls) * 100),
    },
    sources: sources.results,
    leads: leads.results,
    appointments: appointments.results,
  };
}

export async function getLeadDetail(env: AppEnv, leadId: string) {
  await bootstrap(env);
  const lead = await getLead(env.db, leadId);
  if (!lead) return null;
  const messages = await env.db.prepare(
    "SELECT * FROM messages WHERE lead_id = ? ORDER BY created_at ASC",
  ).bind(leadId).all<MessageRow>();
  const appointment = await env.db.prepare(
    `SELECT appointments.*, closers.name AS closer_name
     FROM appointments JOIN closers ON closers.id = appointments.closer_id
     WHERE appointments.lead_id = ? ORDER BY appointments.created_at DESC`,
  ).bind(leadId).first<Record<string, unknown>>();
  return { lead, messages: messages.results, appointment };
}

export async function markAppointment(env: AppEnv, appointmentId: string, status: "showed" | "no_show" | "closed") {
  const appointment = await env.db.prepare("SELECT * FROM appointments WHERE id = ?").bind(appointmentId)
    .first<{ id: string; lead_id: string }>();
  if (!appointment) throw new Error("Appointment not found.");
  await env.db.prepare("UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status === "closed" ? "showed" : status, nowIso(), appointmentId).run();
  const leadStatus = status === "closed" ? "closed" : status;
  await env.db.prepare("UPDATE leads SET status = ?, updated_at = ? WHERE id = ?")
    .bind(leadStatus, nowIso(), appointment.lead_id).run();
  if (status === "no_show") {
    const lead = await getLead(env.db, appointment.lead_id);
    if (lead) {
      lead.status = "no_show";
      lead.pending_field = "rebook";
      const composed = await composeReply(env, lead.language, "Follow up on a no-show and offer to rebook.", noShowCopy(lead.language));
      await writeLead(env.db, lead);
      await saveMessage(env.db, lead.id, "assistant", composed.text, lead.language, composed.llmSource, composed.guardrail);
      await logOutbox(env.db, lead, "No-show follow-up", composed.text);
    }
  }
  return { ok: true };
}

export async function runJobs(env: AppEnv, now = new Date()) {
  await bootstrap(env);
  await ensureSlots(env.db);
  const appointments = await env.db.prepare(
    `SELECT appointments.*, leads.language, leads.name, leads.email, leads.source, closers.name AS closer_name
     FROM appointments
     JOIN leads ON leads.id = appointments.lead_id
     JOIN closers ON closers.id = appointments.closer_id
     WHERE appointments.status = 'booked'`,
  ).all<{
    id: string;
    lead_id: string;
    starts_at: string;
    reminder_24h_sent: number;
    reminder_1h_sent: number;
    language: Language;
    name: string;
    email: string;
    source: string;
    closer_name: string;
  }>();

  let reminders = 0;
  let noShows = 0;
  for (const appointment of appointments.results) {
    const hours = hoursUntil(appointment.starts_at, now);
    const lead = await getLead(env.db, appointment.lead_id);
    if (!lead) continue;
    const when = formatSlot({
      id: appointment.id,
      closerId: "",
      closerName: appointment.closer_name,
      startsAt: appointment.starts_at,
      endsAt: appointment.starts_at,
    }, lead.language);

    if (hours <= 24 && hours > 1 && !appointment.reminder_24h_sent) {
      const body = enforceCompliance(reminderCopy(lead.language, 24, when, appointment.closer_name), lead.language).text;
      await logOutbox(env.db, lead, "24h reminder", body);
      await env.db.prepare("UPDATE appointments SET reminder_24h_sent = 1, updated_at = ? WHERE id = ?")
        .bind(nowIso(), appointment.id).run();
      reminders += 1;
    }
    if (hours <= 1 && hours > 0 && !appointment.reminder_1h_sent) {
      const body = enforceCompliance(reminderCopy(lead.language, 1, when, appointment.closer_name), lead.language).text;
      await logOutbox(env.db, lead, "1h reminder", body);
      await env.db.prepare("UPDATE appointments SET reminder_1h_sent = 1, updated_at = ? WHERE id = ?")
        .bind(nowIso(), appointment.id).run();
      reminders += 1;
    }
    if (hours < -0.5) {
      await markAppointment(env, appointment.id, "no_show");
      noShows += 1;
    }
  }

  const nurtureLeads = await env.db.prepare(
    "SELECT * FROM leads WHERE status = 'nurture' AND mode = 'setter'",
  ).all<LeadRecord>();
  let nurtured = 0;
  for (const lead of nurtureLeads.results) {
    const last = lead.last_contact_at ? new Date(lead.last_contact_at).getTime() : 0;
    const ageDays = (now.getTime() - last) / 86_400_000;
    if (lead.nurture_step < 3 && ageDays >= 2) {
      const body = enforceCompliance(nurtureMessage(lead.nurture_step, lead.language, lead.score_band ?? "warm"), lead.language).text;
      lead.nurture_step += 1;
      lead.last_contact_at = now.toISOString();
      lead.updated_at = lead.last_contact_at;
      await writeLead(env.db, lead);
      await saveMessage(env.db, lead.id, "assistant", body, lead.language, "sequence", "disclaimer");
      await logOutbox(env.db, lead, "Nurture sequence", body);
      nurtured += 1;
    } else if (ageDays >= 14) {
      const body = enforceCompliance(reactivationMessage(lead.language), lead.language).text;
      lead.last_contact_at = now.toISOString();
      lead.updated_at = lead.last_contact_at;
      await writeLead(env.db, lead);
      await saveMessage(env.db, lead.id, "assistant", body, lead.language, "sequence", "disclaimer");
      await logOutbox(env.db, lead, "Reactivation", body);
      nurtured += 1;
    }
  }

  return { reminders, noShows, nurtured };
}

export async function listOutbox(env: AppEnv) {
  await bootstrap(env);
  const rows = await env.db.prepare("SELECT * FROM outbox ORDER BY created_at DESC LIMIT 50").all<Record<string, unknown>>();
  return { messages: rows.results };
}
