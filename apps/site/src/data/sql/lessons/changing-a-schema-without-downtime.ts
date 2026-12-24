/** Lesson 48: ALTER TABLE locks the table; keep changes instant, or do them in small steps the app can live through. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, LOG_ROWS, logCols, logRows } from "../world";
import { choose } from "./build";

const APP = "Admin";
const peek = logRows(3);
const rated: SqlTable = { ...peek, cols: [...logCols, "rating"], rows: peek.rows.map((r) => [...r, 0]) };
const n = (x: number) => x.toLocaleString("en-US");
const A = 2; // area
const withLocality: SqlTable = { ...customers, cols: [...customers.cols, "locality"], rows: customers.rows.map((r) => [...r, null]) };
const filled: SqlTable = { ...withLocality, rows: customers.rows.map((r) => [...r, r[A]]) };
const dropped: SqlTable = { ...customers, cols: ["id", "name", "referred_by", "locality"], rows: customers.rows.map((r): Cell[] => [r[0], r[1], r[3], r[A]]) };
const LOC = customers.cols.length; // the new column's index
const check = "SELECT pg_relation_filenode('order_log') = f\n  AS same_file\nFROM file_before;";
const admin = (note: string, state: "list" | "waiting" = "list") => ({ title: APP, state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "changing-a-schema-without-downtime",
  title: "Changing a schema without downtime",
  brief: "ALTER TABLE takes a lock that makes every other query on the table wait. A change that finishes instantly is harmless; one that rewrites millions of rows is an outage. So keep changes instant, and do big ones in small steps.",
  steps: [
    {
      title: "ALTER TABLE takes a lock",
      say: "Most ALTER TABLE commands take the strongest lock there is on the table: until they finish, every other query on it, even a plain SELECT, waits in a queue. The question is always: how long will this take?",
      table: peek,
      total: LOG_ROWS,
      app: admin("Live traffic: orders being placed"),
    },
    {
      title: "Note the table's file",
      say: "Each table's rows live in a file on disk. Save the file's id, so we can tell afterwards whether a change rewrote the table.",
      query: "CREATE TEMP TABLE file_before AS\n  SELECT pg_relation_filenode('order_log') AS f;",
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      app: admin("Checking", "waiting"),
    },
    {
      title: "Instant: a column with a default",
      say: `Add a rating column, 0 for every order. Postgres doesn't write 0 into ${n(LOG_ROWS)} rows: it notes the default once, and rows without a value read as 0. Same file afterwards: nothing was rewritten, so the lock lasted a moment.`,
      query: `ALTER TABLE order_log\n  ADD COLUMN rating integer NOT NULL DEFAULT 0;\n${check}`,
      wire: "to-app",
      table: rated,
      total: LOG_ROWS,
      pick: [5],
      result: { cols: ["same_file"], rows: [[true]] },
      app: admin("rating added in an instant"),
    },
    {
      title: "Slow: changing a column's type",
      say: `Widening qty from integer to bigint changes how every value is stored, so Postgres writes a whole new copy of the table: a new file. ${n(LOG_ROWS)} rows is quick, but on 50 million rows it can take minutes, with every query on the table waiting the whole time.`,
      query: "UPDATE file_before\n  SET f = pg_relation_filenode('order_log');\nALTER TABLE order_log\n  ALTER COLUMN qty TYPE bigint;\n" + check,
      wire: "to-app",
      table: rated,
      total: LOG_ROWS,
      pick: [3],
      result: { cols: ["same_file"], rows: [[false]] },
      app: admin("qty rewritten: table was locked throughout"),
      ask: { q: "Which change rewrites the whole table?", ...choose(["ADD COLUMN rating integer DEFAULT 0", "ALTER COLUMN qty TYPE bigint"], "ALTER COLUMN qty TYPE bigint") },
    },
    {
      title: "Renaming, in small steps",
      say: "Say area should be called locality. RENAME is instant, but the app still asks for area, and breaks the moment it's renamed. So change it in steps the app survives: first add the new column, empty.",
      query: "ALTER TABLE customers\n  ADD COLUMN locality text;",
      wire: "to-db",
      table: withLocality,
      pick: [LOC],
      app: admin("Step 1 of 4: add locality"),
    },
    {
      title: "Copy the values across",
      say: "Deploy app code that writes both columns, then copy the old values over. On a big table, do it in batches (WHERE id BETWEEN 1 AND 10000, and so on), so no single UPDATE holds rows locked for long.",
      query: "UPDATE customers\nSET locality = area\nWHERE locality IS NULL;",
      wire: "to-db",
      table: filled,
      changed: customers.rows.map((_, i): [number, number] => [i, LOC]),
      app: admin("Step 2 of 4: copy area to locality"),
    },
    {
      title: "Switch the reads",
      say: "Deploy app code that reads locality and no longer touches area. Nothing changes in the database at this step; the app has simply stopped needing the old column.",
      table: filled,
      pick: [LOC],
      app: admin("Step 3 of 4: the app reads locality"),
    },
    {
      title: "Drop the old column",
      say: "Only now drop area. Dropping a column is instant too: Postgres just marks it gone. At no point was the app reading a column that wasn't there. Add, copy, switch, drop: often called expand and contract.",
      query: "ALTER TABLE customers\n  DROP COLUMN area;",
      wire: "to-app",
      table: dropped,
      app: admin("Step 4 of 4: area dropped"),
    },
    {
      title: "Indexes without blocking",
      say: "CREATE INDEX blocks writes to the table while it builds. CREATE INDEX CONCURRENTLY builds it while inserts and updates carry on; it takes longer, and can't run inside a transaction. And set a lock_timeout before any ALTER, so if the lock isn't free quickly, the change gives up instead of making everyone queue behind it.",
      query: "CREATE INDEX CONCURRENTLY order_log_dish_idx\n  ON order_log (dish_id);",
      wire: "to-db",
      table: rated,
      total: LOG_ROWS,
      pick: [2],
      app: admin("Index built while orders kept arriving"),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Rename a column instantly, add a column with a default, and give up on a lock with lock_timeout.",
    queries: [
      "ALTER TABLE riders RENAME COLUMN name TO full_name;\nSELECT * FROM riders;",
      "SET lock_timeout = '2s';\nALTER TABLE dishes ADD COLUMN spicy boolean NOT NULL DEFAULT false;\nSELECT * FROM dishes;",
      { sql: "BEGIN;\nCREATE INDEX CONCURRENTLY dishes_kitchen_idx ON dishes (kitchen);", fails: true, because: "cannot run inside a transaction block" },
    ],
  },
  quiz: [
    {
      q: "While a slow ALTER TABLE runs, what happens to a SELECT on that table?",
      options: ["It waits until the ALTER finishes", "It runs normally", "It fails"],
      answer: 0,
      why: "Most ALTER TABLE forms take a lock that blocks every other query on the table, reads included.",
    },
    {
      q: "Why rename a column in steps (add, copy, switch, drop) instead of RENAME?",
      options: ["Running app code still uses the old name, and would break the moment it changed", "RENAME rewrites the table", "RENAME isn't allowed on big tables"],
      answer: 0,
      why: "RENAME itself is instant; the danger is the app. The steps keep both names working until the app has moved over.",
    },
    {
      q: "What does CREATE INDEX CONCURRENTLY avoid?",
      options: ["Blocking inserts and updates while the index builds", "Using disk space", "Taking any time"],
      answer: 0,
      why: "It builds the index while normal writes carry on, at the cost of taking longer.",
    },
  ],
};
