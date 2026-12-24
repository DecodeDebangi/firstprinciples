/** Lesson 37: INSERT ... ON CONFLICT: add a row, or do something else when its key is taken. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { dishes } from "../world";
import { choose, rupees } from "./build";

const ADMIN = "Menu sync";
const P = 3;
/** Today's menu from Maa's Kitchen and Green Bowl: one dish with a new price, one new dish. */
const OLD = 3;
const NEW_PRICE = 95;
const FRESH: Cell[] = [6, "Veg pulao", "Green Bowl", 130, true];
const old = dishes.rows.find((r) => r[0] === OLD)!;
const sent: Cell[][] = [[old[0], old[1], old[2], NEW_PRICE, old[4]], FRESH];
const sqlValue = (v: Cell) => (typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v));
const values = sent.map((r) => `  (${r.map(sqlValue).join(", ")})`).join(",\n");
const base = `INSERT INTO dishes\nVALUES\n${values}`;
const oldAt = dishes.rows.indexOf(old);

const plus: SqlTable = { ...dishes, rows: [...dishes.rows, FRESH] };
const repriced: SqlTable = { ...plus, rows: plus.rows.map((r) => (r[0] === OLD ? [r[0], r[1], r[2], NEW_PRICE, r[4]] : r)) };
const menu = (t: SqlTable) => ({ title: ADMIN, state: "list" as const, items: t.rows.map((r) => ({ name: String(r[1]), sub: `${r[2]} · ${rupees(r[P])}` })) });

const doNothing = `${base}\nON CONFLICT (id) DO NOTHING\nRETURNING id, name;`;
const doUpdate = `${base}\nON CONFLICT (id)\n  DO UPDATE SET price = EXCLUDED.price\nRETURNING id, name, price;`;

export const lesson: SqlLessonData = {
  slug: "upsert",
  title: "Upsert",
  brief: "An upsert inserts a row, or updates the one already there if the key is taken: INSERT ... ON CONFLICT. One statement, no \"does it exist yet?\" query first.",
  steps: [
    {
      title: "Today's menu arrives",
      say: `Each morning the kitchens send their menu. Today: ${old[1]} (dish ${OLD}) now costs ₹${NEW_PRICE}, and dish ${FRESH[0]}, ${FRESH[1]}, is new. One row exists, one doesn't.`,
      table: dishes,
      lit: [oldAt],
      app: { title: ADMIN, state: "empty", note: `2 dishes received` },
    },
    {
      title: "A plain INSERT fails",
      say: `Dish ${OLD} is taken, so the primary key refuses the INSERT. And it refuses the whole statement: ${FRESH[1]} isn't added either.`,
      query: `${base};`,
      wire: "to-app",
      table: dishes,
      lit: [oldAt],
      error: 'duplicate key value violates unique constraint "dishes_pkey"',
      app: { title: ADMIN, state: "error", note: `Dish ${OLD} already exists.` },
      ask: { q: `Dish ${OLD} exists; dish ${FRESH[0]} doesn't. How many rows does a plain INSERT of both add?`, ...choose(["0", "1", "2"], "0") },
    },
    {
      title: "ON CONFLICT DO NOTHING",
      say: `ON CONFLICT (id) says what to do when a row's id is taken. DO NOTHING skips that row and adds the rest: ${FRESH[1]} goes in, dish ${OLD} keeps its old ₹${old[P]}. RETURNING lists only the rows actually inserted.`,
      query: doNothing,
      wire: "to-app",
      table: plus,
      lit: [plus.rows.length - 1],
      result: { cols: ["id", "name"], rows: [[FRESH[0], FRESH[1]]] },
      app: menu(plus),
    },
    {
      title: "DO UPDATE",
      say: `To take the new price, DO UPDATE instead. EXCLUDED is the row that was turned away, so EXCLUDED.price is the ₹${NEW_PRICE} the kitchen sent. Run the same menu again: both ids are taken now.`,
      query: doUpdate,
      wire: "to-db",
      table: plus,
      before: true,
      lit: [oldAt, plus.rows.length - 1],
      changed: [[oldAt, P]],
      lines: [4, 5],
      app: { title: ADMIN, state: "waiting" },
      ask: { q: `In DO UPDATE SET price = EXCLUDED.price, what is EXCLUDED.price for dish ${OLD}?`, ...choose([`₹${old[P]}, the price in the table`, `₹${NEW_PRICE}, the price just sent`], `₹${NEW_PRICE}, the price just sent`) },
    },
    {
      title: "Both rows, one statement",
      say: `Both conflicted, so both were updated: dish ${OLD} goes from ₹${old[P]} to ₹${NEW_PRICE}, and ${FRESH[1]} gets the same ₹${FRESH[P]} it had. Run the same menu ten times and the table ends up the same: that's why sync jobs use upserts.`,
      query: doUpdate,
      wire: "to-app",
      table: repriced,
      changed: [[oldAt, P]],
      result: { cols: ["id", "name", "price"], rows: sent.map((r) => [r[0], r[1], r[P]]) },
      app: menu(repriced),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Upsert into a table of your own, or only update when the price really changed.",
    queries: [
      "INSERT INTO riders VALUES (2, 'Sunita K')\nON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name\nRETURNING *;",
      "INSERT INTO dishes VALUES (1, 'Rajma chawal', 'Maa''s Kitchen', 120, true)\nON CONFLICT (id) DO UPDATE SET price = EXCLUDED.price\n  WHERE dishes.price <> EXCLUDED.price\nRETURNING *;",
      "CREATE TABLE plate_counts (dish_id integer PRIMARY KEY, plates integer);\nINSERT INTO plate_counts VALUES (1, 2)\nON CONFLICT (dish_id)\n  DO UPDATE SET plates = plate_counts.plates + EXCLUDED.plates;\nSELECT * FROM plate_counts;",
      { sql: "INSERT INTO riders VALUES (1, 'Imran')\nON CONFLICT (name) DO NOTHING;", fails: true, because: "no unique or exclusion constraint" },
    ],
  },
  quiz: [
    {
      q: "In ON CONFLICT (id) DO UPDATE SET price = EXCLUDED.price, what is EXCLUDED?",
      options: ["The row the INSERT tried to add", "The row already in the table", "Rows left out by WHERE"],
      answer: 0,
      why: "EXCLUDED holds the values that were turned away by the conflict; the existing row is the table's name (dishes.price).",
    },
    {
      q: "What does ON CONFLICT DO NOTHING do with a row whose key is taken?",
      options: ["Skips it and adds the others", "Fails the whole statement", "Overwrites the old row"],
      answer: 0,
      why: "Only the conflicting rows are skipped; the rest are inserted.",
    },
    {
      q: "ON CONFLICT (name) needs what on the name column?",
      options: ["A UNIQUE constraint (or primary key)", "NOT NULL", "A CHECK constraint"],
      answer: 0,
      why: "A conflict means a repeat the table forbids, so the column needs a no-repeats rule.",
    },
  ],
};
