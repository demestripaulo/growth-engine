import { newId, type Db } from "./db";

export type JobOutcome = { status: "ran"; jobRunId: string } | { status: "skipped"; existingStatus: string };

/**
 * Executa um job uma única vez por (cliente, tipo, chave). Reexecutar o mesmo dia não duplica nada.
 * Um job que falhou pode ser retomado: a mesma linha volta para 'running'.
 */
export async function runOnce(
  db: Db,
  opts: { clientId: string; jobType: string; idempotencyKey: string; budgetUsd: number },
  work: (jobRunId: string) => Promise<void>,
): Promise<JobOutcome> {
  const existing = await db.first<{ id: string; status: string }>(
    "SELECT id, status FROM job_run WHERE client_id = ? AND job_type = ? AND idempotency_key = ?",
    opts.clientId, opts.jobType, opts.idempotencyKey);

  let jobRunId: string;
  if (existing && existing.status !== "failed") return { status: "skipped", existingStatus: existing.status };
  if (existing) {
    jobRunId = existing.id;
    await db.run("UPDATE job_run SET status = 'running', error = NULL WHERE id = ?", jobRunId);
  } else {
    jobRunId = newId();
    // A restrição UNIQUE do banco garante a idempotência mesmo se duas execuções chegarem juntas.
    await db.run(
      "INSERT INTO job_run (id, client_id, job_type, idempotency_key, status, budget_usd) VALUES (?, ?, ?, ?, 'running', ?)",
      jobRunId, opts.clientId, opts.jobType, opts.idempotencyKey, opts.budgetUsd);
  }

  try {
    await work(jobRunId);
    await db.run("UPDATE job_run SET status = 'succeeded', finished_at = datetime('now') WHERE id = ?", jobRunId);
    return { status: "ran", jobRunId };
  } catch (err) {
    await db.run("UPDATE job_run SET status = 'failed', error = ?, finished_at = datetime('now') WHERE id = ?", String(err), jobRunId);
    throw err;
  }
}
