import { describe, expect, it } from "vitest";
import { applyField, emptyAnswers, nextField, normalizeBudget, normalizeCapital } from "../src/domain/qualify";

describe("qualification extraction", () => {
  it("walks the seven qualification fields in order", () => {
    let answers = emptyAnswers();
    expect(nextField(answers)).toBe("experience");
    answers = applyField(answers, "experience", "I have been paper trading for 6 months, beginner");
    answers = applyField(answers, "capitalRange", "About $8,000");
    answers = applyField(answers, "goal", "I want to build a process and manage risk");
    answers = applyField(answers, "timeCommitment", "6 hours a week");
    answers = applyField(answers, "educationBudget", "$2,000");
    answers = applyField(answers, "timeline", "this month");
    answers = applyField(answers, "decisionMaker", "I decide myself");
    expect(nextField(answers)).toBeNull();
    expect(answers.experience).toBe("beginner");
    expect(answers.capitalRange).toBe("5_20k");
    expect(answers.educationBudget).toBe("1500_3000");
    expect(answers.decisionMaker).toBe("self");
  });

  it("normalizes Spanish money ranges", () => {
    expect(normalizeCapital("unos 3000 dólares")).toBe("1_5k");
    expect(normalizeBudget("presupuesto de 2500")).toBe("1500_3000");
  });
});
