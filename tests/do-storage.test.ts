import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { SCHEMA } from "../src/schema";
import { ensureSeeded, seedLeadCount } from "../src/seed";
import { sqlDbFromRunner } from "../src/storage/sql-db";

function openMemoryDb() {
  const db = new DatabaseSync(":memory:");
  const sql = sqlDbFromRunner({
    all(query, params) {
      return db.prepare(query).all(...params) as Record<string, unknown>[];
    },
    run(query, params) {
      db.prepare(query).run(...params);
    },
    exec(query) {
      db.exec(query);
    },
  });
  return { db, sql };
}

describe("Durable Object SQLite storage", () => {
  it("keeps the Worker schema aligned with the SQL migration", () => {
    const migration = readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8");
    const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
    expect(normalize(SCHEMA)).toBe(normalize(migration));
  });

  it("seeds about 30 fictional academy leads", async () => {
    const { sql } = openMemoryDb();
    await sql.exec?.(SCHEMA);
    await ensureSeeded(sql);
    const count = await sql.prepare("SELECT COUNT(*) AS count FROM leads").first<{ count: number }>();
    expect(count?.count).toBe(seedLeadCount());
    expect(seedLeadCount()).toBe(30);
    const closers = await sql.prepare("SELECT COUNT(*) AS count FROM closers").first<{ count: number }>();
    expect(closers?.count).toBe(2);
  });

  it("binds parameters instead of interpolating lead input", async () => {
    const { sql } = openMemoryDb();
    await sql.exec?.(SCHEMA);
    await sql.prepare(
      `INSERT INTO leads (
        id, name, email, source, language, mode, status, nurture_step, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      "lead-1",
      "O'Hara <script>",
      "ohara@example.com",
      "website",
      "en",
      "setter",
      "new",
      0,
      "2026-12-31T00:00:00.000Z",
      "2026-12-31T00:00:00.000Z",
    ).run();
    const row = await sql.prepare("SELECT name FROM leads WHERE id = ?").bind("lead-1").first<{ name: string }>();
    expect(row?.name).toBe("O'Hara <script>");
  });
});
