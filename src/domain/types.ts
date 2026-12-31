export type Language = "en" | "es";
export type ScoreBand = "hot" | "warm" | "cold";
export type LeadMode = "setter" | "support";
export type LeadStatus =
  | "new"
  | "qualifying"
  | "qualified"
  | "booked"
  | "showed"
  | "no_show"
  | "closed"
  | "nurture"
  | "lost"
  | "support";

export type QualificationField =
  | "experience"
  | "capitalRange"
  | "goal"
  | "timeCommitment"
  | "educationBudget"
  | "timeline"
  | "decisionMaker";

export interface QualificationAnswers {
  experience: string | null;
  capitalRange: string | null;
  goal: string | null;
  timeCommitment: string | null;
  educationBudget: string | null;
  timeline: string | null;
  decisionMaker: string | null;
}

export interface ScoreResult {
  score: number;
  band: ScoreBand;
  rationale: string;
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string;
  language: Language;
  mode: LeadMode;
  status: LeadStatus;
  experience: string | null;
  capital_range: string | null;
  goal: string | null;
  time_commitment: string | null;
  education_budget: string | null;
  timeline: string | null;
  decision_maker: string | null;
  score: number | null;
  score_band: ScoreBand | null;
  score_rationale: string | null;
  pending_field: string | null;
  offered_slots: string | null;
  nurture_step: number;
  last_contact_at: string | null;
  created_at: string;
  updated_at: string;
}

export const QUALIFICATION_FIELDS: QualificationField[] = [
  "experience",
  "capitalRange",
  "goal",
  "timeCommitment",
  "educationBudget",
  "timeline",
  "decisionMaker",
];
