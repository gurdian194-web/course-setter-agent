import { describe, expect, it } from "vitest";
import { nurtureMessage, reactivationMessage } from "../src/domain/nurture";
import { enforceCompliance } from "../src/domain/compliance";

describe("nurture sequence", () => {
  it("keeps nurture and reactivation copy compliant", () => {
    for (const language of ["en", "es"] as const) {
      for (const step of [0, 1, 2]) {
        const guarded = enforceCompliance(nurtureMessage(step, language, "warm"), language);
        expect(guarded.ok).toBe(true);
      }
      expect(enforceCompliance(reactivationMessage(language), language).ok).toBe(true);
    }
  });
});
