import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import type { Db } from "../src/db";
import type { LlmProvider } from "../src/llm/llm";

/** Banco em memória com a mesma migração que vai para o D1. */
export function testDb(): Db & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  raw.exec(readFileSync("migrations/0001_init.sql", "utf8"));
  return {
    raw,
    async run(sql, ...p) { raw.prepare(sql).run(...(p as never[])); },
    async first<T>(sql: string, ...p: unknown[]) { return (raw.prepare(sql).get(...(p as never[])) as T) ?? null; },
    async all<T>(sql: string, ...p: unknown[]) { return raw.prepare(sql).all(...(p as never[])) as T[]; },
  };
}

export async function seedClient(db: Db, id = "demestritech", monthly = 50) {
  await db.run("INSERT INTO client (id, name, monthly_budget_usd) VALUES (?, ?, ?)", id, "Demestritech", monthly);
}

export function fakeProvider(inputTokens = 1000, outputTokens = 500): LlmProvider & { calls: number } {
  const p = { name: "fake", calls: 0,
    async complete() { p.calls++; return { text: "{}", inputTokens, outputTokens }; } };
  return p;
}
