/** Shapes for the SQL course: one lesson is a list of steps drawn by components/sql/SqlLesson.tsx. */

export type Cell = string | number | boolean | null;

export interface SqlTable {
  name: string;
  cols: string[];
  rows: Cell[][];
  /** Foreign keys: a column whose values must be an id in another table, e.g. { customer_id: "customers" }. */
  refs?: Record<string, string>;
  /** Postgres types for columns that can't be told from their values, e.g. { placed_at: "timestamptz" }. */
  types?: Record<string, string>;
}

/** A second table on the stage, for joins: the rows that match the row being read light up. */
export interface JoinView {
  table: SqlTable;
  /** The name the query gives this copy of the table (AS), shown in the panel title. */
  as?: string;
  pick?: number[];
  test?: number[];
  /** Rows matching the row being read. */
  match?: number[];
  /** Columns to draw (indexes), when some don't matter here; all by default. */
  show?: number[];
}

export interface SqlResult { cols: string[]; rows: Cell[][]; /** First row added on this step: it and every row after it slide in. */ fresh?: number; /** Rows to highlight, e.g. the plan line being read. */ hl?: number[] }

/**
 * An index on the main table, drawn as its sorted entries: the key columns, then the row id each points at. verify
 * checks the entries are exactly the table's rows sorted by the key (then id).
 */
export interface IndexView {
  name: string;
  /** Key columns, in order. */
  on: string[];
  entries: Cell[][];
  /** Entries looked at so far, e.g. a binary search's probes. */
  read?: number[];
  /** Entries that match. */
  hit?: number[];
  /** An entry just added (by an INSERT). */
  fresh?: number;
}

/**
 * A primary-key B-tree over ids 1 to `total`, two levels deep: a root page of separator keys over leaf pages of
 * `perLeaf` ids each. The lesson's `claims` check these numbers against the real index.
 */
export interface BTreeView {
  name: string;
  total: number;
  perLeaf: number;
  /** The id being looked up, and how far the lookup has got. */
  find?: number;
  at?: "root" | "leaf" | "row";
}

/** What the phone screen shows. */
export interface AppScreen {
  title: string;
  /** "error": the app was told the change failed; `note` says what the user sees. */
  state: "empty" | "waiting" | "list" | "table" | "error";
  /** Filters the screen has switched on, drawn as chips under the title ("Veg", "₹110 or less"). */
  chips?: string[];
  /** A line under the list, e.g. when the result came back empty. */
  note?: string;
  /** A text box on the screen and what the user typed in it, e.g. a search. */
  field?: { label: string; value: string };
  /** For "list": one card per row. */
  items?: { name: string; sub: string }[];
  /** For "table": the rows the screen received. */
  table?: SqlResult;
}

export interface SqlStep {
  title: string;
  /** The step's words: the decision, with the real values. One or two sentences. */
  say: string;
  query?: string;
  /** Which way the query or the result is travelling on this step. */
  wire?: "to-db" | "to-app";
  table: SqlTable;
  /** The name the query gives the main table (AS), shown in the panel title. */
  as?: string;
  /** The joined table, drawn under the main one. */
  join?: JoinView;
  /** Columns of the main table to draw (indexes), when some don't matter here; all by default. */
  show?: number[];
  /** Columns the query asks for (index into table.cols). */
  pick?: number[];
  /** Row the database is reading right now. */
  read?: number;
  /** Rows already read. */
  done?: number[];
  /** Rows of the main table to light up together, e.g. the rows a recursive query finds in one round. */
  lit?: number[];
  /** Rows already read and left out (a subset of `done`): they grey out. */
  skip?: number[];
  /** Columns the query looks at to decide (WHERE tests, ORDER BY keys, CASE conditions): outlined, not tinted. */
  test?: number[];
  /** The decision on the row being read: `pass` is true (kept), false (left out) or null (unknown, also left out). */
  check?: { text: string; pass: boolean | null; /** Replaces "kept" / "left out", e.g. the value CASE picked. */ verdict?: string };
  /** The result is still being built (rows gathered before sorting, say): verify only checks its rows are in the final result. */
  building?: boolean;
  /**
   * The result is a picture of work in progress that no query returns on its own (running totals, buckets being
   * filled, a clause half-way through a query). It's labelled "so far", and verify doesn't compare it.
   */
  draft?: boolean;
  /** Lines of the query to highlight (0-based), e.g. the clause running now. */
  lines?: number[];
  result?: SqlResult;
  /**
   * The query fails with exactly this Postgres error (verify checks it), shown in place of the result. A failed
   * statement changes nothing, so the tables are compared as they were before it.
   */
  error?: string;
  /**
   * The table is drawn as it was before this step's query ran, e.g. while an UPDATE or DELETE is still reading its
   * rows (`changed` and `gone` show what it is about to do). verify compares it with that snapshot.
   */
  before?: boolean;
  /** Cells of the main table this step changes, as [row, column]: highlighted. */
  changed?: [number, number][];
  /** Rows of the main table this step deletes: struck out (draw them with `before`). */
  gone?: number[];
  /** The table really has this many rows; only its first `table.rows.length` (by id) are drawn. */
  total?: number;
  index?: IndexView;
  btree?: BTreeView;
  app: AppScreen;
  /** Asked before this step is shown. */
  ask?: { q: string; options: string[]; answer: number };
}

export interface SqlQuizQuestion { q: string; options: string[]; answer: number; why: string }

export interface SqlLessonData {
  slug: string;
  title: string;
  brief: string;
  steps: SqlStep[];
  quiz: SqlQuizQuestion[];
  /** The playground: which table the live panel shows, a line of guidance and queries to try. */
  tryIt?: { table: string; say: string; queries: TryIdea[] };
  /**
   * Facts the lesson states about Postgres's insides (pages, levels), each a query on a freshly seeded database that
   * must return exactly `expect`. verify runs them with the pageinspect extension; the lesson page doesn't.
   */
  claims?: { what: string; sql: string; expect: Cell[][] }[];
}

/**
 * A query to try. `fails: true` marks a mistake shown on purpose, and `because` is a piece of the error it should
 * give ("foreign key"); scripts/verify-sql.mjs checks it fails for that reason.
 */
export type TryIdea = string | { sql: string; fails: true; because: string };
export const ideaSql = (q: TryIdea) => (typeof q === "string" ? q : q.sql);
