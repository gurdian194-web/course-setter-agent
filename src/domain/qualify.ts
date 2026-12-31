import type { Language, QualificationAnswers, QualificationField } from "./types";
import { QUALIFICATION_FIELDS } from "./types";

export function emptyAnswers(): QualificationAnswers {
  return {
    experience: null,
    capitalRange: null,
    goal: null,
    timeCommitment: null,
    educationBudget: null,
    timeline: null,
    decisionMaker: null,
  };
}

export function missingFields(answers: QualificationAnswers): QualificationField[] {
  return QUALIFICATION_FIELDS.filter((field) => !answers[field]);
}

export function nextField(answers: QualificationAnswers): QualificationField | null {
  return missingFields(answers)[0] ?? null;
}

function parseMoney(text: string): number | null {
  const match = text.toLowerCase().replace(/,/g, "").match(/\$?\s*(\d+(?:\.\d+)?)\s*(k)?/);
  if (!match) return null;
  let value = Number(match[1]);
  if (match[2] === "k" || (value > 0 && value < 100 && /k\b/.test(text.toLowerCase()))) value *= 1000;
  return Number.isFinite(value) ? value : null;
}

export function normalizeExperience(text: string): string {
  const value = text.toLowerCase();
  if (/\b(none|no experience|never traded|beginner from zero|ninguna|sin experiencia|nunca)\b/.test(value)) return "none";
  if (/\b(advanced|years|profesional|avanzad)\b/.test(value)) return "advanced";
  if (/\b(intermediate|some live|1 year|intermedi)\b/.test(value)) return "intermediate";
  if (/\b(beginner|paper|demo|principiante|meses)\b/.test(value)) return "beginner";
  return text.trim().slice(0, 80) || "beginner";
}

export function normalizeCapital(text: string): string {
  const value = text.toLowerCase();
  if (/under_1k|1_5k|5_20k|20k_plus/.test(value)) return value.match(/under_1k|1_5k|5_20k|20k_plus/)![0];
  const amount = parseMoney(text);
  if (amount === null) {
    if (/under|menos|below/.test(value)) return "under_1k";
    return text.trim().slice(0, 80);
  }
  if (amount < 1000) return "under_1k";
  if (amount < 5000) return "1_5k";
  if (amount < 20000) return "5_20k";
  return "20k_plus";
}

export function normalizeGoal(text: string): string {
  const value = text.toLowerCase();
  if (/\b(risk|process|discipline|riesgo|proceso|disciplina)\b/.test(value)) return "process";
  if (/\b(skill|learn|educat|aprender|habilidad)\b/.test(value)) return "skill";
  if (/\b(income|profit|earn|ganar|ingreso|beneficio)\b/.test(value)) return "income_seeking";
  return text.trim().slice(0, 120);
}

export function normalizeTime(text: string): string {
  const value = text.toLowerCase();
  const hours = value.match(/(\d+)\s*(h|hr|hour|hora)/);
  if (hours) {
    const count = Number(hours[1]);
    if (count < 3) return "under_3h";
    if (count < 6) return "3_6h";
    return "6h_plus";
  }
  if (/under_3h|3_6h|6h_plus/.test(value)) return value.match(/under_3h|3_6h|6h_plus/)![0];
  if (/\b(few|poco|1|2)\b/.test(value)) return "under_3h";
  if (/\b(evening|night|noche)\b/.test(value)) return "3_6h";
  return "3_6h";
}

export function normalizeBudget(text: string): string {
  const value = text.toLowerCase();
  if (/under_500|500_1500|1500_3000|3000_plus/.test(value)) return value.match(/under_500|500_1500|1500_3000|3000_plus/)![0];
  const amount = parseMoney(text);
  if (amount === null) return text.trim().slice(0, 80);
  if (amount < 500) return "under_500";
  if (amount < 1500) return "500_1500";
  if (amount < 3000) return "1500_3000";
  return "3000_plus";
}

