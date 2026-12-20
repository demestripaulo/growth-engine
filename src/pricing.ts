/**
 * Preços em US$ por milhão de tokens. Fonte: documentação de preços da Anthropic,
 * conferida em 2026-12-20. Reconfira antes de mudar o teto; o custo registrado é
 * sempre marcado como estimativa até bater com a fatura do provedor.
 */
export const MODEL_PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 }, // prompts até 100 mil tokens
};

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const p = MODEL_PRICES[model];
  if (!p) throw new Error(`Modelo sem preço cadastrado: ${model}. Cadastre em src/pricing.ts antes de usar.`);
  return (inputTokens * p.input + outputTokens * p.output) / 1_000_000;
}
