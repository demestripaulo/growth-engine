# Decisões e pendências

Registro datado das decisões do projeto. Mais recente no topo.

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
- [ ] Paulo: escolher a voz da marca (proposta enviada no chat em 2026-12-20).
- [ ] Paulo: decidir prazo oficial (24h ou 48h) e para quais serviços vale.
- [ ] Paulo: dizer se Momozberries é cliente real e se pode entrar no portfólio.
- [ ] Paulo: conta comercial do Instagram ligada a uma Página do Facebook.
- [ ] Verificar na Fase 1: taxa por requisição da Perplexity e API atual (Sonar Chat Completions sem suporte desde 27/09/2026); preço da busca web do Claude.
