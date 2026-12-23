/** Lesson 2: WHERE tests every row and keeps only the ones that pass. */
import type { SqlLessonData } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees, scan, where } from "./build";

const MENU = "Today's menu";
const LIMIT = 110;
const chips = [`₹${LIMIT} or less`];
const query = `SELECT name, price\nFROM dishes\nWHERE price <= ${LIMIT};`;
const pick = [1, 3];

const scanned = scan({
  table: dishes, query, pick, test: [3], cols: ["name", "price"],
  decide: (r) => {
    const pass = (r[3] as number) <= LIMIT;
    return { pass, text: `${r[3]} <= ${LIMIT} is ${pass}` };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.pass ? "kept" : "left out"}`,
  say: (r, i, c, kept) => {
    const p = r[3] as number;
    let s = c.pass
      ? `${r[1]} costs ${rupees(p)}. ${p} <= ${LIMIT} is true, so the row is kept, and only now are its name and price copied into the result.`
      : `${r[1]} costs ${rupees(p)}. ${p} <= ${LIMIT} is false, so WHERE leaves the row out and nothing is copied.`;
    if (p === LIMIT) s = `${r[1]} costs exactly ${rupees(p)}. <= means "less than or equal to", so ${p} <= ${LIMIT} is true and the row is kept. With < it would have been left out.`;
    if (i === dishes.rows.length - 1) s += ` That was the last row: ${kept} of ${dishes.rows.length} passed.`;
    return s;
  },
  app: { title: MENU, state: "waiting", chips },
});

const kept = scanned.result;
const spice = where(dishes, pick, (r) => r[2] === "Spice Box");
const howMany = String(kept.rows.length);

export const lesson: SqlLessonData = {
  slug: "where-keep-some-rows",
  title: "WHERE: keep some rows",
  brief: "SELECT picks the columns; WHERE picks the rows. Watch the database test each row and keep only the ones that pass.",
  steps: [
    {
      title: "A filter is tapped",
      say: `Someone taps the "${chips[0]}" filter. The app sends the same query as before plus one line: WHERE price <= ${LIMIT}. WHERE is a test, and a row is kept only if the test is true for it.`,
      query,
      wire: "to-db",
      table: dishes,
      pick,
      test: [3],
      app: { title: MENU, state: "waiting", chips },
    },
    ...scanned.steps,
    {
      title: `${kept.rows.length} cards`,
      say: `The result goes back: ${kept.rows.length} rows instead of ${dishes.rows.length}. The rows that failed the test never left the database, so the app draws only what it received.`,
      query,
      wire: "to-app",
      table: dishes,
      pick,
      test: [3],
      done: every(dishes.rows.length),
      skip: scanned.skip,
      result: kept,
      app: list(MENU, kept, (r) => String(r[0]), (r) => rupees(r[1]), { chips }),
      ask: { q: "How many dishes reach the app?", ...choose(["2", "3", "5"], howMany) },
    },
    {
      title: "Testing a hidden column",
      say: `Tapping a kitchen tests the kitchen column, which the screen never shows. WHERE can test any column of the table, even one SELECT doesn't send. Text goes in single quotes: 'Spice Box'. ${spice.result.rows.length} dishes pass.`,
      query: "SELECT name, price\nFROM dishes\nWHERE kitchen = 'Spice Box';",
      wire: "to-app",
      table: dishes,
      pick,
      test: [2],
      done: every(dishes.rows.length),
      skip: spice.skip,
      result: spice.result,
      app: list(MENU, spice.result, (r) => String(r[0]), (r) => rupees(r[1]), { chips: ["Spice Box"] }),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the same dishes table. Try < instead of <=, a true/false column, or a kitchen name. A quote inside text is written twice: 'Maa''s Kitchen'.",
    queries: [
      "SELECT name, price\nFROM dishes\nWHERE price < 110;",
      "SELECT name\nFROM dishes\nWHERE veg = true;",
      "SELECT *\nFROM dishes\nWHERE kitchen = 'Maa''s Kitchen';",
      { sql: "SELECT name\nFROM dishes\nWHERE kitchen = \"Spice Box\";", fails: true, because: "does not exist" },
    ],
  },
  quiz: [
    {
      q: "Prices are 120, 180, 90, 110 and 100. How many rows does WHERE price < 110 keep?",
      options: ["2", "3", "5"],
      answer: 0,
      why: "< means strictly less than, so 110 < 110 is false. Only ₹90 and ₹100 pass.",
    },
    {
      q: "Can WHERE test a column that SELECT doesn't list?",
      options: ["No, only columns that are sent back", "Yes, any column of the table"],
      answer: 1,
      why: "WHERE decides which rows to keep, using any column. SELECT then decides which columns of those rows to send.",
    },
    {
      q: "Which line finds the Spice Box dishes?",
      options: ["WHERE kitchen = Spice Box", "WHERE kitchen = 'Spice Box'", "WHERE kitchen = \"Spice Box\""],
      answer: 1,
      why: "Text goes in single quotes. In Postgres, double quotes mean the name of a column or table, and bare words are read as names too.",
    },
  ],
};
