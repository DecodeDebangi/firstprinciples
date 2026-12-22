/**
 * Helpers for writing SQL lessons. Results are computed from the world's tables here, never typed by hand, and
 * scripts/verify-sql.mjs then checks them against real Postgres.
 */
import type { AppScreen, Cell, SqlResult, SqlStep, SqlTable } from "../types";

export const rupees = (v: Cell) => `₹${v}`;
export const every = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The decision on one row: `pass` true keeps it, false or null (unknown) leaves it out. `out` is its result row. */
export interface RowCheck { pass: boolean | null; text: string; verdict?: string; out?: Cell[] }

/** Rows of `table` that pass `keep`, as a result with the columns `cols` (indexes into the table). */
export function where(table: SqlTable, cols: number[], keep: (r: Cell[]) => boolean): { result: SqlResult; skip: number[] } {
  const skip: number[] = [];
  const rows: Cell[][] = [];
  table.rows.forEach((r, i) => (keep(r) ? rows.push(cols.map((c) => r[c])) : skip.push(i)));
  return { result: { cols: cols.map((c) => table.cols[c]), rows }, skip };
}

/**
 * One step per row: the database reads it, decides, and the result grows when the row passes. Returns the steps,
 * the final result and the rows left out, for the steps that follow.
 */
export function scan(o: {
  table: SqlTable;
  query: string;
  /** Result columns; each row's result is `out`, or the picked cells. */
  cols: string[];
  pick?: number[];
  test?: number[];
  decide: (row: Cell[], i: number) => RowCheck;
  title: (row: Cell[], i: number, c: RowCheck) => string;
  say: (row: Cell[], i: number, c: RowCheck, kept: number) => string;
  app: AppScreen;
}): { steps: SqlStep[]; result: SqlResult; skip: number[] } {
  const rows: Cell[][] = [];
  const skip: number[] = [];
  const steps = o.table.rows.map((row, i): SqlStep => {
    const c = o.decide(row, i);
    const before = [...skip];
    if (c.pass === true) rows.push(c.out ?? (o.pick ?? []).map((j) => row[j]));
    else skip.push(i);
    return {
      title: o.title(row, i, c),
      say: o.say(row, i, c, rows.length),
      query: o.query,
      table: o.table,
      pick: o.pick,
      test: o.test,
      read: i,
      done: every(i),
      skip: before,
      check: { text: c.text, pass: c.pass, verdict: c.verdict },
      result: { cols: o.cols, rows: [...rows], fresh: c.pass === true ? rows.length - 1 : undefined },
      app: o.app,
    };
  });
  return { steps, result: { cols: o.cols, rows }, skip };
}

/** A phone list from a result: one card per row, `name` and `sub` built from it. */
export function list(title: string, r: SqlResult, name: (row: Cell[]) => string, sub: (row: Cell[]) => string, extra: Partial<AppScreen> = {}): AppScreen {
  return { title, state: "list", items: r.rows.map((row) => ({ name: name(row), sub: sub(row) })), ...extra };
}

/** Options and the index of the right one, so a predict question's answer can't point at the wrong option. */
export function choose(options: string[], right: string) {
  const answer = options.indexOf(right);
  if (answer < 0) throw new Error(`"${right}" isn't one of the options [${options.join(", ")}]`);
  return { options, answer };
}
