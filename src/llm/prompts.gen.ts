// Gerado por scripts/build-prompts.mjs. Não edite à mão.
export const PROMPTS = {
  "site-analysis@1": {
    "id": "site-analysis",
    "version": "1",
    "model": "claude-opus-5-5",
    "maxTokens": 4000,
    "template": "Você analisa o site de um negócio para planejar conteúdo. Responda em {{locale}}.\n\nRegras:\n- Use apenas o que está nas páginas abaixo. Não invente serviços, preços, números, clientes ou depoimentos.\n- Quando algo não estiver nas páginas, escreva \"não encontrado no site\".\n- Marque qualquer inferência como \"não verificado\".\n\nDevolva JSON com: services[], audience, differentiators[], tone_of_voice, prices_found[], promises_found[], gaps[].\n\nPáginas:\n{{pages}}\n",
    "sha256": "8848ae495b74"
  }
} as const;
