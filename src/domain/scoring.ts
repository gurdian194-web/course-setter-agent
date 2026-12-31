import type { Language, QualificationAnswers, ScoreResult } from "./types";

const REASONS = {
  en: {
    experienced: "Has prior market experience.",
    beginner: "Beginner with some exposure.",
    none: "No prior trading experience.",
    unclearExperience: "Experience is still unclear.",
    capitalStrong: "Capital range can support a later practice account.",
    capitalModest: "Capital range is modest.",
    capitalLow: "Capital range is under $1,000.",
    capitalMissing: "Capital range is missing.",
    goalProcess: "Goal is education and process, not a promised payout.",
    goalIncome: "Goal mentions income, so the call must stay educational.",
    goalOwnWords: "Goal was captured in the lead's own words.",
    timeHigh: "Can commit 6+ hours a week.",
    timeMid: "Can commit 3–6 hours a week.",
    timeLow: "Time commitment is under 3 hours a week.",
    budgetCore: "Education budget can cover the core program.",
    budgetLight: "Education budget fits a lighter offer.",
    budgetLow: "Education budget is under $500.",
    timelineNow: "Wants to start this month.",
    timelineSoon: "Timeline is 1–3 months.",
    timelineLater: "Timeline is later.",
    decidesSelf: "Lead is the decision maker.",
    decidesShared: "Decision is shared.",
    decidesOther: "Someone else decides.",
  },
  es: {
    experienced: "Tiene experiencia previa en el mercado.",
    beginner: "Es principiante con algo de exposición.",
    none: "No tiene experiencia previa de trading.",
    unclearExperience: "La experiencia todavía no está clara.",
    capitalStrong: "El rango de capital puede sostener una cuenta de práctica más adelante.",
    capitalModest: "El rango de capital es moderado.",
    capitalLow: "El rango de capital es menor a $1,000.",
    capitalMissing: "Falta el rango de capital.",
    goalProcess: "El objetivo es formación y proceso, no un pago prometido.",
    goalIncome: "El objetivo menciona ingresos, así que la llamada debe seguir siendo educativa.",
    goalOwnWords: "El objetivo quedó en las palabras del lead.",
    timeHigh: "Puede dedicar 6 horas o más por semana.",
    timeMid: "Puede dedicar de 3 a 6 horas por semana.",
    timeLow: "La dedicación es menor a 3 horas por semana.",
    budgetCore: "El presupuesto de formación puede cubrir el programa principal.",
    budgetLight: "El presupuesto de formación alcanza para una oferta más ligera.",
    budgetLow: "El presupuesto de formación es menor a $500.",
    timelineNow: "Quiere empezar este mes.",
    timelineSoon: "El plazo es de 1 a 3 meses.",
    timelineLater: "El plazo es más adelante.",
    decidesSelf: "El lead decide la inscripción.",
    decidesShared: "La decisión es compartida.",
    decidesOther: "Decide otra persona.",
  },
} as const;

export function scoreLead(answers: QualificationAnswers, language: Language = "en"): ScoreResult {
  let score = 0;
  const reasons: string[] = [];
  const copy = REASONS[language];

  if (answers.experience === "intermediate" || answers.experience === "advanced") {
    score += 16;
    reasons.push(copy.experienced);
  } else if (answers.experience === "beginner") {
    score += 12;
    reasons.push(copy.beginner);
  } else if (answers.experience === "none") {
    score += 6;
    reasons.push(copy.none);
  } else {
    reasons.push(copy.unclearExperience);
  }

  if (answers.capitalRange === "20k_plus" || answers.capitalRange === "5_20k") {
    score += 16;
    reasons.push(copy.capitalStrong);
  } else if (answers.capitalRange === "1_5k") {
    score += 10;
    reasons.push(copy.capitalModest);
  } else if (answers.capitalRange === "under_1k") {
    score += 4;
    reasons.push(copy.capitalLow);
  } else {
    reasons.push(copy.capitalMissing);
  }

  if (answers.goal === "process" || answers.goal === "skill") {
    score += 14;
    reasons.push(copy.goalProcess);
  } else if (answers.goal === "income_seeking") {
    score += 6;
    reasons.push(copy.goalIncome);
  } else {
    score += 8;
    reasons.push(copy.goalOwnWords);
  }

  if (answers.timeCommitment === "6h_plus") {
    score += 14;
    reasons.push(copy.timeHigh);
  } else if (answers.timeCommitment === "3_6h") {
    score += 10;
    reasons.push(copy.timeMid);
  } else if (answers.timeCommitment === "under_3h") {
    score += 4;
    reasons.push(copy.timeLow);
  }

  if (answers.educationBudget === "3000_plus" || answers.educationBudget === "1500_3000") {
    score += 16;
    reasons.push(copy.budgetCore);
  } else if (answers.educationBudget === "500_1500") {
    score += 10;
    reasons.push(copy.budgetLight);
  } else if (answers.educationBudget === "under_500") {
    score += 3;
    reasons.push(copy.budgetLow);
  }

  if (answers.timeline === "this_month") {
    score += 14;
    reasons.push(copy.timelineNow);
  } else if (answers.timeline === "1_3_months") {
    score += 9;
    reasons.push(copy.timelineSoon);
  } else if (answers.timeline === "later") {
    score += 4;
    reasons.push(copy.timelineLater);
  }

  if (answers.decisionMaker === "self") {
    score += 14;
    reasons.push(copy.decidesSelf);
  } else if (answers.decisionMaker === "shared") {
    score += 8;
    reasons.push(copy.decidesShared);
  } else if (answers.decisionMaker === "other") {
    score += 2;
    reasons.push(copy.decidesOther);
  }

  const band = score >= 75 ? "hot" : score >= 50 ? "warm" : "cold";
  return { score, band, rationale: reasons.join(" ") };
}
