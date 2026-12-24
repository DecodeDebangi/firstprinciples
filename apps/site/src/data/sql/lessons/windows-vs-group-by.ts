/** Lesson 28: a window function works over many rows like an aggregate, but keeps every row. */
import type { Cell, SqlLessonData } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees, scan } from "./build";

const MENU = "Today's menu";
const all = every(dishes.rows.length);
const total = dishes.rows.reduce((a, r) => a + (r[3] as number), 0);
const query = "SELECT name, price,\n       SUM(price) OVER () AS menu_total\nFROM dishes;";

const scanned = scan({
  table: dishes, query, pick: [1, 3], test: [3], cols: ["name", "price", "menu_total"],
  decide: (r) => ({ pass: true, text: `SUM(price) over all ${dishes.rows.length} rows = ${total}`, verdict: `menu_total ${total}`, out: [r[1], r[3], total], lit: all }),
  title: (r) => `${r[1]}`,
  say: (r, i) => i === 0
    ? `For ${r[1]}, the window is OVER (): empty brackets, meaning every row of the result. SUM over that window is ${total}, and it's written next to ${r[1]}'s own name and price. The row stays a row.`
    : i === dishes.rows.length - 1
      ? `${r[1]} sees the same window and gets ${total} too. ${dishes.rows.length} rows in, ${dishes.rows.length} rows out: nothing was folded away.`
      : `${r[1]}: same window, all ${dishes.rows.length} rows, so menu_total is ${total} again.`,
  app: { title: MENU, state: "waiting" },
});

const shares: Cell[][] = dishes.rows.map((r) => [r[1], r[3], ((100 * (r[3] as number)) / total).toFixed(1)]);

export const lesson: SqlLessonData = {
  slug: "windows-vs-group-by",
  title: "Windows vs GROUP BY",
  brief: "GROUP BY folds rows into one per bucket. A window function works out the same kind of total, but writes it next to every row, so you keep the detail and the total together.",
  steps: [
    {
      title: "GROUP BY folds rows away",
      say: `The menu wants each dish with its share of the whole menu's price. SUM(price) gives the total, ${rupees(total)}, but as one row: the dishes themselves are gone, so there's nothing to put the share next to.`,
      query: "SELECT SUM(price) AS menu_total\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [3],
      done: all,
      result: { cols: ["menu_total"], rows: [[total]] },
      app: { title: MENU, state: "table", table: { cols: ["menu_total"], rows: [[total]] } },
    },
    {
      title: "OVER keeps the rows",
      say: "Add OVER after the aggregate and it becomes a window function: worked out over a set of rows (the window), but the answer is attached to each row instead of replacing them. OVER () with nothing inside means the window is every row.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [1, 3],
      test: [3],
      app: { title: MENU, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: "Share of the menu",
      say: `Now the share is a calculation on each row: 100 × price ÷ the window's total, rounded to one place. ${shares[0][0]} is ${shares[0][2]}% of the menu.`,
      query: "SELECT name, price,\n  ROUND(100.0 * price / SUM(price) OVER (), 1)\n    AS share\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [1, 3],
      test: [3],
      lit: all,
      done: all,
      result: { cols: ["name", "price", "share"], rows: shares },
      app: list(MENU, { cols: [], rows: shares }, (r) => String(r[0]), (r) => `${r[2]}%`),
      ask: { q: `The menu totals ${rupees(total)}. What share is a ${rupees(dishes.rows[1][3])} dish?`, ...choose(["18.0%", `${((100 * (dishes.rows[1][3] as number)) / total).toFixed(1)}%`, "50.0%"], `${((100 * (dishes.rows[1][3] as number)) / total).toFixed(1)}%`) },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Put COUNT, AVG or MAX in front of OVER (), and compare with the same aggregate and GROUP BY.",
    queries: [
      "SELECT name, price,\n       MAX(price) OVER () AS dearest,\n       COUNT(*) OVER () AS dishes\nFROM dishes;",
      "SELECT name, price,\n       price - AVG(price) OVER () AS vs_average\nFROM dishes;",
      { sql: "SELECT name, SUM(price)\nFROM dishes;", fails: true, because: "must appear in the GROUP BY clause" },
    ],
  },
  quiz: [
    {
      q: "dishes has 5 rows. How many rows does SELECT name, SUM(price) OVER () FROM dishes return?",
      options: ["1", "5"],
      answer: 1,
      why: "A window function keeps every row; it only adds a value to each.",
    },
    {
      q: "What does OVER () with nothing inside mean?",
      options: ["The window is every row of the result", "The window is empty", "Only the current row"],
      answer: 0,
      why: "Empty brackets put no limits on the window, so it covers all the rows.",
    },
    {
      q: "Why does SELECT name, SUM(price) FROM dishes fail, but SELECT name, SUM(price) OVER () work?",
      options: ["Without OVER, SUM folds the rows into one, leaving no single name to show", "OVER makes SUM faster", "name is only allowed with OVER"],
      answer: 0,
      why: "A plain aggregate collapses the rows; a window function leaves them all in place.",
    },
  ],
};
