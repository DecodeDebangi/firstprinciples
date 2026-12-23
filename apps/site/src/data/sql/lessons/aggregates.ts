/** Lesson 15: aggregate functions fold many rows into one value. */
import type { Cell, SqlLessonData, SqlStep } from "../types";
import { dishes } from "../world";
import { choose, every, rupees, where } from "./build";

const SCREEN = "Menu stats";
const query = "SELECT COUNT(*) AS dishes,\n       SUM(price) AS total,\n       MIN(price) AS cheapest,\n       MAX(price) AS dearest\nFROM dishes;";
const cols = ["dishes", "total", "cheapest", "dearest"];
const prices = dishes.rows.map((r) => r[3] as number);
const stats = (ps: number[]): Cell[] => [ps.length, ps.reduce((a, b) => a + b, 0), Math.min(...ps), Math.max(...ps)];
const final = stats(prices);
const app = (row: Cell[]) => ({ title: SCREEN, state: "table" as const, table: { cols, rows: [row] } });

// One step per row: the four running values change as each price is read.
const reads: SqlStep[] = dishes.rows.map((r, i) => {
  const before = i ? stats(prices.slice(0, i)) : null;
  const now = stats(prices.slice(0, i + 1));
  const p = prices[i];
  const changed = [
    before && p < (before[2] as number) ? `${rupees(p)} is the new cheapest` : "",
    before && p > (before[3] as number) ? `${rupees(p)} is the new dearest` : "",
  ].filter(Boolean).join(" and ");
  return {
    title: `Row ${i + 1}: ${rupees(p)}`,
    say: i === 0
      ? `The database reads ${r[1]}, ${rupees(p)}. It keeps four running values instead of a list of rows: count 1, total ${p}, and ${p} as both cheapest and dearest so far.`
      : `${r[1]}, ${rupees(p)}: count ${now[0]}, total ${before![1]} + ${p} = ${now[1]}.${changed ? ` ${changed[0].toUpperCase()}${changed.slice(1)}.` : " Cheapest and dearest don't change."}`,
    query,
    table: dishes,
    pick: [3],
    read: i,
    done: every(i),
    check: { text: `count ${now[0]} · total ${now[1]} · min ${now[2]} · max ${now[3]}`, pass: true, verdict: "folded in" },
    draft: true,
    result: { cols, rows: [now] },
    app: { title: SCREEN, state: "waiting" },
  };
});

const veg = where(dishes, [3], (r) => r[4] === true);
const vegPrices = veg.result.rows.map((r) => r[0] as number);
const avg = prices.reduce((a, b) => a + b, 0) / prices.length;

export const lesson: SqlLessonData = {
  slug: "aggregates",
  title: "COUNT, SUM, AVG, MIN, MAX",
  brief: "Some screens want one number, not a list: how many dishes, the cheapest price. Aggregate functions fold every row into a single value.",
  steps: [
    {
      title: "One row from many",
      say: "The kitchen's stats screen wants four numbers about the menu. COUNT(*) counts rows, SUM adds a column up, MIN and MAX find the smallest and largest. Each one turns all the rows into one value, so the result is a single row.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [3],
      app: { title: SCREEN, state: "waiting" },
    },
    ...reads,
    {
      title: "Four numbers go back",
      say: `One row of four values: ${final[0]} dishes, ${rupees(final[1])} in total, cheapest ${rupees(final[2])}, dearest ${rupees(final[3])}. The individual dishes never leave the database.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [3],
      done: every(dishes.rows.length),
      result: { cols, rows: [final] },
      app: app(final),
      ask: { q: `The table has ${dishes.rows.length} rows. How many rows does this query return?`, ...choose(["1", "4", String(dishes.rows.length)], "1") },
    },
    {
      title: "AVG, rounded",
      say: `AVG is SUM divided by COUNT: ${final[1]} / ${final[0]} = ${avg}. Postgres returns it as a decimal with many places (120.0000000000000000), so ROUND(…, 2) keeps two.`,
      query: "SELECT ROUND(AVG(price), 2) AS average\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [3],
      done: every(dishes.rows.length),
      result: { cols: ["average"], rows: [[avg.toFixed(2)]] },
      app: { title: SCREEN, state: "table", table: { cols: ["average"], rows: [[avg.toFixed(2)]] } },
    },
    {
      title: "WHERE comes first",
      say: `Add WHERE and the rows are filtered before anything is counted: only the ${vegPrices.length} veg dishes reach COUNT and MIN, so the cheapest veg dish is ${rupees(Math.min(...vegPrices))}.`,
      query: "SELECT COUNT(*) AS veg_dishes,\n       MIN(price) AS cheapest\nFROM dishes\nWHERE veg = true;",
      wire: "to-app",
      table: dishes,
      pick: [3],
      test: [4],
      done: every(dishes.rows.length),
      skip: veg.skip,
      result: { cols: ["veg_dishes", "cheapest"], rows: [[vegPrices.length, Math.min(...vegPrices)]] },
      app: { title: SCREEN, state: "table", table: { cols: ["veg_dishes", "cheapest"], rows: [[vegPrices.length, Math.min(...vegPrices)]] } },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Try other aggregates and filters. Asking for name next to MAX(price) fails: one row of totals has no single name to show. The next lesson, GROUP BY, is the way round it.",
    queries: [
      "SELECT COUNT(*), AVG(price)\nFROM dishes\nWHERE kitchen = 'Spice Box';",
      "SELECT MAX(price) - MIN(price) AS spread\nFROM dishes;",
      "SELECT SUM(qty) AS plates\nFROM orders;",
      { sql: "SELECT name, MAX(price)\nFROM dishes;", fails: true, because: "must appear in the GROUP BY clause" },
    ],
  },
  quiz: [
    {
      q: "SELECT COUNT(*) FROM dishes WHERE price > 1000; matches no dishes. What comes back?",
      options: ["No rows", "One row: 0", "One row: NULL"],
      answer: 1,
      why: "An aggregate with no GROUP BY always returns one row, and counting no rows gives 0. (SUM, MIN and MAX of no rows give NULL.)",
    },
    {
      q: "Prices are 100, 200 and 300. What is AVG(price)?",
      options: ["200", "600", "3"],
      answer: 0,
      why: "AVG is SUM / COUNT: 600 / 3 = 200.",
    },
    {
      q: "In SELECT COUNT(*) … WHERE veg = true, which happens first?",
      options: ["WHERE removes rows, then COUNT counts what's left", "COUNT counts every row, then WHERE filters"],
      answer: 0,
      why: "WHERE decides which rows exist for the aggregate, so only veg dishes are counted.",
    },
  ],
};
