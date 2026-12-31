import { describe, expect, it } from "vitest";
import { answerSupport } from "../src/domain/support";

describe("student support", () => {
  it("answers platform access questions", () => {
    const result = answerSupport("I cannot access the platform login", "en");
    expect(result.escalate).toBe(false);
    expect(result.reply).toMatch(/welcome email/i);
  });

  it("escalates unknown questions and human requests", () => {
    expect(answerSupport("Can you talk to a human?", "en").escalate).toBe(true);
    expect(answerSupport("My certificate PDF is corrupted in a weird way", "en").escalate).toBe(true);
  });
});
