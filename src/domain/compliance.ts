import type { Language } from "./types";

export interface GuardrailResult {
  ok: boolean;
  violations: string[];
  text: string;
  rewritten: boolean;
}

export const DISCLAIMER = {
  en: "Risk disclaimer: trading involves substantial risk of loss. Education does not guarantee profits, income, or results. This is not financial advice.",
  es: "Aviso de riesgo: operar implica un riesgo sustancial de pérdida. La formación no garantiza beneficios, ingresos ni resultados. Esto no es asesoramiento financiero.",
} as const;

const RULES: Array<{ id: string; pattern: RegExp }> = [
  { id: "guaranteed-results", pattern: /\b(guaranteed (returns?|profits?|income|results?|earnings)|risk[- ]free|you('ll| will) (definitely )?(earn|make|profit)|get rich|financial freedom)\b/i },
  { id: "income-promise", pattern: /\b((earn|make|profit of)\s+\$?\d[\d,]*(k)?\s*(a|per)\s*(month|week|day)|monthly income of|you can make \$)\b/i },
  { id: "spanish-promise", pattern: /\b(ganancias? garantizadas?|beneficios? garantizados?|ingresos? garantizados?|sin riesgo|vas a ganar|ganarás|te garantizo|hazte rico|libertad financiera)\b/i },
  { id: "trade-signal", pattern: /\b((buy|sell|long|short)\s+(now|today)|trade signal|señal de (compra|venta|trading)|compra ahora|vende ahora)\b/i },
  { id: "financial-advice", pattern: /\b(i recommend (buying|selling)|you should (buy|sell)|financial advice to (buy|sell)|te recomiendo (comprar|vender)|deberías (comprar|vender))\b/i },
  { id: "implied-income", pattern: /\b(you can make money|make money trading|passive income|you('ll| will) be profitable|expected (returns?|profits?|income)|monthly (profits?|earnings)|earn a living)\b/i },
  { id: "spanish-implied", pattern: /\b(puedes ganar dinero|vas a ser rentable|ingresos pasivos|ganancia mensual|beneficio mensual|vivir del trading)\b/i },
];

export function disclaimerFor(language: Language): string {
  return DISCLAIMER[language];
}

export function findViolations(text: string): string[] {
  return RULES.filter((rule) => rule.pattern.test(text)).map((rule) => rule.id);
}

export function hasDisclaimer(text: string): boolean {
  return /risk disclaimer|aviso de riesgo/i.test(text);
}

export function withDisclaimer(text: string, language: Language): string {
  const trimmed = text.trim();
  if (hasDisclaimer(trimmed)) return trimmed;
  return `${trimmed}\n\n${disclaimerFor(language)}`;
}

export function compliantFallback(language: Language, kind: "generic" | "earnings" | "advice" = "generic"): string {
  if (kind === "earnings") {
    return language === "es"
      ? "No puedo estimar cuánto ganarías al mes, ni prometer beneficios, ingresos o resultados. Operar implica riesgo de pérdida, y un curso no garantiza resultados. Puedo ayudarte a ver si una llamada con un asesor de inscripción encaja según tu experiencia, tiempo y presupuesto para la formación."
      : "I cannot estimate how much you would earn per month, and I cannot promise profits, income, or results. Trading involves risk of loss, and a course does not guarantee outcomes. I can help you see whether a call with an enrollment advisor fits, based on your experience, time, and budget for education.";
  }
  if (kind === "advice") {
    return language === "es"
      ? "No doy asesoramiento financiero ni señales de trading. No puedo decirte qué comprar o vender. Puedo hablar del programa educativo, el horario y si una llamada de inscripción tiene sentido."
      : "I do not give financial advice or trade signals, and I cannot tell you what to buy or sell. I can talk about the education program, the schedule, and whether an enrollment call makes sense.";
  }
  return language === "es"
    ? "Puedo ayudarte con el programa educativo, el proceso de inscripción y una llamada con un asesor. No prometo beneficios, ingresos ni resultados, y no doy señales de trading."
    : "I can help with the education program, enrollment, and a call with an advisor. I do not promise profits, income, or results, and I do not give trade signals.";
}

export function enforceCompliance(
  text: string,
  language: Language,
  kind: "generic" | "earnings" | "advice" = "generic",
): GuardrailResult {
  const violations = findViolations(text);
  if (violations.length === 0) {
    return { ok: true, violations, text: withDisclaimer(text, language), rewritten: !hasDisclaimer(text) };
  }
  return {
    ok: false,
    violations,
    text: withDisclaimer(compliantFallback(language, kind), language),
    rewritten: true,
  };
}
