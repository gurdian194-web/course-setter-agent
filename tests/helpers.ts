import { DatabaseSync } from "node:sqlite";
import { sqlDbFromRunner } from "../src/storage/sql-db";
import { SCHEMA } from "../src/schema";
import type { AppEnv } from "../src/app";
import { ScriptedLlmProvider } from "../src/providers/llm";

export async function openTestEnv(): Promise<AppEnv & { close: () => void }> {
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
  await sql.exec?.(SCHEMA);
  return {
    db: sql,
    llm: new ScriptedLlmProvider(),
    close() {
      db.close();
    },
  };
}
