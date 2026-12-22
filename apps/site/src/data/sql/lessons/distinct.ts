/** Lesson 6: DISTINCT drops repeated rows from the result. */
import type { Cell, SqlLessonData } from "../types";
import { dishes } from "../world";
import { choose, every, list, scan } from "./build";

const SCREEN = "Today's menu";
const query = "SELECT DISTINCT kitchen\nFROM dishes;";
const all = every(dishes.rows.length);
const firstSeen = new Map<Cell, number>();

const scanned = scan({
  table: dishes, query, pick: [2], cols: ["kitchen"],
  decide: (r, i) => {
    const k = r[2];
    const seen = firstSeen.has(k);
    if (!seen) firstSeen.set(k, i);
    return seen
      ? { pass: false, text: `'${k}' is already in the result`, verdict: "repeat, dropped" }
      : { pass: true, text: `'${k}' is new`, verdict: "added" };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.pass ? "new" : "repeat"}`,
  say: (r, i, c, kept) => {
    let s = c.pass
      ? `${r[2]} hasn't been seen yet, so it goes into the result.`
      : `${r[2]} is already in the result, from row ${firstSeen.get(r[2])! + 1}. DISTINCT drops the repeat.`;
    if (i === dishes.rows.length - 1) s += ` ${dishes.rows.length} rows read, ${kept} different kitchens.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const kitchens = scanned.result;
const chips = kitchens.rows.map((r) => String(r[0]));
const pairs = new Map(dishes.rows.map((r) => [`${r[2]}|${r[4]}`, [r[2], r[4]] as Cell[]]));

export const lesson: SqlLessonData = {
  slug: "distinct",
  title: "DISTINCT",
  brief: "Ask for one column and you get it once per row, repeats and all. DISTINCT keeps each different value once.",
  steps: [
    {
      title: "A chip per kitchen",
      say: `The menu wants a row of kitchen filters at the top. SELECT kitchen would send ${dishes.rows.length} rows, one per dish, with the same kitchen more than once. SELECT DISTINCT kitchen sends each kitchen once.`,
      query,
      wire: "to-db",
      table: dishes,
      pick: [2],
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: `${kitchens.rows.length} chips`,
      say: `${kitchens.rows.length} rows go back, one per kitchen, and the app draws a chip for each. Without ORDER BY, DISTINCT promises no order: add ORDER BY kitchen to get them A to Z.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [2],
      done: all,
      skip: scanned.skip,
      result: kitchens,
      app: { title: SCREEN, state: "list", chips, items: [], note: "Tap a kitchen to see its dishes." },
      ask: { q: "How many kitchen chips does the app draw?", ...choose(["2", "3", "5"], String(kitchens.rows.length)) },
    },
    {
      title: "Whole rows are compared",
      say: `With two columns, DISTINCT compares whole rows: a row is a repeat only if every column matches an earlier one. Each kitchen here cooks only veg or only non-veg dishes, so there are still ${pairs.size} different pairs.`,
      query: "SELECT DISTINCT kitchen, veg\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [2, 4],
      done: all,
      result: { cols: ["kitchen", "veg"], rows: [...pairs.values()] },
      app: { title: "Kitchens", state: "table", table: { cols: ["kitchen", "veg"], rows: [...pairs.values()] } },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the dishes table. Compare SELECT kitchen with SELECT DISTINCT kitchen, and add ORDER BY to fix the order.",
    queries: [
      "SELECT kitchen\nFROM dishes;",
      "SELECT DISTINCT kitchen\nFROM dishes\nORDER BY kitchen;",
      "SELECT DISTINCT veg\nFROM dishes;",
      "SELECT DISTINCT kitchen, veg\nFROM dishes;",
    ],
  },
  quiz: [
    {
      q: "5 dishes come from 3 kitchens. How many rows does SELECT DISTINCT kitchen return?",
      options: ["5", "3", "1"],
      answer: 1,
      why: "DISTINCT keeps each different kitchen once, so 3 rows.",
    },
    {
      q: "With SELECT DISTINCT kitchen, veg, when is a row a repeat?",
      options: ["When its kitchen matches an earlier row", "When both kitchen and veg match an earlier row", "Never"],
      answer: 1,
      why: "DISTINCT compares whole rows, so every column listed must match.",
    },
    {
      q: "In what order does SELECT DISTINCT return its rows?",
      options: ["A to Z", "The table's order", "No promised order: add ORDER BY"],
      answer: 2,
      why: "Like any query, DISTINCT gives no order unless ORDER BY asks for one.",
    },
  ],
};
