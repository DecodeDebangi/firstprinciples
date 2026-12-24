/** Lesson 57: NTILE, FIRST_VALUE, the LAST_VALUE frame trap, moving sums, and the median. */
import type { Cell, SqlLessonData } from "../types";
import { dishes, orders } from "../world";
import { choose } from "./build";

const PRICE = 3;
const byPrice = [...dishes.rows].sort((a, b) => (a[PRICE] as number) - (b[PRICE] as number));
// NTILE(3) over 5 rows: groups of 2, 2 and 1, the bigger groups first.
const BANDS = [1, 1, 2, 2, 3];
const banded: Cell[][] = byPrice.map((d, i) => [d[1], d[PRICE], BANDS[i]]);
const C = 1;
const mine = (o: Cell[]) => orders.rows.filter((x) => x[C] === o[C]); // already in time order
const firsts: Cell[][] = orders.rows.map((o) => [o[0], o[C], mine(o)[0][0]]);
const sofar: Cell[][] = orders.rows.map((o) => [o[0], o[C], o[0]]);
const lasts: Cell[][] = orders.rows.map((o) => [o[0], o[C], mine(o)[mine(o).length - 1][0]]);
const asha = orders.rows.flatMap((o, i) => (o[C] === 1 ? [i] : []));
const qty = orders.rows.map((o) => o[4] as number);
const moving: Cell[][] = orders.rows.map((o, i) => [o[0], qty[i], qty.slice(Math.max(0, i - 2), i + 1).reduce((s, q) => s + q, 0)]);
const prices = byPrice.map((d) => d[PRICE] as number);
const median = prices[Math.floor(prices.length / 2)];
const mean = (prices.reduce((s, p) => s + p, 0) / prices.length).toFixed(2);
const win = (fn: string, frame = "") => `SELECT id, customer_id,\n  ${fn}(id) OVER (\n    PARTITION BY customer_id\n    ORDER BY placed_at${frame}\n  ) AS ${fn === "FIRST_VALUE" ? "first_order" : "last_order"}\nFROM orders\nORDER BY id;`;
const FRAME = "\n    ROWS BETWEEN UNBOUNDED PRECEDING\n     AND UNBOUNDED FOLLOWING";
const table = (title: string, cols: string[], rows: Cell[][], note?: string) => ({ title, state: "table" as const, table: { cols, rows }, note });

