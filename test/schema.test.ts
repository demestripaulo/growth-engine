import { describe, it, expect } from "vitest";
import { testDb } from "./helpers";

describe("esquema", () => {
  it("toda tabela, exceto client, tem client_id obrigatório", async () => {
    const db = testDb();
    const tables = await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' AND name <> 'client'");
    expect(tables.length).toBe(18);
    for (const { name } of tables) {
      const cols = await db.all<{ name: string; notnull: number }>(`PRAGMA table_info(${name})`);
      const c = cols.find((x) => x.name === "client_id");
      expect(c, `${name} sem client_id`).toBeDefined();
      expect(c!.notnull, `${name}.client_id aceita nulo`).toBe(1);
    }
  });

  it("publicação automática nasce desligada", async () => {
    const db = testDb();
    await db.run("INSERT INTO client (id, name) VALUES ('c', 'C')");
    expect((await db.first<{ auto_publish: number }>("SELECT auto_publish FROM client"))!.auto_publish).toBe(0);
  });
});
