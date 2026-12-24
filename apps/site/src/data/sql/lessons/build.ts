/**
 * Helpers for writing SQL lessons. Results are computed from the world's tables here, never typed by hand, and
 * scripts/verify-sql.mjs then checks them against real Postgres.
 */
import type { AppScreen, Cell, JoinView, SqlResult, SqlStep, SqlTable } from "../types";

export const rupees = (v: Cell) => `₹${v}`;
/** orders columns that matter before chapter 3's qty and placed_at: id, customer_id, dish_id, rider_id. */
export const ORDER_KEYS = [0, 1, 2, 3];
export const every = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * The decision on one row: `pass` true keeps it, false or null (unknown) leaves it out. `out` is its result row, or
 * `outs` its result rows when one row makes several (a join with two matches). `match` lights rows of the joined table.
 */
export interface RowCheck { pass: boolean | null; text: string; verdict?: string; out?: Cell[]; outs?: Cell[][]; match?: number[]; /** Rows of the main table to light, e.g. the window this row sees. */ lit?: number[]; /** Cells changed so far ([row, column]), for a write. */ changed?: [number, number][]; /** Rows deleted so far, for a write. */ gone?: number[] }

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
  /** Read the rows in this order (indexes into the table), e.g. sorted for a window's ORDER BY. Default: table order. */
  order?: number[];
  /** `i` is the row's index in the table, `k` its place in the reading order. */
  decide: (row: Cell[], i: number, k: number) => RowCheck;
  title: (row: Cell[], i: number, c: RowCheck, k: number) => string;
  /** The main table's name in the query (AS). */
  as?: string;
  /** The joined table; each step lights the rows `decide` matched. */
  join?: Omit<JoinView, "match">;
  /** Columns of the main table to draw. */
  show?: number[];
  say: (row: Cell[], i: number, c: RowCheck, kept: number, k: number) => string;
  app: AppScreen;
  /** The query writes: draw the table as it was before it, with each row's `changed` cells or `gone` marked as it is read. */
  before?: boolean;
}): { steps: SqlStep[]; result: SqlResult; skip: number[] } {
  const rows: Cell[][] = [];
  const skip: number[] = [];
  const order = o.order ?? every(o.table.rows.length);
  const steps = order.map((i, k): SqlStep => {
    const row = o.table.rows[i];
    const c = o.decide(row, i, k);
    const before = [...skip];
    const from = rows.length;
    if (c.pass === true) rows.push(...(c.outs ?? [c.out ?? (o.pick ?? []).map((j) => row[j])]));
    else skip.push(i);
    return {
      title: o.title(row, i, c, k),
      say: o.say(row, i, c, rows.length, k),
      query: o.query,
      table: o.table,
      as: o.as,
      show: o.show,
      lit: c.lit,
      before: o.before,
      changed: c.changed,
      gone: c.gone,
      join: o.join && { ...o.join, match: c.match ?? [] },
      pick: o.pick,
      test: o.test,
      read: i,
      done: order.slice(0, k),
      skip: o.before ? undefined : before,
      check: { text: c.text, pass: c.pass, verdict: c.verdict },
      result: { cols: o.cols, rows: [...rows], fresh: rows.length > from ? from : undefined },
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

/** Indexes of the rows of `t` whose column `col` equals `v`. NULL equals nothing, as in SQL. */
export function matches(t: SqlTable, col: string, v: Cell): number[] {
  const j = t.cols.indexOf(col);
  if (j < 0) throw new Error(`${t.name} has no column ${col}`);
  return v === null ? [] : t.rows.flatMap((r, i) => (r[j] === v ? [i] : []));
}

/** "a", "a and b", "a, b and c". */
export const and = (xs: unknown[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * EXPLAIN ANALYZE with the numbers that change from run to run (times, cache counts) switched off, so what's left
 * (the plan, rows found, rows thrown away) is the same on every run and verify can check it. Put a query after it.
 */
export const EXPLAIN_RUN = "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF,\n         BUFFERS OFF, SUMMARY OFF)\n";

/** An EXPLAIN result: one plan line per row, as Postgres prints them; `hl` lights lines (0-based). */
export const plan = (lines: string[], hl?: number[]): SqlResult => ({ cols: ["QUERY PLAN"], rows: lines.map((l) => [l]), hl });
