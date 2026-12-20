/** Interface mínima de banco. Em produção é o D1; nos testes, SQLite em memória. */
export interface Db {
  run(sql: string, ...params: unknown[]): Promise<void>;
  first<T>(sql: string, ...params: unknown[]): Promise<T | null>;
  all<T>(sql: string, ...params: unknown[]): Promise<T[]>;
}

export function d1Db(d1: D1Database): Db {
  return {
    async run(sql, ...p) { await d1.prepare(sql).bind(...p).run(); },
    async first<T>(sql: string, ...p: unknown[]) { return (await d1.prepare(sql).bind(...p).first<T>()) ?? null; },
    async all<T>(sql: string, ...p: unknown[]) { return (await d1.prepare(sql).bind(...p).all<T>()).results; },
  };
}

export const newId = () => crypto.randomUUID();
