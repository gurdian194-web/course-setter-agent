export interface SlotOffer {
  id: string;
  closerId: string;
  closerName: string;
  startsAt: string;
  endsAt: string;
}

export function formatSlot(slot: SlotOffer, language: "en" | "es"): string {
  const date = new Date(slot.startsAt);
  const formatted = new Intl.DateTimeFormat(language === "es" ? "es-US" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(date);
  return `${formatted} · ${slot.closerName}`;
}

export function parseSlotChoice(text: string, offers: SlotOffer[]): SlotOffer | null {
  const trimmed = text.trim().toLowerCase();
  const numbered = trimmed.match(/^(?:option|opción|opcion|slot)?\s*#?\s*(\d+)\b/);
  if (numbered) {
    const index = Number(numbered[1]) - 1;
    return offers[index] ?? null;
  }
  const byId = offers.find((slot) => trimmed.includes(slot.id.toLowerCase()));
  if (byId) return byId;
  return offers.find((slot) => trimmed.includes(slot.closerName.toLowerCase().split(" ")[0] ?? "")) ?? null;
}

export function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function hoursUntil(startsAt: string, now = new Date()): number {
  return (new Date(startsAt).getTime() - now.getTime()) / 3_600_000;
}
