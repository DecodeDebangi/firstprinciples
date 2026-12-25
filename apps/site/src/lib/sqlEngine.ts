/**
 * Real Postgres in the reader's browser (PGlite, Postgres compiled to WebAssembly). Nothing loads until a reader
 * opens "Try it": the first call downloads it (a few MB, cached by the browser after that) and seeds the course's
 * tables from data/sql/world.ts. One database is shared by every lesson on the page; Reset puts the rows back.
 */
import type { PGlite } from "@electric-sql/pglite";
import type { Cell } from "../data/sql/types";
import { EXTENSIONS_SQL, seedSql } from "../data/sql/world";

export type RunOutcome =
  | { kind: "rows"; cols: string[]; rows: Cell[][]; ms: number; cut: boolean }
  | { kind: "done"; command: string; affected: number; ms: number }
  | { kind: "error"; message: string; hint?: string; where?: string };

/** Results longer than this are cut, so a runaway query can't flood the page. */
const MAX_ROWS = 200;

let db: Promise<PGlite> | null = null;

export function engine(): Promise<PGlite> {
  db ??= (async () => {
    const [{ PGlite, types }, { pageinspect }, { pg_walinspect }] = await Promise.all([
      import("@electric-sql/pglite"),
      import("@electric-sql/pglite/contrib/pageinspect"),
      import("@electric-sql/pglite/contrib/pg_walinspect"),
    ]);
    // Dates, times and JSON come back as Postgres writes them ("2026-12-21 18:45:00+00"), the same text the lessons show.
    const asText = (v: string) => v;
    const d = await PGlite.create({ parsers: { [types.TIMESTAMPTZ]: asText, [types.TIMESTAMP]: asText, [types.DATE]: asText, [types.TIME]: asText, [types.INTERVAL]: asText, [types.JSON]: asText, [types.JSONB]: asText }, extensions: { pageinspect, pg_walinspect } });
    await d.exec(`${seedSql()}\n${EXTENSIONS_SQL}`);
    return d;
  })().catch((e) => { db = null; throw e; });
  return db;
}

export async function resetData(): Promise<void> {
  const d = await engine();
  // End a transaction the reader left open (or broken by an error) first; outside one, ROLLBACK only warns.
  await d.exec("ROLLBACK;");
  // Back to the owner, in case the reader switched role (SET ROLE), which can't drop the tables.
  await d.exec("RESET ROLE;");
  await d.exec(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;\n${seedSql()}\n${EXTENSIONS_SQL}`);
}

const cell = (v: unknown): Cell =>
  v === null || v === undefined ? null
  : typeof v === "number" || typeof v === "boolean" || typeof v === "string" ? v
  : v instanceof Date ? v.toISOString().replace("T", " ").replace(/\.000Z$/, "")
  : typeof v === "bigint" ? Number(v)
  : JSON.stringify(v);

/** Runs one or more statements. Shows the last result that returned rows, else what the last statement changed. */
export async function run(sql: string): Promise<RunOutcome> {
  const d = await engine();
  const t0 = performance.now();
  try {
    const results = await d.exec(sql, { rowMode: "array" });
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const withRows = [...results].reverse().find((r) => r.fields.length > 0);
    if (withRows) {
      const rows = (withRows.rows as unknown as unknown[][]).slice(0, MAX_ROWS).map((r) => r.map(cell));
      return { kind: "rows", cols: withRows.fields.map((f) => f.name), rows, ms, cut: withRows.rows.length > MAX_ROWS };
    }
    const last = results.at(-1);
    return { kind: "done", command: last?.command ?? "OK", affected: last?.affectedRows ?? 0, ms };
  } catch (e) {
    const err = e as { message?: string; hint?: string; position?: string };
    return { kind: "error", message: err.message ?? String(e), hint: err.hint, where: err.position ? pointAt(sql, Number(err.position)) : undefined };
  }
}

/** The line of the query where Postgres stopped, with a caret under the spot. */
function pointAt(sql: string, pos: number): string | undefined {
  if (!pos) return undefined;
  const before = sql.slice(0, pos - 1);
  const lineStart = before.lastIndexOf("\n") + 1;
  const lineEnd = sql.indexOf("\n", lineStart);
  const line = sql.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
  return `${line}\n${" ".repeat(pos - 1 - lineStart)}^`;
}

/**
 * The current rows of a table, for the live table panel. Null if it no longer exists, "aborted" while a transaction
 * that hit an error is still open (Postgres refuses every query until ROLLBACK).
 */
export async function tableNow(name: string): Promise<{ cols: string[]; rows: Cell[][] } | "aborted" | null> {
  const r = await run(`SELECT * FROM ${name} ORDER BY 1;`);
  if (r.kind === "rows") return { cols: r.cols, rows: r.rows };
  return r.kind === "error" && r.message.includes("current transaction is aborted") ? "aborted" : null;
}
