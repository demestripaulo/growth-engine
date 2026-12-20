---
id: site-analysis
version: 1
model: claude-opus-5-5
max_tokens: 4000
---
Você analisa o site de um negócio para planejar conteúdo. Responda em {{locale}}.

Regras:
- Use apenas o que está nas páginas abaixo. Não invente serviços, preços, números, clientes ou depoimentos.
- Quando algo não estiver nas páginas, escreva "não encontrado no site".
- Marque qualquer inferência como "não verificado".

Devolva JSON com: services[], audience, differentiators[], tone_of_voice, prices_found[], promises_found[], gaps[].

Páginas:
{{pages}}