export const lesson: SqlLessonData = {
  slug: "more-window-functions",
  title: "More window functions",
  brief: "Beyond ranks and running totals: NTILE splits rows into equal groups, FIRST_VALUE and LAST_VALUE fetch a value from the edge of the window, a frame decides which rows the window covers, and percentile_cont finds the median. LAST_VALUE comes with a trap that the frame explains.",
  steps: [
    {
      title: "Equal groups with NTILE",
      say: "NTILE(3) deals the rows, in price order, into 3 groups as equal as possible: 5 dishes make groups of 2, 2 and 1. Band 1 is the cheapest third of the menu: an easy way to label budget, regular and premium.",
      query: "SELECT name, price,\n  NTILE(3) OVER (ORDER BY price) AS band\nFROM dishes\nORDER BY price;",
      wire: "to-app",
      table: dishes,
      test: [PRICE],
      result: { cols: ["name", "price", "band"], rows: banded },
      app: { title: "Menu bands", state: "list", items: banded.map((r) => ({ name: String(r[0]), sub: ["", "Budget", "Regular", "Premium"][r[2] as number] })) },
    },
    {
      title: "Each customer's first order",
      say: "FIRST_VALUE(id) gives the id from the first row of the window: here, each customer's orders in time order. Every one of Asha's orders (1 and 3) is labelled with the first, order 1.",
      query: win("FIRST_VALUE"),
      wire: "to-app",
      table: orders,
      show: [0, 1, 5],
      lit: asha,
      test: [C],
      result: { cols: ["id", "customer_id", "first_order"], rows: firsts },
      app: table("First orders", ["id", "customer", "first"], firsts),
    },
    {
      title: "The LAST_VALUE trap",
      say: "Swap in LAST_VALUE to get each customer's latest order, and every row just gets its own id back. With ORDER BY in the window, the window only runs from the first row up to the current one, so the last row it can see is always the current row.",
      query: win("LAST_VALUE"),
      wire: "to-app",
      table: orders,
      show: [0, 1, 5],
      lit: asha,
      test: [C],
      result: { cols: ["id", "customer_id", "last_order"], rows: sofar },
      app: table("Latest orders?", ["id", "customer", "latest"], sofar, "Every order points at itself"),
      ask: { q: "What does LAST_VALUE(id) give on Asha's order 1?", ...choose(["1", "3"], "1") },
    },
    {
      title: "Widen the frame",
      say: "The frame says which rows of the partition the window covers. ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING means all of them, so LAST_VALUE really reaches the last order: 3 for both of Asha's rows.",
      query: win("LAST_VALUE", FRAME),
      wire: "to-app",
      table: orders,
      show: [0, 1, 5],
      lit: asha,
      test: [C],
      result: { cols: ["id", "customer_id", "last_order"], rows: lasts },
      app: table("Latest orders", ["id", "customer", "latest"], lasts),
    },
    {
      title: "A moving window",
      say: "A frame can also slide. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW covers this order and the two before it: plates in the last three orders. The first two rows have fewer rows behind them, so they sum what there is.",
      query: "SELECT id, qty,\n  SUM(qty) OVER (\n    ORDER BY placed_at\n    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\n  ) AS last_3\nFROM orders\nORDER BY id;",
      wire: "to-app",
      table: orders,
      show: [0, 4, 5],
      test: [4],
      result: { cols: ["id", "qty", "last_3"], rows: moving },
      app: table("Plates, last 3 orders", ["id", "qty", "last 3"], moving),
    },
    {
      title: "Median, not average",
      say: `Is the menu cheap? The average price is ₹${mean}, pulled up by one ₹180 dish. The median, the middle price once sorted, is ₹${median}: half the dishes cost less, half more. percentile_cont(0.5) WITHIN GROUP (ORDER BY price) computes it; 0.9 would give the price 90% of dishes are under.`,
      query: "SELECT\n  percentile_cont(0.5)\n    WITHIN GROUP (ORDER BY price) AS median,\n  round(avg(price), 2) AS mean\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      test: [PRICE],
      result: { cols: ["median", "mean"], rows: [[median, mean]] },
      app: table("Menu prices", ["median", "mean"], [[median, mean]]),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Split the big order log into quarters, look back with a frame, and find the 90th percentile.",
    queries: [
      "SELECT id, qty,\n  NTILE(4) OVER (ORDER BY id) AS quarter\nFROM orders;",
      "SELECT id, qty,\n  AVG(qty) OVER (ORDER BY id\n    ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) AS smooth\nFROM orders;",
      "SELECT percentile_cont(0.9)\n  WITHIN GROUP (ORDER BY qty) AS p90_plates\nFROM order_log;",
    ],
  },
  quiz: [
    {
      q: "With OVER (PARTITION BY customer_id ORDER BY placed_at), what does LAST_VALUE(id) return?",
      options: ["The current row's own id", "The customer's latest order", "NULL"],
      answer: 0,
      why: "With ORDER BY, the window ends at the current row, so the last row it sees is the current one. Widen the frame to reach the end.",
    },
    {
      q: "What does NTILE(3) do to 5 rows?",
      options: ["Puts them in 3 groups of 2, 2 and 1", "Keeps the top 3", "Gives each row a third of the total"],
      answer: 0,
      why: "NTILE deals the rows, in order, into that many groups as equal as possible, bigger groups first.",
    },
    {
      q: "Prices are 90, 100, 110, 120 and 180. Which is the median?",
      options: ["110", "120", "100"],
      answer: 0,
      why: "The median is the middle value once sorted. The average (120) is pulled up by the one expensive dish.",
    },
  ],
};
