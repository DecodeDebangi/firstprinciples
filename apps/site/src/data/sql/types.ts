/** Shapes for the SQL course: one lesson is a list of steps drawn by components/sql/SqlLesson.tsx. */

export type Cell = string | number | boolean | null;

export interface SqlTable { name: string; cols: string[]; rows: Cell[][] }

export interface SqlResult { cols: string[]; rows: Cell[][]; /** Index of the row added on this step, which slides in. */ fresh?: number }

/** What the phone screen shows. */
export interface AppScreen {
  title: string;
  state: "empty" | "waiting" | "list" | "table";
  /** Filters the screen has switched on, drawn as chips under the title ("Veg", "₹110 or less"). */
  chips?: string[];
  /** A line under the list, e.g. when the result came back empty. */
  note?: string;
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
  /** Columns the query asks for (index into table.cols). */
  pick?: number[];
  /** Row the database is reading right now. */
  read?: number;
  /** Rows already read. */
  done?: number[];
  /** Rows already read and left out (a subset of `done`): they grey out. */
  skip?: number[];
  /** Columns the query looks at to decide (WHERE tests, ORDER BY keys, CASE conditions): outlined, not tinted. */
  test?: number[];
  /** The decision on the row being read: `pass` is true (kept), false (left out) or null (unknown, also left out). */
  check?: { text: string; pass: boolean | null; /** Replaces "kept" / "left out", e.g. the value CASE picked. */ verdict?: string };
  /** The result is still being built (rows gathered before sorting, say): verify only checks its rows are in the final result. */
  building?: boolean;
  result?: SqlResult;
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
}

/** A query to try. `fails: true` marks a mistake shown on purpose; scripts/verify-sql.mjs checks it really errors. */
export type TryIdea = string | { sql: string; fails: true };
export const ideaSql = (q: TryIdea) => (typeof q === "string" ? q : q.sql);
