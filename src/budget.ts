import type { Db } from "./db";

export class BudgetExceededError extends Error {
  constructor(public scope: "run" | "month", public spentUsd: number, public limitUsd: number) {
    super(`Teto de gasto (${scope}) atingido: US$ ${spentUsd.toFixed(4)} de US$ ${limitUsd.toFixed(2)}`);
  }
}

/** Bloqueia uma chamada se o custo previsto estourar o teto da execução ou do mês do cliente. */
export async function assertWithinBudget(db: Db, clientId: string, jobRunId: string, projectedUsd: number, now = new Date()) {
  const client = await db.first<{ monthly_budget_usd: number }>("SELECT monthly_budget_usd FROM client WHERE id = ?", clientId);
  if (!client) throw new Error(`Cliente desconhecido: ${clientId}`);
  const run = await db.first<{ budget_usd: number }>("SELECT budget_usd FROM job_run WHERE id = ? AND client_id = ?", jobRunId, clientId);
  if (!run) throw new Error(`Execução desconhecida: ${jobRunId}`);

  const runSpent = (await db.first<{ s: number | null }>(
    "SELECT SUM(cost_usd) s FROM cost_event WHERE client_id = ? AND job_run_id = ?", clientId, jobRunId))?.s ?? 0;
  if (runSpent + projectedUsd > run.budget_usd) throw new BudgetExceededError("run", runSpent + projectedUsd, run.budget_usd);

  const month = now.toISOString().slice(0, 7);
  const monthSpent = (await db.first<{ s: number | null }>(
    "SELECT SUM(cost_usd) s FROM cost_event WHERE client_id = ? AND substr(created_at, 1, 7) = ?", clientId, month))?.s ?? 0;
  if (monthSpent + projectedUsd > client.monthly_budget_usd) throw new BudgetExceededError("month", monthSpent + projectedUsd, client.monthly_budget_usd);
}
