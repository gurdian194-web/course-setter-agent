import { describe, expect, it } from "vitest";
import { scoreLead } from "../src/domain/scoring";

describe("lead scoring", () => {
  it("marks a ready enrollment lead as hot", () => {
    const result = scoreLead({
      experience: "intermediate",
      capitalRange: "5_20k",
      goal: "process",
      timeCommitment: "6h_plus",
      educationBudget: "1500_3000",
      timeline: "this_month",
      decisionMaker: "self",
    });
    expect(result.band).toBe("hot");
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.rationale).toMatch(/decision maker/i);
  });

  it("marks a low-budget later lead as cold", () => {
    const result = scoreLead({
      experience: "none",
      capitalRange: "under_1k",
      goal: "income_seeking",
      timeCommitment: "under_3h",
      educationBudget: "under_500",
      timeline: "later",
      decisionMaker: "other",
    });
    expect(result.band).toBe("cold");
  });

  it("writes the Spanish rationale in Spanish", () => {
    const result = scoreLead({
      experience: "beginner",
      capitalRange: "5_20k",
      goal: "process",
      timeCommitment: "6h_plus",
      educationBudget: "1500_3000",
      timeline: "this_month",
      decisionMaker: "self",
    }, "es");
    expect(result.rationale).toMatch(/principiante|formación|decide/i);
    expect(result.rationale).not.toMatch(/Beginner with some exposure/);
  });
});