export function normalizeTimeline(text: string): string {
  const value = text.toLowerCase();
  if (/\b(asap|this week|this month|immediately|ya|este mes|esta semana|pronto)\b/.test(value)) return "this_month";
  if (/\b((1|2|3).{0,8}month|next month|próximo mes|proximo mes)\b/.test(value)) return "1_3_months";
  if (/\b(later|someday|looking|después|despues|más adelante|mas adelante)\b/.test(value)) return "later";
  return text.trim().slice(0, 80);
}

export function normalizeDecision(text: string): string {
  const value = text.toLowerCase();
  if (/\b(myself|i decide|solo|yo decido|yo mismo|yo misma)\b/.test(value)) return "self";
  if (/\b(partner|spouse|wife|husband|pareja|esposa|esposo|juntos)\b/.test(value)) return "shared";
  if (/\b(boss|parent|someone else|otra persona|mi jefe)\b/.test(value)) return "other";
  return text.trim().slice(0, 80);
}

export function applyField(answers: QualificationAnswers, field: QualificationField, text: string): QualificationAnswers {
  const next = { ...answers };
  if (field === "experience") next.experience = normalizeExperience(text);
  if (field === "capitalRange") next.capitalRange = normalizeCapital(text);
  if (field === "goal") next.goal = normalizeGoal(text);
  if (field === "timeCommitment") next.timeCommitment = normalizeTime(text);
  if (field === "educationBudget") next.educationBudget = normalizeBudget(text);
  if (field === "timeline") next.timeline = normalizeTimeline(text);
  if (field === "decisionMaker") next.decisionMaker = normalizeDecision(text);
  return next;
}

export function questionFor(field: QualificationField, language: Language): string {
  const en: Record<QualificationField, string> = {
    experience: "What trading experience do you have today: none, beginner, intermediate, or advanced?",
    capitalRange: "What capital range could you set aside for a trading account later, separate from the course fee? For example under $1,000, $1,000–$5,000, $5,000–$20,000, or $20,000+.",
    goal: "What is your main goal for the education: building a process, learning a skill, or something else?",
    timeCommitment: "How many hours a week can you commit to study and practice?",
    educationBudget: "What budget range are you considering for education, separate from trading capital?",
    timeline: "When would you want to start: this month, in the next 1–3 months, or later?",
    decisionMaker: "Are you the decision maker for this enrollment, or does someone else need to weigh in?",
  };
  const es: Record<QualificationField, string> = {
    experience: "¿Qué experiencia de trading tienes hoy: ninguna, principiante, intermedia o avanzada?",
    capitalRange: "¿Qué rango de capital podrías destinar más adelante a una cuenta de trading, aparte del curso? Por ejemplo menos de $1,000, $1,000–$5,000, $5,000–$20,000 o $20,000+.",
    goal: "¿Cuál es tu objetivo principal con la formación: construir un proceso, aprender una habilidad u otra cosa?",
    timeCommitment: "¿Cuántas horas a la semana puedes dedicar a estudiar y practicar?",
    educationBudget: "¿Qué rango de presupuesto estás considerando para la formación, aparte del capital de trading?",
    timeline: "¿Cuándo te gustaría empezar: este mes, en los próximos 1–3 meses, o más adelante?",
    decisionMaker: "¿Tú decides esta inscripción, o alguien más tiene que opinar?",
  };
  return language === "es" ? es[field] : en[field];
}

export function answersFromLead(lead: {
  experience: string | null;
  capital_range: string | null;
  goal: string | null;
  time_commitment: string | null;
  education_budget: string | null;
  timeline: string | null;
  decision_maker: string | null;
}): QualificationAnswers {
  return {
    experience: lead.experience,
    capitalRange: lead.capital_range,
    goal: lead.goal,
    timeCommitment: lead.time_commitment,
    educationBudget: lead.education_budget,
    timeline: lead.timeline,
    decisionMaker: lead.decision_maker,
  };
}
