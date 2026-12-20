import { describe, it, expect } from "vitest";
import { testDb, seedClient, fakeProvider } from "./helpers";
import { callLlm } from "../src/llm/llm";
import { BudgetExceededError } from "../src/budget";

const vars = { locale: "pt-BR", pages: "página de teste" };

async function openRun(db: ReturnType<typeof testDb>, budget: number) {
  await db.run("INSERT INTO job_run (id, client_id, job_type, idempotency_key, status, budget_usd) VALUES ('r1','demestritech','t','k','running',?)", budget);
}

describe("teto de gasto", () => {
  it("registra custo, modelo e versão do prompt em cada chamada", async () => {
    const db = testDb(); await seedClient(db); await openRun(db, 5);
    const r = await callLlm(db, () => fakeProvider(1000, 500), { clientId: "demestritech", jobRunId: "r1", prompt: "site-analysis@1", vars });
    // Grok 4.3: 1000 × $1.25 + 500 × $2.50 por milhão = $0.0025
    expect(r.costUsd).toBeCloseTo(0.0025, 6);
    const ev = await db.first<{ model: string; prompt_version: string; cost_usd: number; is_estimate: number }>("SELECT * FROM cost_event");
    expect(ev).toMatchObject({ model: "grok-4.3", provider: "fake", is_estimate: 1 });
    expect(ev!.prompt_version).toMatch(/^1#[0-9a-f]{12}$/);
  });

  it("bloqueia ANTES de chamar o provedor quando a execução estoura o teto", async () => {
    const db = testDb(); await seedClient(db); await openRun(db, 0.01); // menos que o máximo projetado
    const provider = fakeProvider();
    await expect(callLlm(db, () => provider, { clientId: "demestritech", jobRunId: "r1", prompt: "site-analysis@1", vars }))
      .rejects.toBeInstanceOf(BudgetExceededError);
    expect(provider.calls).toBe(0);
    expect((await db.first<{ n: number }>("SELECT COUNT(*) n FROM cost_event"))!.n).toBe(0);
  });

  it("bloqueia quando o mês do cliente já gastou o teto", async () => {
    const db = testDb(); await seedClient(db, "demestritech", 1); await openRun(db, 5);
    await db.run("INSERT INTO cost_event (id, client_id, provider, model, cost_usd) VALUES ('e','demestritech','x','x',0.99)");
    const provider = fakeProvider();
    await expect(callLlm(db, () => provider, { clientId: "demestritech", jobRunId: "r1", prompt: "site-analysis@1", vars }))
      .rejects.toMatchObject({ scope: "month" });
    expect(provider.calls).toBe(0);
  });

  it("o gasto de um cliente não consome o teto de outro", async () => {
    const db = testDb(); await seedClient(db, "demestritech", 1); await seedClient(db, "outro", 1); await openRun(db, 5);
    await db.run("INSERT INTO cost_event (id, client_id, provider, model, cost_usd) VALUES ('e','outro','x','x',0.99)");
    await expect(callLlm(db, () => fakeProvider(), { clientId: "demestritech", jobRunId: "r1", prompt: "site-analysis@1", vars })).resolves.toBeDefined();
  });
});
