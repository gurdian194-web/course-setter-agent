import { describe, expect, it } from "vitest";
import { parseSlotChoice } from "../src/domain/booking";
import { upcomingSlotStarts } from "../src/domain/slots";

const offers = [
  { id: "slot-a", closerId: "closer-maya", closerName: "Maya Chen", startsAt: "2027-01-04T15:00:00.000Z", endsAt: "2027-01-04T15:45:00.000Z" },
  { id: "slot-b", closerId: "closer-diego", closerName: "Diego Alvarez", startsAt: "2027-01-04T16:00:00.000Z", endsAt: "2027-01-04T16:45:00.000Z" },
];

describe("booking helpers", () => {
  it("reads a numbered slot choice", () => {
    expect(parseSlotChoice("2", offers)?.id).toBe("slot-b");
    expect(parseSlotChoice("opción 1", offers)?.id).toBe("slot-a");
  });

  it("builds weekday slots only", () => {
    const starts = upcomingSlotStarts(new Date("2026-12-31T12:00:00.000Z"), 5);
    expect(starts.length).toBeGreaterThan(0);
    for (const start of starts) {
      const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/New_York" }).format(new Date(start));
      expect(["Sat", "Sun"]).not.toContain(weekday);
    }
  });
});
