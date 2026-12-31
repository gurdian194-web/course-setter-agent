const TIME_ZONE = "America/New_York";

function zonedParts(date: Date): { year: string; month: string; day: string; weekday: string; hour: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    weekday: read("weekday"),
    hour: read("hour"),
  };
}

export function easternHourToUtc(year: number, month: number, day: number, hour: number): Date {
  for (const offset of ["-05:00", "-04:00"]) {
    const candidate = new Date(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00${offset}`);
    const parts = zonedParts(candidate);
    if (Number(parts.hour) === hour && Number(parts.day) === day) return candidate;
  }
  return new Date(Date.UTC(year, month - 1, day, hour + 5, 0, 0));
}

export function upcomingSlotStarts(from = new Date(), days = 12): string[] {
  const starts: string[] = [];
  for (let offset = 1; offset <= days; offset += 1) {
    const probe = new Date(from.getTime() + offset * 86_400_000);
    const parts = zonedParts(probe);
    if (parts.weekday === "Sat" || parts.weekday === "Sun") continue;
    const year = Number(parts.year);
    const month = Number(parts.month);
    const day = Number(parts.day);
    for (const hour of [10, 11, 14, 15, 16]) {
      starts.push(easternHourToUtc(year, month, day, hour).toISOString());
    }
  }
  return starts;
}

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}
