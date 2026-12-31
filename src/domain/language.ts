import type { Language } from "./types";

const SPANISH_MARKERS = /\b(hola|quiero|gracias|español|aprender|cuánto|cuanto|ganar|ganaré|estudiante|acceso|reembolso|horario|comunidad|puedo|tengo|meses|semana|presupuesto|decidir|decido|mañana|buenas|principiante|experiencia|dolares|formación|formacion|horas|proceso|riesgo|este mes)\b/i;
const ENGLISH_MARKERS = /\b(hello|hi|want|thanks|learn|how|much|earn|student|access|refund|schedule|community|budget|decide|tomorrow)\b/i;

export function detectLanguage(text: string, fallback: Language = "en"): Language {
  const sample = text.trim();
  if (!sample) return fallback;
  if (/[áéíóúñ¿¡]/i.test(sample)) return "es";
  const spanish = sample.match(new RegExp(SPANISH_MARKERS.source, "gi"))?.length ?? 0;
  const english = sample.match(new RegExp(ENGLISH_MARKERS.source, "gi"))?.length ?? 0;
  if (spanish > english) return "es";
  if (english > spanish) return "en";
  return fallback;
}

export function isStudentIntent(text: string): boolean {
  return /\b(i am a student|i'm a student|enrolled|student support|soy estudiante|ya estoy inscrit|alumno|acceso a la plataforma|platform access|refund policy|política de reembolso)\b/i.test(text);
}

export function isEarningsQuestion(text: string): boolean {
  return /\b(how much (will|can|do) i (earn|make)|earn per month|make per month|monthly income|guaranteed (profit|return|income)|cuánto (voy a |puedo )?ganar|cuanto (voy a |puedo )?ganar|ganar al mes|ingresos mensuales|beneficio garantizado)\b/i.test(text);
}

export function isAdviceOrSignalQuestion(text: string): boolean {
  return /\b(what should i (buy|sell|trade)|give me a signal|trade signal|should i buy|should i sell|qué (compro|vendo)|dame una señal|señal de trading|recomiéndame una operación)\b/i.test(text);
}

export function wantsHuman(text: string): boolean {
  return /\b(talk to (a )?(human|person|someone)|speak to (a )?human|real person|hablar con (una )?persona|agente humano|escalate)\b/i.test(text);
}

export function isGreetingOnly(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length > 80) return false;
  return /^(hi|hello|hey|hola|buenas|good (morning|afternoon|evening)|quiero (info|información|informacion)|i want (info|information)|tell me more)[\s!.?]*$/i.test(trimmed)
    || /^(hi|hello|hola)\b.{0,40}$/i.test(trimmed) && !/\b(none|beginner|intermediate|advanced|ninguna|principiante)\b/i.test(trimmed);
}
