const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function clip(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

export function optionalEmail(value: unknown): string {
  const email = clip(value, 120).toLowerCase();
  if (!email) return "";
  if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email.");
  return email;
}

export function requiredText(value: unknown, label: string, max = 2000): string {
  const text = clip(value, max);
  if (!text) throw new Error(`${label} is required.`);
  return text;
}

const hits = new Map<string, number[]>();

export function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [bucket, stamps] of hits) {
      if (stamps.every((stamp) => now - stamp >= windowMs)) hits.delete(bucket);
    }
  }
  return true;
}

export function clientKey(request: Request, fallback = "local"): string {
  return request.headers.get("cf-connecting-ip")
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || fallback;
}

export function secretsMatch(provided: string, expected: string): boolean {
  const left = new TextEncoder().encode(provided);
  const right = new TextEncoder().encode(expected);
  if (left.byteLength !== right.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < left.byteLength; i += 1) diff |= left[i]! ^ right[i]!;
  return diff === 0;
}
