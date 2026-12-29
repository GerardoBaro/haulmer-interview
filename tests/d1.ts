import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";

/** D1 mínimo sobre SQLite en memoria, con las migraciones reales aplicadas. */
export function crearDB(): D1Database {
  const sqlite = new Database(":memory:");
  sqlite.run("PRAGMA foreign_keys = ON");
  for (const f of readdirSync("migrations").sort()) sqlite.run(readFileSync(`migrations/${f}`, "utf8"));

  const preparar = (sql: string, args: any[] = []): any => {
    const ejecutar = () => {
      const q = sqlite.query(sql);
      if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: q.all(...args), meta: { changes: 0 } };
      return { results: [], meta: { changes: q.run(...args).changes } };
    };
    return { bind: (...a: any[]) => preparar(sql, a), all: async () => ejecutar(), run: async () => ejecutar(), ejecutar };
  };
  return {
    prepare: (sql: string) => preparar(sql),
    batch: async (s: any[]) => sqlite.transaction(() => s.map((x) => x.ejecutar()))(),
  } as unknown as D1Database;
}
