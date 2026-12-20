import { newId, type Db } from "../db";
import { assertWithinBudget } from "../budget";
import { estimateCostUsd } from "../pricing";
import { PROMPTS } from "./prompts.gen";

export interface LlmProvider {
  name: string;
  complete(req: { model: string; system?: string; prompt: string; maxTokens: number }): Promise<{ text: string; inputTokens: number; outputTokens: number }>;
}

/** Provedor Anthropic via Messages API. A chave vem do ambiente (wrangler secret), nunca do código. */
export function anthropicProvider(apiKey: string, fetchImpl: typeof fetch = fetch): LlmProvider {
  return {
    name: "anthropic",
    async complete({ model, system, prompt, maxTokens }) {
      const res = await fetchImpl("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: prompt }] }),
      });
      if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
      const data = (await res.json()) as { content: { type: string; text?: string }[]; usage: { input_tokens: number; output_tokens: number } };
      return {
        text: data.content.filter((c) => c.type === "text").map((c) => c.text).join(""),
        inputTokens: data.usage.input_tokens,
        outputTokens: data.usage.output_tokens,
      };
    },
  };
}

type PromptKey = keyof typeof PROMPTS;

export function render(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => {
    if (!(k in vars)) throw new Error(`Variável ausente no prompt: ${k}`);
    return vars[k]!;
  });
}

/** Única porta de saída para LLMs: checa o teto antes, registra entrada, saída, modelo e custo depois. */
export async function callLlm(
  db: Db,
  resolve: (model: string) => LlmProvider,
  opts: { clientId: string; jobRunId: string; prompt: PromptKey; vars: Record<string, string>; articleId?: string; modelOverride?: string },
) {
  const p = PROMPTS[opts.prompt];
  const model = opts.modelOverride ?? p.model;
  const prompt = render(p.template, opts.vars);
  const provider = resolve(model);

  // Projeção conservadora: ~3 caracteres por token na entrada e o máximo de saída permitido.
  const projected = estimateCostUsd(model, Math.ceil(prompt.length / 3), p.maxTokens);
  await assertWithinBudget(db, opts.clientId, opts.jobRunId, projected);

  const out = await provider.complete({ model, prompt, maxTokens: p.maxTokens });
  const cost = estimateCostUsd(model, out.inputTokens, out.outputTokens, new Date());
  await db.run(
    `INSERT INTO cost_event (id, client_id, job_run_id, article_id, provider, model, prompt_id, prompt_version,
       input_tokens, output_tokens, cost_usd, is_estimate, request_json, response_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    newId(), opts.clientId, opts.jobRunId, opts.articleId ?? null, provider.name, model, p.id, `${p.version}#${p.sha256}`,
    out.inputTokens, out.outputTokens, cost, JSON.stringify({ prompt }), JSON.stringify({ text: out.text }));
  return { text: out.text, costUsd: cost };
}
