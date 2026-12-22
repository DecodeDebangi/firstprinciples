/** Lesson 7: CASE makes a new column by trying conditions in order. */
import type { Cell, SqlLessonData } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees, scan } from "./build";

const MENU = "Today's menu";
const all = every(dishes.rows.length);
const query = "SELECT name, price,\n  CASE\n    WHEN price < 100 THEN 'Budget'\n    WHEN price < 150 THEN 'Regular'\n    ELSE 'Treat'\n  END AS label\nFROM dishes;";
const cols = ["name", "price", "label"];

/** The label CASE gives a price, with each test it tried on the way. */
function label(p: number): { value: string; tried: string[] } {
  if (p < 100) return { value: "Budget", tried: [`${p} < 100 is true`] };
  if (p < 150) return { value: "Regular", tried: [`${p} < 100 is false`, `${p} < 150 is true`] };
  return { value: "Treat", tried: [`${p} < 100 is false`, `${p} < 150 is false`, "ELSE"] };
}

const scanned = scan({
  table: dishes, query, pick: [1, 3], test: [3], cols,
  decide: (r) => {
    const l = label(r[3] as number);
    return { pass: true, text: l.tried.join(" · "), verdict: `'${l.value}'`, out: [r[1], r[3], l.value] };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.out![2]}`,
  say: (r, i, c) => {
    const p = r[3] as number;
    const v = c.out![2];
    let s = v === "Budget"
      ? `${r[1]} costs ${rupees(p)}, under 100, so the first WHEN matches: Budget. CASE stops at the first match, even though ${p} < 150 is true too.`
      : v === "Regular"
        ? `${r[1]} costs ${rupees(p)}: not under 100, so CASE tries the next WHEN. ${p} < 150 is true: Regular.`
        : `${r[1]} costs ${rupees(p)} and fails both WHENs, so ELSE gives Treat.`;
    if (i === dishes.rows.length - 1) s += " Every row was kept: CASE adds a value to each row, it doesn't filter rows.";
    return s;
  },
  app: { title: MENU, state: "waiting" },
});

const labelled = scanned.result;
const budgetRow = scanned.steps.findIndex((s) => s.check?.verdict === "'Budget'");
const tagged: Cell[][] = dishes.rows.map((r) => [r[1], r[4] === true ? "Veg" : null]);
const untagged = tagged.filter((r) => r[1] === null).map((r) => r[0]);

export const lesson: SqlLessonData = {
  slug: "case",
  title: "CASE",
  brief: "The table has prices, but the menu wants labels. CASE builds a new column row by row, trying each condition in order until one matches.",
  steps: [
    {
      title: "A label for every dish",
      say: "The menu wants a tag on each dish: Budget under ₹100, Regular under ₹150, Treat above that. The table has no such column, so the query makes one. CASE tries each WHEN in order and uses the first one that's true; AS label names the new column.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [1, 3],
      test: [3],
      app: { title: MENU, state: "waiting" },
    },
    ...scanned.steps.map((s, i) => (i === budgetRow ? {
      ...s,
      ask: { q: `${dishes.rows[i][1]} costs ${rupees(dishes.rows[i][3])}: under 100 and under 150. Which label does it get?`, ...choose(["Budget", "Regular", "Both"], "Budget") },
    } : s)),
    {
      title: "Tags on the menu",
      say: `The result has ${labelled.rows.length} rows and a third column, label, that exists only in the result: the dishes table didn't change. The app shows each label next to the price.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [1, 3],
      test: [3],
      done: all,
      result: labelled,
      app: list(MENU, labelled, (r) => String(r[0]), (r) => `${rupees(r[1])} · ${r[2]}`),
    },
    {
      title: "No ELSE gives NULL",
      say: `Leave out ELSE, and a row that matches no WHEN gets NULL. Here only veg dishes match, so ${untagged.join(" and ")} get NULL.`,
      query: "SELECT name,\n  CASE WHEN veg = true THEN 'Veg' END AS tag\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [1, 4],
      test: [4],
      done: all,
      result: { cols: ["name", "tag"], rows: tagged },
      app: { title: MENU, state: "table", table: { cols: ["name", "tag"], rows: tagged } },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the dishes table. Change the price bands, swap the order of the WHENs, or make a label from another column.",
    queries: [
      "SELECT name, price,\n  CASE\n    WHEN price < 150 THEN 'Regular'\n    WHEN price < 100 THEN 'Budget'\n    ELSE 'Treat'\n  END AS label\nFROM dishes;",
      "SELECT name,\n  CASE WHEN kitchen = 'Spice Box' THEN 'Spicy'\n       ELSE 'Mild' END AS heat\nFROM dishes;",
      "SELECT name,\n  CASE WHEN veg = true THEN 'Veg'\n       ELSE 'Non-veg' END AS type\nFROM dishes;",
    ],
  },
  quiz: [
    {
      q: "CASE WHEN price < 100 THEN 'A' WHEN price < 150 THEN 'B' END. What does a price of 90 give?",
      options: ["'A'", "'B'", "Both"],
      answer: 0,
      why: "CASE uses the first WHEN that's true. 90 < 100 is true, so it stops there with 'A'.",
    },
    {
      q: "The same CASE, with a price of 200. What does it give?",
      options: ["'B'", "NULL", "An error"],
      answer: 1,
      why: "Neither WHEN is true and there's no ELSE, so the value is NULL.",
    },
    {
      q: "Can a CASE in SELECT remove rows from the result?",
      options: ["No, it only adds a value to each row", "Yes, rows that match no WHEN are removed"],
      answer: 0,
      why: "CASE makes a value for every row. Removing rows is WHERE's job.",
    },
  ],
};
