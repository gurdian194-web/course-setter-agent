import type { Language, ScoreBand } from "./types";

export function nurtureMessage(step: number, language: Language, band: ScoreBand): string {
  const en = [
    "A short note from Northline Markets Academy: the free primer covers risk, position sizing, and why a written plan matters. No results are promised.",
    "You are invited to the free webinar on building a trading journal. It is education only, not a signal service.",
    "If the timing is better now, reply and I can check closer availability for an enrollment conversation.",
  ];
  const es = [
    "Una nota breve de Northline Markets Academy: la guía gratuita cubre riesgo, tamaño de posición y por qué importa un plan escrito. No se prometen resultados.",
    "Estás invitado al webinar gratuito sobre cómo llevar un diario de trading. Es solo formación, no un servicio de señales.",
    "Si ahora el momento es mejor, responde y reviso disponibilidad de un asesor para una conversación de inscripción.",
  ];
  const copy = language === "es" ? es : en;
  const index = Math.min(Math.max(step, 0), copy.length - 1);
  const prefix = band === "cold"
    ? (language === "es" ? "Sin prisa. " : "No rush. ")
    : "";
  return `${prefix}${copy[index]}`;
}

export function reactivationMessage(language: Language): string {
  return language === "es"
    ? "Hace un tiempo hablamos de Northline Markets Academy. Si todavía quieres revisar el programa educativo, puedo enviarte el webinar gratuito o buscar un horario con un asesor."
    : "We spoke a while ago about Northline Markets Academy. If you still want to review the education program, I can send the free webinar or look for a time with an advisor.";
}
