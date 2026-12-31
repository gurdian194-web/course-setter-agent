import { describe, expect, it } from "vitest";
import { enforceCompliance, findViolations } from "../src/domain/compliance";

describe("compliance guardrail", () => {
  it("rewrites English profit promises and adds a risk disclaimer", () => {
    const result = enforceCompliance("You will earn $5,000 a month with guaranteed profits.", "en", "earnings");
    expect(result.ok).toBe(false);
    expect(result.rewritten).toBe(true);
    expect(result.text.toLowerCase()).not.toMatch(/you will earn|guaranteed profits/);
    expect(result.text).toMatch(/Risk disclaimer/);
    expect(result.text.toLowerCase()).toMatch(/cannot estimate|cannot promise/);
  });

  it("rewrites Spanish income promises", () => {
    const result = enforceCompliance("Vas a ganar dinero seguro, ganancias garantizadas.", "es", "earnings");
    expect(result.ok).toBe(false);
    expect(result.text).toMatch(/Aviso de riesgo/);
    expect(result.text.toLowerCase()).not.toMatch(/ganancias garantizadas|vas a ganar/);
  });

  it("blocks trade signals and financial advice", () => {
    expect(findViolations("Buy now, this is a trade signal.")).toContain("trade-signal");
    expect(findViolations("Te recomiendo comprar EURUSD hoy.")).toContain("financial-advice");
    const result = enforceCompliance("I recommend buying BTC today.", "en", "advice");
    expect(result.text.toLowerCase()).toMatch(/do not give financial advice|trade signals/);
  });

  it("lets a compliant enrollment reply through and appends the disclaimer", () => {
    const result = enforceCompliance("I can book a call with an enrollment advisor.", "en");
    expect(result.ok).toBe(true);
    expect(result.text).toMatch(/Risk disclaimer/);
  });

  it("rewrites implied income claims in English and Spanish", () => {
    expect(findViolations("You can make money trading with this course.")).toContain("implied-income");
    expect(findViolations("Con este curso puedes ganar dinero.")).toContain("spanish-implied");
    const result = enforceCompliance("This program creates passive income.", "en", "earnings");
    expect(result.ok).toBe(false);
    expect(result.text.toLowerCase()).not.toMatch(/passive income/);
  });
});
