import type { Language, QualificationField, ScoreBand } from "./types";
import { questionFor } from "./qualify";
import type { SlotOffer } from "./booking";
import { formatSlot } from "./booking";

export function greeting(language: Language, name: string): string {
  return language === "es"
    ? `Hola ${name}. Soy el asistente de inscripción de Northline Markets Academy. Puedo hacer unas preguntas sobre tu experiencia, tiempo y presupuesto para la formación, y si encaja, agendar una llamada. No prometo beneficios ni doy señales de trading.`
    : `Hi ${name}. I am the enrollment assistant for Northline Markets Academy. I can ask a few questions about your experience, time, and education budget, and if it fits, book a call. I do not promise profits or give trade signals.`;
}

export function askQuestion(field: QualificationField, language: Language): string {
  return questionFor(field, language);
}

export function offerSlots(language: Language, slots: SlotOffer[], band: ScoreBand, rationale: string): string {
  const lines = slots.map((slot, index) => `${index + 1}. ${formatSlot(slot, language)}`);
  if (language === "es") {
    return `Por tus respuestas, el lead queda como ${band}. ${rationale} Estos horarios están libres. Responde con el número para reservar:\n${lines.join("\n")}`;
  }
  return `Based on your answers, this lead scores ${band}. ${rationale} These times are open. Reply with the number to book:\n${lines.join("\n")}`;
}

export function nurtureReply(language: Language, band: ScoreBand, rationale: string): string {
  if (language === "es") {
    return `Gracias. Por ahora el lead queda como ${band}. ${rationale} Te enviaré material educativo y la invitación al webinar gratuito. Si más adelante quieres una llamada, dímelo.`;
  }
  return `Thank you. For now this lead scores ${band}. ${rationale} I will send educational material and the free webinar invite. If you want a call later, tell me.`;
}

export function confirmation(language: Language, when: string, closer: string): string {
  return language === "es"
    ? `Listo. Tu llamada quedó con ${closer} el ${when}. Te enviaré un recordatorio 24 horas antes y otro 1 hora antes. Si no puedes asistir, responde para reagendar.`
    : `You are booked with ${closer} on ${when}. I will send a reminder 24 hours before and another 1 hour before. If you cannot attend, reply to reschedule.`;
}

export function reminderCopy(language: Language, hours: 24 | 1, when: string, closer: string): string {
  if (language === "es") {
    return hours === 24
      ? `Recordatorio: tu llamada con ${closer} es mañana, ${when}.`
      : `Recordatorio: tu llamada con ${closer} empieza en una hora, ${when}.`;
  }
  return hours === 24
    ? `Reminder: your call with ${closer} is tomorrow, ${when}.`
    : `Reminder: your call with ${closer} starts in one hour, ${when}.`;
}

export function noShowCopy(language: Language): string {
  return language === "es"
    ? "No te vimos en la llamada. Si quieres reagendar, responde y te muestro horarios libres."
    : "We missed you on the call. If you want to rebook, reply and I will show open times.";
}

export function setterSystemPrompt(language: Language): string {
  return [
    "You are the enrollment assistant for Northline Markets Academy, a fictional trading education company.",
    "Reply in " + (language === "es" ? "Spanish" : "English") + ".",
    "Never promise or imply profits, income, returns, or guaranteed results.",
    "Never give financial advice or trade signals.",
    "Never estimate monthly earnings.",
    "Keep replies to 2-4 sentences plus any slot list you are given.",
    "Follow the instruction in the user message exactly.",
    "Include a short risk disclaimer.",
  ].join(" ");
}
