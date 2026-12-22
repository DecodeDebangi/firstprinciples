/** Shapes for the SQL course: one lesson is a list of steps drawn by components/sql/SqlLesson.tsx. */

export type Cell = string | number | boolean | null;

export interface SqlTable { name: string; cols: string[]; rows: Cell[][] }

export interface SqlResult { cols: string[]; rows: Cell[][]; /** Index of the row added on this step, which slides in. */ fresh?: number }

/** What the phone screen shows. */
export interface AppScreen {
  title: string;
  state: "empty" | "waiting" | "list" | "table";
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
