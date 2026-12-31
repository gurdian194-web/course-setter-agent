import { describe, expect, it } from "vitest";
import { resetDemo, runJobs } from "../src/app";
import { openTestEnv } from "./helpers";

describe("scheduled jobs", () => {
  it("sends reminders for bookings inside the 24 hour window", async () => {
    const env = await openTestEnv();
    await resetDemo(env);
    const soon = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const appointment = await env.db.prepare("SELECT id FROM appointments WHERE status = 'booked' LIMIT 1").first<{ id: string }>();
    expect(appointment?.id).toBeTruthy();
    await env.db.prepare("UPDATE appointments SET starts_at = ?, reminder_24h_sent = 0, reminder_1h_sent = 0 WHERE id = ?")
      .bind(soon, appointment!.id)
      .run();
    const result = await runJobs(env, new Date());
    expect(result.reminders).toBeGreaterThan(0);
    env.close();
  });
});
