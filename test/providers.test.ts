import { describe, it, expect } from "vitest";
import { openAiCompatibleProvider, providerFor } from "../src/llm/providers";
import { estimateCostUsd, isDeepSeekPeak } from "../src/pricing";

function capture(reply: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}
const reply = { choices: [{ message: { content: "olá" } }], usage: { prompt_tokens: 120, completion_tokens: 30 } };

describe("adaptador compatível com OpenAI", () => {
  it.each([
    ["openai", "https://api.openai.com/v1/chat/completions", "max_completion_tokens"],
    ["xai", "https://api.grok.com/v1/chat/completions", "max_tokens"],
    ["deepseek", "https://api.deepseek.com/chat/completions", "max_tokens"],
  ] as const)("%s: endereço, chave no cabeçalho e leitura do uso", async (name, url, limitField) => {
    const { calls, fetchImpl } = capture(reply);
    const out = await openAiCompatibleProvider(name, "chave-teste", fetchImpl).complete({ model: "m", prompt: "oi", maxTokens: 50 });
    expect(out).toEqual({ text: "olá", inputTokens: 120, outputTokens: 30 });
    expect(calls[0]!.url).toBe(url);
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer chave-teste");
    const body = JSON.parse(calls[0]!.init.body as string);
    expect(body[limitField]).toBe(50);
    expect(body.messages).toEqual([{ role: "user", content: "oi" }]);
  });

  it("erro do provedor vira exceção, nunca texto vazio", async () => {
    const fetchImpl = (async () => new Response("limite", { status: 429 })) as unknown as typeof fetch;
    await expect(openAiCompatibleProvider("deepseek", "k", fetchImpl).complete({ model: "m", prompt: "x", maxTokens: 1 }))
      .rejects.toThrow("deepseek 429");
  });
});

describe("escolha de provedor", () => {
  it("escolhe pelo modelo", () => {
    const keys = { OPENAI_API_KEY: "a", XAI_API_KEY: "b", DEEPSEEK_API_KEY: "c" };
    expect(providerFor("gpt-6.1-terra", keys).name).toBe("openai");
    expect(providerFor("grok-4.3", keys).name).toBe("xai");
    expect(providerFor("deepseek-flash", keys).name).toBe("deepseek");
  });
  it("sem chave do provedor, falha com mensagem clara em vez de trocar de provedor", () => {
    expect(() => providerFor("grok-4.3", { OPENAI_API_KEY: "a" })).toThrow(/Chave ausente para xai/);
  });
  it("modelo sem preço cadastrado é recusado", () => {
    expect(() => providerFor("modelo-inventado", {})).toThrow(/sem preço cadastrado/);
  });
});

describe("preço da DeepSeek por horário", () => {
  const terca0800 = new Date("2026-12-22T08:00:00Z"), terca1200 = new Date("2026-12-22T12:00:00Z"), sabado0800 = new Date("2026-12-26T08:00:00Z");
  it("pico só em dia útil, 01–04 e 06–10 UTC", () => {
    expect(isDeepSeekPeak(terca0800)).toBe(true);
    expect(isDeepSeekPeak(terca1200)).toBe(false);
    expect(isDeepSeekPeak(sabado0800)).toBe(false);
  });
  it("fora do pico custa metade; sem horário, cobra pico (lado seguro)", () => {
    expect(estimateCostUsd("deepseek-flash", 1_000_000, 0, terca0800)).toBeCloseTo(0.3);
    expect(estimateCostUsd("deepseek-flash", 1_000_000, 0, terca1200)).toBeCloseTo(0.15);
    expect(estimateCostUsd("deepseek-flash", 1_000_000, 0)).toBeCloseTo(0.3);
  });
});
