import { DurableObject } from "cloudflare:workers";
import { SCHEMA } from "../schema";

export class SetterStore extends DurableObject<Record<string, never>> {
  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(SCHEMA);
    });
  }

  async sqlAll(sql: string, params: unknown[]): Promise<Record<string, unknown>[]> {
    return this.ctx.storage.sql.exec(sql, ...params).toArray() as Record<string, unknown>[];
  }

  async sqlRun(sql: string, params: unknown[]): Promise<void> {
    this.ctx.storage.sql.exec(sql, ...params).toArray();
  }

  async sqlExec(sql: string): Promise<void> {
    this.ctx.storage.sql.exec(sql);
  }
}
