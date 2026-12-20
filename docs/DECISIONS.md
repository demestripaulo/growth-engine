# Decisões e pendências

Registro datado das decisões do projeto. Mais recente no topo.

## 2026-12-20 — Troca de provedores de IA (sem API da Anthropic por enquanto)

**Decisão do Paulo:** não usar a API paga da Anthropic agora. Usar OpenAI (ChatGPT), xAI (Grok) e DeepSeek. As três também cobram por uso, separado das assinaturas.

| Tarefa | Modelo | Preço oficial (US$/milhão, entrada/saída) |
|---|---|---|
| Redação dos artigos | gpt-6.1-terra | 1 / 5 |
| Análise do site e plano do mês | grok-4.3 | 1,25 / 2,50 |
| Tradução e triagem | deepseek-flash | 0,30 / 1,20 no pico; metade fora do pico |

- Um único adaptador no formato da OpenAI atende os três (`src/llm/providers.ts`). Endereços: api.openai.com/v1, api.grok.com/v1, api.deepseek.com.
- Falta de chave gera erro claro; o sistema nunca troca de provedor sozinho.
- DeepSeek: servidores na China. Recebe só conteúdo público (texto do site, rascunhos para tradução), nunca dados privados de clientes.
- Rastreador de IA: Claude sai, Grok entra (busca web da xAI a US$ 5 por mil chamadas). DeepSeek não tem busca web na API, então não entra no rastreador.
- Adaptador da Anthropic continua no código, fora do padrão.

**Verificado:** 18 testes (endereços, cabeçalho de chave, leitura de uso, preço de pico e fora de pico da DeepSeek, recusa de modelo sem preço).
**Não verificado:** chamada real a cada provedor (faltam as chaves); se os modelos novos da OpenAI aceitam `max_completion_tokens` em Chat Completions (a confirmar na primeira chamada).

## 2026-12-20 — Fase 1, parte 1: fundação

**Feito e verificado rodando:**
- Projeto Worker em TypeScript (`wrangler.jsonc`, cron diário 06:17 UTC, rota `/health`).
- Migração `0001_init.sql` com as 19 entidades; todas, exceto `client`, com `client_id NOT NULL`. Aplicada no D1 local do Wrangler.
- Camada única de LLM (`src/llm/llm.ts`): prompts versionados em `prompts/*.md` com hash, checagem de teto **antes** da chamada (por execução e por mês do cliente), registro de entrada, saída, modelo, versão do prompt e custo (marcado como estimativa).
- `runOnce()`: tarefas diárias idempotentes, garantidas também por `UNIQUE` no banco.
- 9 testes passando; `npm run prove-guards` remove cada proteção (teto, pulo de job repetido, UNIQUE, client_id obrigatório, auto_publish desligado) e confirma que os testes falham.

**Não verificado:**
- Chamada real a um provedor de IA (só rodou com provedor simulado; faltam as chaves no ambiente).
- Deploy do Worker no Cloudflare (falta a chave da Anthropic e o `wrangler deploy`).

**Atualização 2026-12-20:** banco D1 remoto `growth-engine` criado (região ENAM, id no `wrangler.jsonc`), migração `0001_init.sql` aplicada e registrada em `d1_migrations`, 19 tabelas conferidas. Cliente `demestritech` (teto US$ 50/mês, US$ 5 por execução, publicação automática desligada) e site `https://demestritech.com` (adaptador git, pt-BR e en-US) cadastrados.

**Próximo:** login do painel (Cloudflare Access), crawler, análise do site da Demestritech com o prompt `site-analysis@1`, pesquisa de concorrentes e de preços de freelancers e agências.

## 2026-12-20 — Fechamento da Fase 0

- **Voz da marca:** base "parceiro de vendas" (fala a língua de quem vende no Instagram), prova "especialista que traduz" (segurança e técnica sem jargão; fundador com CCNA e Fortinet FCNSA), fé como assinatura de valores, sem pregação na venda.
- **A marca nunca diz:** garantia de vendas ou faturamento; números sem fonte; depoimentos inexistentes; ataques a concorrentes pelo nome; prazos que não se cumprem sempre.
- **Prazos oficiais:** 24h para landing page; 48h para site com checkout. O site e os artigos devem usar exatamente isso.
- **Momozberries:** marca real, sem relação comercial. Não entra no portfólio com nome e marca sem autorização escrita. Opção: mesmo design com marca fictícia.
- **Preço:** oferta "clientes fundadores" (5 clientes pelo preço atual em troca de estudo de caso autorizado); subir o preço depois de 3 a 5 casos publicados. Pesquisa de preço de freelancers e agências na Fase 1.

## 2026-12-20 — Fase 0 aprovada

### Decisões
- **Primeiro cliente:** Demestritech (demestritech.com). Os artigos falam como Demestritech; OrEmet LLC é a holding e aparece só como assinatura.
- **Tom de fé:** liberado pelo dono, sem limite definido. Medir efeito nos dados por idioma.
- **Mercados:** Brasil (pt-BR, Google.com.br) e EUA (en-US).
- **Preços do site:** podem ser citados nos artigos.
- **Aprovação:** Paulo aprova um lote por semana. Publicação automática desligada.
- **Teto de gasto:** US$ 50/mês até nova decisão. Estimativa atual: ~US$ 28/mês (planilha "Orçamento mensal da ferramenta de crescimento").
- **Plataforma:** Cloudflare (Workers + Workflows/Queues + D1 + R2 + Cron). Painel servido pelo próprio Worker, login por Cloudflare Access.
- **Posições no Google:** Search Console API primeiro (site já verificado, a confirmar no acesso). DataForSEO para volume de palavras-chave e SERPs.
- **Visibilidade em IA:** APIs oficiais (OpenAI web search, Perplexity, Gemini com Google Search, Claude web search); cada pergunta roda várias vezes.

### O que o site já é (verificado no repositório `demestritech-global-hub`, commit f541410)
- TanStack Start (React) com renderização no servidor, rodando em Cloudflare Workers (`wrangler.jsonc`). Gerado com Lovable. Supabase e Stripe integrados.
- Já tem `sitemap.xml`, `robots.txt` e `llms.txt`.
- **Publicação:** adaptador Git abrindo PR no repositório do site, com rota `/blog` renderizada no servidor.

### Problemas encontrados no site
1. O servidor sempre renderiza em português; o inglês só troca no navegador. O Google e os robôs de IA nunca veem a versão em inglês, e o `hreflang` do sitemap aponta pt-BR e en-US para a mesma URL. Correção: rotas `/en/...` renderizadas no servidor.
2. Prazo inconsistente: o site promete entrega em 48h; o slogan proposto diz 24 horas.
3. "Suporte ∞" e "Resposta em até 1h" são promessas que precisam ser cumpridas sempre ou reescritas.
4. Os três sites de portfólio têm depoimentos, notas e números inventados apresentados como reais e botões de pagamento com links `REPLACE_...`. Não estão marcados como demonstração.

### Pendências
- [ ] Paulo: confirmar que a Search Console está verificada para demestritech.com e liberar acesso de leitura por conta de serviço (procedimento seguro, sem chave no chat).
- [x] Voz da marca, prazos e Momozberries: decididos (ver topo).
- [ ] Paulo: conta comercial do Instagram ligada a uma Página do Facebook.
- [ ] Verificar na Fase 1: taxa por requisição da Perplexity e API atual (Sonar Chat Completions sem suporte desde 27/09/2026); preço da busca web do Claude.
