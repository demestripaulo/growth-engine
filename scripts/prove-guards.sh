#!/usr/bin/env bash
# Remove cada proteção de propósito e confirma que algum teste falha. Restaura tudo ao final.
set -u
fail=0
mutate() { # $1 descrição, $2 arquivo, $3 expressão sed
  cp "$2" "$2.bak"; sed -i "$3" "$2"
  if npx vitest run --silent >/dev/null 2>&1; then echo "FALHA NA PROVA: testes passaram sem '$1'"; fail=1
  else echo "ok: sem '$1', os testes falham"; fi
  mv "$2.bak" "$2"
}
mutate "checagem de teto de gasto" src/llm/llm.ts 's/^  await assertWithinBudget/  \/\/ await assertWithinBudget/'
mutate "pulo de job já executado" src/jobs.ts 's/if (existing \&\& existing.status !== "failed") return/if (false) return/'
mutate "UNIQUE de job_run" migrations/0001_init.sql 's/^  UNIQUE (client_id, job_type, idempotency_key)/  CHECK (1)/'
mutate "client_id obrigatório em cost_event" migrations/0001_init.sql '/CREATE TABLE cost_event/,/client_id/ s/client_id TEXT NOT NULL/client_id TEXT/'
mutate "auto_publish desligado por padrão" migrations/0001_init.sql 's/auto_publish INTEGER NOT NULL DEFAULT 0/auto_publish INTEGER NOT NULL DEFAULT 1/'
npx vitest run --silent >/dev/null 2>&1 && echo "estado restaurado: testes verdes" || { echo "ERRO: restauração falhou"; fail=1; }
exit $fail
