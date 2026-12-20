// Gera src/llm/prompts.gen.ts a partir de prompts/*.md, com hash de cada versão.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const out = {};
for (const f of readdirSync("prompts").filter((f) => f.endsWith(".md")).sort()) {
  const raw = readFileSync(`prompts/${f}`, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${f}: cabeçalho ausente`);
  const meta = Object.fromEntries(m[1].split("\n").map((l) => l.split(/:\s*/, 2)));
  const key = `${meta.id}@${meta.version}`;
  if (out[key]) throw new Error(`Versão duplicada: ${key}`);
  out[key] = { id: meta.id, version: String(meta.version), model: meta.model, maxTokens: Number(meta.max_tokens),
    template: m[2], sha256: createHash("sha256").update(raw).digest("hex").slice(0, 12) };
}
writeFileSync("src/llm/prompts.gen.ts",
  `// Gerado por scripts/build-prompts.mjs. Não edite à mão.\nexport const PROMPTS = ${JSON.stringify(out, null, 2)} as const;\n`);
console.log(`${Object.keys(out).length} prompt(s)`);
