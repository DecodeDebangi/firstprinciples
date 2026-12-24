/** Lesson 35: rules the table keeps on every change: PRIMARY KEY, NOT NULL, CHECK and UNIQUE. */
import type { SqlLessonData, SqlTable } from "../types";
import { dishes, riders } from "../world";
import { choose } from "./build";

const ADMIN = "Menu admin";
const P = 3;
const taken = 2; // dish 3's row
const dear = dishes.rows.findIndex((r) => (r[P] as number) >= 150);
const RIDER = riders.rows[1][1] as string;
const joined: SqlTable = { ...riders, rows: [...riders.rows, [4, "Asif"]] };
const refused = (note: string) => ({ title: ADMIN, state: "error" as const, note });

export const lesson: SqlLessonData = {
  slug: "constraints",
  title: "Constraints",
  brief: "A constraint is a rule the table enforces on every INSERT and UPDATE. A change that breaks one is refused with an error, so bad data never gets in, whichever app sends it.",
  steps: [
    {
      title: "Rules live in the table",
      say: "The app could check its own input, but every app, script and person with access would have to remember to. A constraint is written once, on the table, and Postgres checks it on every change. dishes already has one: id is its PRIMARY KEY.",
      table: dishes,
      pick: [0],
      app: { title: ADMIN, state: "empty" },
    },
    {
      title: "PRIMARY KEY: a taken id",
      say: `A PRIMARY KEY can't repeat and can't be NULL. Dish 3 exists, so this INSERT is refused and nothing is added. The error names the rule it broke: dishes_pkey.`,
      query: "INSERT INTO dishes\nVALUES (3, 'Veg pulao', 'Green Bowl', 130, true);",
      wire: "to-app",
      table: dishes,
      lit: [taken],
      error: 'duplicate key value violates unique constraint "dishes_pkey"',
      app: refused("A dish with id 3 already exists."),
      ask: { q: "Dish 3 already exists. What happens to an INSERT of another dish 3?", ...choose(["It replaces dish 3", "It is refused with an error", "A second dish 3 is added"], "It is refused with an error") },
    },
    {
      title: "NOT NULL",
      say: "ALTER TABLE adds a rule to a table that already exists. SET NOT NULL says every dish must have a name. Postgres first checks the rows already there: all have names, so the rule is added.",
      query: "ALTER TABLE dishes\nALTER COLUMN name SET NOT NULL;",
      wire: "to-db",
      table: dishes,
      pick: [1],
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: "A dish with no name",
      say: "This INSERT leaves name out, so it would be NULL. The rule refuses it.",
      query: "INSERT INTO dishes (id, kitchen, price, veg)\nVALUES (6, 'Green Bowl', 130, true);",
      wire: "to-app",
      table: dishes,
      pick: [1],
      error: 'null value in column "name" of relation "dishes" violates not-null constraint',
      app: refused("Every dish needs a name."),
    },
    {
      title: "CHECK: a rule you write",
      say: "CHECK takes any true-or-false test on the row. Here, a price must be above 0. Every row passes now, so it is added, and Postgres names it dishes_price_check.",
      query: "ALTER TABLE dishes\nADD CHECK (price > 0);",
      wire: "to-db",
      table: dishes,
      test: [P],
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: "A negative price",
      say: "A typo of -130 for 130: price > 0 is false for the new row, so it's refused.",
      query: "INSERT INTO dishes\nVALUES (6, 'Veg pulao', 'Green Bowl', -130, true);",
      wire: "to-app",
      table: dishes,
      test: [P],
      error: 'new row for relation "dishes" violates check constraint "dishes_price_check"',
      app: refused("Price must be more than ₹0."),
    },
    {
      title: "Old rows are checked too",
      say: `A rule must hold for the rows already there. ${dishes.rows[dear][1]} costs ₹${dishes.rows[dear][P]}, so a rule of price < 150 can't be added until that row changes.`,
      query: "ALTER TABLE dishes\nADD CHECK (price < 150);",
      wire: "to-app",
      table: dishes,
      test: [P],
      lit: [dear],
      error: 'check constraint "dishes_price_check1" of relation "dishes" is violated by some row',
      app: refused("Some dishes already break this rule."),
      ask: { q: `${dishes.rows[dear][1]} costs ₹${dishes.rows[dear][P]}. Can you add CHECK (price < 150)?`, ...choose(["Yes, it only applies to new rows", "No, an existing row breaks it"], "No, an existing row breaks it") },
    },
    {
      title: "UNIQUE",
      say: `UNIQUE is a PRIMARY KEY's no-repeats rule on any column, and NULLs are allowed. Now no two riders can share a name, so a second ${RIDER} is refused.`,
      query: `ALTER TABLE riders ADD UNIQUE (name);\nINSERT INTO riders VALUES (4, '${RIDER}');`,
      wire: "to-app",
      table: riders,
      pick: [1],
      lit: [1],
      error: 'duplicate key value violates unique constraint "riders_name_key"',
      app: { title: "Riders", state: "error", note: `A rider called ${RIDER} already exists.` },
    },
    {
      title: "All in one statement",
      say: "That failed as a whole. One string with two statements runs them together, so when the INSERT failed, the ALTER was undone too: the UNIQUE rule isn't there. Send them one at a time.",
      query: "ALTER TABLE riders ADD UNIQUE (name);",
      wire: "to-db",
      table: riders,
      pick: [1],
      app: { title: "Riders", state: "waiting" },
    },
    {
      title: "Within the rules",
      say: "A new name and a new id break nothing, so the row goes in.",
      query: "INSERT INTO riders\nVALUES (4, 'Asif')\nRETURNING *;",
      wire: "to-app",
      table: joined,
      lit: [3],
      result: { cols: ["id", "name"], rows: [[4, "Asif"]] },
      app: { title: "Riders", state: "list", items: joined.rows.map((r) => ({ name: String(r[1]), sub: `Rider ${r[0]}` })) },
    },
  ],
  tryIt: {
    table: "riders",
    say: "Real Postgres. Break a rule on purpose and read the error: it names the constraint.",
    queries: [
      "CREATE TABLE ratings (\n  id integer PRIMARY KEY,\n  order_id integer NOT NULL,\n  stars integer CHECK (stars BETWEEN 1 AND 5)\n);\nINSERT INTO ratings VALUES (1, 1, 5);\nSELECT * FROM ratings;",
      { sql: "INSERT INTO riders\nVALUES (NULL, 'Asif');", fails: true, because: "violates not-null constraint" },
      { sql: "UPDATE riders\nSET id = 2\nWHERE id = 3;", fails: true, because: "duplicate key value" },
    ],
  },
  quiz: [
    {
      q: "Why put a rule in the table rather than only in the app?",
      options: ["Postgres checks it on every change, whoever makes it", "It makes queries faster", "Apps can't check input"],
      answer: 0,
      why: "Every app, script and person goes through the same table, so a rule there can't be forgotten.",
    },
    {
      q: "A column has UNIQUE. Can two rows both have NULL in it?",
      options: ["Yes", "No"],
      answer: 0,
      why: "NULL means unknown, so two NULLs aren't counted as equal; UNIQUE allows them. Add NOT NULL to stop that.",
    },
    {
      q: "What happens when you add a CHECK that a row already breaks?",
      options: ["ALTER TABLE fails, and the rule isn't added", "The row is deleted", "The rule is added for new rows only"],
      answer: 0,
      why: "A constraint must hold for every row, so Postgres checks the existing rows first.",
    },
  ],
};
