-- Esquema inicial. Regra: toda tabela (exceto client) carrega client_id desde o primeiro dia.
PRAGMA foreign_keys = ON;

CREATE TABLE client (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  monthly_budget_usd REAL NOT NULL DEFAULT 50,
  per_run_budget_usd REAL NOT NULL DEFAULT 5,
  auto_publish INTEGER NOT NULL DEFAULT 0 CHECK (auto_publish IN (0, 1)), -- desligado por padrão
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE site (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  base_url TEXT NOT NULL,
  cms_adapter TEXT NOT NULL, -- 'git' | 'memory'
  languages TEXT NOT NULL DEFAULT 'pt-BR',
  UNIQUE (client_id, base_url)
);

CREATE TABLE crawl_page (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  site_id TEXT NOT NULL REFERENCES site(id),
  url TEXT NOT NULL,
  status INTEGER,
  title TEXT,
  meta_description TEXT,
  h1 TEXT,
  content_text TEXT,
  content_hash TEXT,
  crawled_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (client_id, url)
);

CREATE TABLE competitor (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  name TEXT NOT NULL,
  url TEXT,
  notes TEXT,
  source TEXT, -- de onde veio (busca, indicação do cliente)
  UNIQUE (client_id, url)
);

CREATE TABLE keyword (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  term TEXT NOT NULL,
  locale TEXT NOT NULL,
  monthly_volume INTEGER,
  difficulty REAL,
  cluster TEXT,
  source TEXT,
  UNIQUE (client_id, term, locale)
);

CREATE TABLE question (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  text TEXT NOT NULL,
  locale TEXT NOT NULL,
  cluster TEXT,
  source TEXT,
  UNIQUE (client_id, text, locale)
);

CREATE TABLE content_plan_item (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  month TEXT NOT NULL, -- 'YYYY-MM'
  scheduled_date TEXT NOT NULL,
  keyword_id TEXT REFERENCES keyword(id),
  question_id TEXT REFERENCES question(id),
  working_title TEXT NOT NULL,
  cluster TEXT,
  status TEXT NOT NULL DEFAULT 'proposed', -- proposed | approved | rejected | written
  UNIQUE (client_id, scheduled_date)
);

CREATE TABLE article (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  plan_item_id TEXT REFERENCES content_plan_item(id),
  locale TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- draft | in_review | approved | rejected | published
  current_revision_id TEXT,
  UNIQUE (client_id, locale, slug),
  UNIQUE (client_id, plan_item_id, locale)
);

CREATE TABLE article_revision (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  article_id TEXT NOT NULL REFERENCES article(id),
  body_md TEXT NOT NULL,
  meta_json TEXT NOT NULL, -- title, description, json-ld, fontes
  quality_report_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE review_decision (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  article_id TEXT REFERENCES article(id),
  social_post_id TEXT,
  revision_id TEXT,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'changes_requested')),
  reviewer TEXT NOT NULL,
  notes TEXT,
  decided_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE publication (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  article_id TEXT NOT NULL REFERENCES article(id),
  revision_id TEXT NOT NULL,
  adapter TEXT NOT NULL,
  external_ref TEXT, -- URL do PR ou id no CMS
  published_url TEXT,
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (client_id, article_id, revision_id) -- republicar a mesma revisão não duplica
);

CREATE TABLE translation (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  source_article_id TEXT NOT NULL REFERENCES article(id),
  target_article_id TEXT NOT NULL REFERENCES article(id),
  UNIQUE (client_id, source_article_id, target_article_id)
);

CREATE TABLE audit_issue (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  site_id TEXT NOT NULL REFERENCES site(id),
  url TEXT NOT NULL,
  kind TEXT NOT NULL,
  severity TEXT NOT NULL,
  auto_fixable INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  details_json TEXT,
  found_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE ai_query (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  text TEXT NOT NULL,
  locale TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (client_id, text, locale)
);

CREATE TABLE ai_query_run (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  ai_query_id TEXT NOT NULL REFERENCES ai_query(id),
  engine TEXT NOT NULL, -- openai | perplexity | gemini | claude
  model TEXT NOT NULL,
  run_index INTEGER NOT NULL, -- cada pergunta roda várias vezes
  round TEXT NOT NULL, -- ex.: '2026-W52'
  brand_mentioned INTEGER NOT NULL,
  brand_position INTEGER,
  answer_text TEXT NOT NULL,
  ran_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (client_id, ai_query_id, engine, round, run_index)
);

CREATE TABLE ai_citation (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  ai_query_run_id TEXT NOT NULL REFERENCES ai_query_run(id),
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  position INTEGER
);

CREATE TABLE social_post (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  article_id TEXT REFERENCES article(id),
  network TEXT NOT NULL, -- instagram | facebook
  status TEXT NOT NULL DEFAULT 'draft', -- draft | in_review | approved | scheduled | posted
  assets_json TEXT,
  caption TEXT,
  scheduled_for TEXT,
  external_id TEXT,
  UNIQUE (client_id, article_id, network)
);

CREATE TABLE job_run (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  job_type TEXT NOT NULL,
  idempotency_key TEXT NOT NULL, -- ex.: 'write_article:2026-12-21'
  status TEXT NOT NULL, -- running | succeeded | failed
  budget_usd REAL NOT NULL,
  error TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  UNIQUE (client_id, job_type, idempotency_key)
);

CREATE TABLE cost_event (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES client(id),
  job_run_id TEXT REFERENCES job_run(id),
  article_id TEXT,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_id TEXT,
  prompt_version TEXT,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  units INTEGER NOT NULL DEFAULT 0, -- chamadas de busca, SERPs etc.
  cost_usd REAL NOT NULL,
  is_estimate INTEGER NOT NULL DEFAULT 1,
  request_json TEXT,
  response_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_cost_event_client_month ON cost_event (client_id, created_at);
CREATE INDEX idx_cost_event_job ON cost_event (job_run_id);
