import { describe, it, expect } from "vitest";
import { testDb, seedClient } from "./helpers";
import { runOnce } from "../src/jobs";

const opts = { clientId: "demestritech", jobType: "write_article", idempotencyKey: "2026-12-21", budgetUsd: 2 };

describe("idempotência das tarefas diárias", () => {
  it("reexecutar o mesmo dia não repete o trabalho", async () => {
    const db = testDb(); await seedClient(db);
    let executions = 0;
    const work = async () => { executions++; };
    expect((await runOnce(db, opts, work)).status).toBe("ran");
    expect((await runOnce(db, opts, work)).status).toBe("skipped");
    expect(executions).toBe(1);
    expect((await db.first<{ n: number }>("SELECT COUNT(*) n FROM job_run"))!.n).toBe(1);
  });

  it("um dia que falhou pode ser retomado, sem criar segunda linha", async () => {
    const db = testDb(); await seedClient(db);
    await expect(runOnce(db, opts, async () => { throw new Error("rede caiu"); })).rejects.toThrow("rede caiu");
    expect((await runOnce(db, opts, async () => {})).status).toBe("ran");
    expect((await db.first<{ n: number }>("SELECT COUNT(*) n FROM job_run"))!.n).toBe(1);
  });

  it("o banco recusa duplicata mesmo se duas execuções chegarem juntas", async () => {
    const db = testDb(); await seedClient(db);
    const ins = "INSERT INTO job_run (id, client_id, job_type, idempotency_key, status, budget_usd) VALUES (?, 'demestritech', 'write_article', '2026-12-21', 'running', 1)";
    await db.run(ins, "a");
    await expect(db.run(ins, "b")).rejects.toThrow(/UNIQUE/);
  });
});
