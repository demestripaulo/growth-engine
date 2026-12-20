import { modelInfo } from "../pricing";
import { anthropicProvider, type LlmProvider } from "./llm";

const BASE_URLS = {
  openai: "https://api.openai.com/v1",
  xai: "https://api.grok.com/v1",
  deepseek: "https://api.deepseek.com",
} as const;

/** OpenAI, xAI e DeepSeek aceitam o formato de Chat Completions da OpenAI. */
export function openAiCompatibleProvider(
  name: keyof typeof BASE_URLS, apiKey: string, fetchImpl: typeof fetch = fetch,
): LlmProvider {
  return {
    name,
    async complete({ model, system, prompt, maxTokens }) {
      const messages = [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }];
      // A OpenAI usa max_completion_tokens nos modelos novos; xAI e DeepSeek usam max_tokens.
      const limit = name === "openai" ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens };
      const res = await fetchImpl(`${BASE_URLS[name]}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, ...limit }),
      });
      if (!res.ok) throw new Error(`${name} ${res.status}: ${await res.text()}`);
      const data = (await res.json()) as {
        choices: { message: { content: string | null } }[];
        usage: { prompt_tokens: number; completion_tokens: number };
      };
      return {
        text: data.choices[0]?.message.content ?? "",
        inputTokens: data.usage.prompt_tokens,
        outputTokens: data.usage.completion_tokens,
      };
    },
  };
}

export type ProviderKeys = { OPENAI_API_KEY?: string; XAI_API_KEY?: string; DEEPSEEK_API_KEY?: string; ANTHROPIC_API_KEY?: string };

/** Escolhe o provedor pelo modelo. Falta de chave é erro claro, nunca uma troca silenciosa de provedor. */
export function providerFor(model: string, keys: ProviderKeys, fetchImpl: typeof fetch = fetch): LlmProvider {
  const { provider } = modelInfo(model);
  const key = { openai: keys.OPENAI_API_KEY, xai: keys.XAI_API_KEY, deepseek: keys.DEEPSEEK_API_KEY, anthropic: keys.ANTHROPIC_API_KEY }[provider];
  if (!key) throw new Error(`Chave ausente para ${provider} (modelo ${model}). Cadastre como segredo no Worker.`);
  return provider === "anthropic" ? anthropicProvider(key, fetchImpl) : openAiCompatibleProvider(provider, key, fetchImpl);
}
