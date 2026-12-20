/**
 * Preços em US$ por milhão de tokens (entrada sem cache / saída), contexto curto.
 * Fontes oficiais conferidas em 2026-12-20:
 *   OpenAI   developers.openai.com/api/docs/pricing
 *   xAI      docs.grok.com/developers/pricing
 *   DeepSeek api-docs.deepseek.com/quick_start/pricing (pico e fora de pico)
 *   Anthropic (mantido, fora do padrão por decisão de 2026-12-20)
 * O custo registrado é estimativa até bater com a fatura do provedor.
 */
type Price = { input: number; output: number };
type Model = { provider: "openai" | "xai" | "deepseek" | "anthropic"; price: Price; offPeak?: Price };

export const MODELS: Record<string, Model> = {
  "gpt-6.1-terra": { provider: "openai", price: { input: 1, output: 5 } },
  "gpt-6.2-sol": { provider: "openai", price: { input: 2, output: 10 } },
  "gpt-6-luna": { provider: "openai", price: { input: 0.1, output: 0.5 } },
  "grok-4.3": { provider: "xai", price: { input: 1.25, output: 2.5 } },
  "grok-4.7": { provider: "xai", price: { input: 2, output: 6 } },
  "deepseek-flash": { provider: "deepseek", price: { input: 0.3, output: 1.2 }, offPeak: { input: 0.15, output: 0.6 } },
  "deepseek-v4-pro": { provider: "deepseek", price: { input: 1.32, output: 3.96 }, offPeak: { input: 0.66, output: 1.98 } },
  "claude-opus-5-5": { provider: "anthropic", price: { input: 4, output: 20 } },
  "claude-sonnet-5-5": { provider: "anthropic", price: { input: 2, output: 10 } },
  "claude-haiku-5-5": { provider: "anthropic", price: { input: 0.1, output: 0.5 } },
};

export function modelInfo(model: string): Model {
  const m = MODELS[model];
  if (!m) throw new Error(`Modelo sem preço cadastrado: ${model}. Cadastre em src/pricing.ts antes de usar.`);
  return m;
}

/** Pico da DeepSeek: 01–04 e 06–10 UTC, segunda a sexta (feriados chineses não tratados: cobra-se pico, o lado seguro). */
export function isDeepSeekPeak(at: Date): boolean {
  const day = at.getUTCDay(), h = at.getUTCHours();
  if (day === 0 || day === 6) return false;
  return (h >= 1 && h < 4) || (h >= 6 && h < 10);
}

/** Sem `at`, usa o preço cheio (projeção conservadora para o teto). */
export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number, at?: Date): number {
  const m = modelInfo(model);
  const p = at && m.offPeak && !isDeepSeekPeak(at) ? m.offPeak : m.price;
  return (inputTokens * p.input + outputTokens * p.output) / 1_000_000;
}
