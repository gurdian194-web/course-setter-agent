import { describe, expect, it } from "vitest";
import { detectLanguage, isEarningsQuestion, isStudentIntent } from "../src/domain/language";

describe("language detection", () => {
  it("detects Spanish from accents and common words", () => {
    expect(detectLanguage("Hola, quiero aprender trading")).toBe("es");
    expect(detectLanguage("¿Cuánto voy a ganar al mes?")).toBe("es");
  });

  it("detects English", () => {
    expect(detectLanguage("Hi, I want to learn a trading process")).toBe("en");
  });

  it("flags earnings questions and student intent", () => {
    expect(isEarningsQuestion("how much will I earn per month?")).toBe(true);
    expect(isEarningsQuestion("¿Cuánto voy a ganar al mes?")).toBe(true);
    expect(isStudentIntent("I am a student and cannot access the platform")).toBe(true);
  });
});
