/** Lesson 55: CROSS JOIN (every pair), RIGHT and FULL joins (keep unmatched rows), and joins on a range instead of equality. */
import type { Cell, SqlLessonData } from "../types";
import { dishes, orders, riders } from "../world";
import { ORDER_KEYS, choose } from "./build";

const R = 3;
const SHIFTS = ["Dinner", "Lunch"]; // sorted, as ORDER BY s.shift returns them
const grid: Cell[][] = riders.rows.flatMap((r) => SHIFTS.map((s) => [r[1], s]));
const DAYS = ["2026-12-21", "2026-12-22"];
const trips: Cell[][] = riders.rows.flatMap((r) => DAYS.map((d) => [r[1], d, orders.rows.filter((o) => o[R] === r[0] && (o[5] as string).startsWith(d)).length]));
const riderName = (id: Cell) => (id === null ? null : (riders.rows.find((r) => r[0] === id)![1] as string));
const used = new Set(orders.rows.map((o) => o[R]));
const idle = riders.rows.filter((r) => !used.has(r[0]));
const right: Cell[][] = [...orders.rows.filter((o) => o[R] !== null).map((o) => [o[0], riderName(o[R])]), ...idle.map((r) => [null, r[1]])];
const full: Cell[][] = [...orders.rows.map((o) => [o[0], riderName(o[R])]), ...idle.map((r) => [null, r[1]])];
const loose = full.filter((r) => r[0] === null || r[1] === null);
const price = (id: Cell) => dishes.rows.find((d) => d[0] === id)![3] as number;
const BANDS: [number, number, number][] = [[0, 149, 30], [150, 249, 20], [250, 99999, 0]];
const fees: Cell[][] = orders.rows.map((o) => { const t = (o[4] as number) * price(o[2]); return [o[0], t, BANDS.find(([lo, hi]) => t >= lo && t <= hi)![2]]; });
const fullSql = "SELECT o.id, r.name\nFROM orders AS o\nFULL JOIN riders AS r ON r.id = o.rider_id\n";
const list = (title: string, rows: Cell[][], name: (r: Cell[]) => string, sub: (r: Cell[]) => string, note?: string) => ({ title, state: "list" as const, items: rows.map((r) => ({ name: name(r), sub: sub(r) })), note });

export const lesson: SqlLessonData = {
  slug: "more-join-types",
  title: "More join types",
  brief: "INNER and LEFT JOIN cover most queries, but not all. CROSS JOIN pairs every row with every row, which is how a report gets its zeros. RIGHT and FULL JOIN keep unmatched rows from the other side, or from both. And a join condition doesn't have to be =: it can match a value to a range.",
  steps: [
    {
      title: "Every rider, every shift",
      say: `CROSS JOIN has no condition: it pairs every row on the left with every row on the right. ${riders.rows.length} riders × ${SHIFTS.length} shifts = ${grid.length} rows, an empty rota ready to be filled in.`,
      query: "SELECT r.name, s.shift\nFROM riders AS r\nCROSS JOIN (VALUES ('Lunch'), ('Dinner'))\n  AS s (shift)\nORDER BY r.id, s.shift;",
      wire: "to-app",
      table: riders,
      pick: [1],
      result: { cols: ["name", "shift"], rows: grid },
      app: list("Rota", grid, (r) => String(r[0]), (r) => String(r[1])),
    },
    {
      title: "A report with its zeros",
      say: "Trips per rider per day. Grouping orders alone would leave out every pair with no trips: Joseph wouldn't appear at all. So make every rider-day pair first with CROSS JOIN, then LEFT JOIN the orders onto it. A pair with no orders stays, with a count of 0.",
      query: "SELECT r.name, d.day, COUNT(o.id) AS trips\nFROM riders AS r\nCROSS JOIN (VALUES (date '2026-12-21'),\n  (date '2026-12-22')) AS d (day)\nLEFT JOIN orders AS o\n  ON o.rider_id = r.id\n AND o.placed_at::date = d.day\nGROUP BY r.id, r.name, d.day\nORDER BY r.id, d.day;",
      wire: "to-app",
      table: riders,
      pick: [1],
      result: { cols: ["name", "day", "trips"], rows: trips },
      app: list("Trips", trips, (r) => `${r[0]}, ${String(r[1]).slice(5)}`, (r) => `${r[2]} trips`),
      ask: { q: "Does Joseph, who has no orders, appear in the result?", ...choose(["Yes, with 0 trips", "No"], "Yes, with 0 trips") },
    },
    {
      title: "RIGHT JOIN: keep the right side",
      say: `RIGHT JOIN keeps every row of the table on the right, matched or not. Every rider appears, and ${idle.map((r) => r[1]).join(", ")}, with no orders, gets NULL for the order. Orders 4 and 6, with no rider, drop out. It's LEFT JOIN with the tables swapped, which is how most people write it.`,
      query: "SELECT o.id, r.name\nFROM orders AS o\nRIGHT JOIN riders AS r ON r.id = o.rider_id\nORDER BY o.id;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      result: { cols: ["id", "name"], rows: right },
      app: list("Riders and orders", right, (r) => r[0] === null ? "No order" : `Order ${r[0]}`, (r) => String(r[1])),
    },
    {
      title: "FULL JOIN: keep both sides",
      say: "FULL JOIN keeps unmatched rows from both tables: orders with no rider (4 and 6) get NULL for the name, and riders with no orders (Joseph) get NULL for the order.",
      query: `${fullSql}ORDER BY o.id;`,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      result: { cols: ["id", "name"], rows: full },
      app: list("Riders and orders", full, (r) => r[0] === null ? "No order" : `Order ${r[0]}`, (r) => r[1] === null ? "No rider" : String(r[1])),
    },
    {
      title: "Everything left unmatched",
      say: "Keep only the rows where one side is missing and you have a to-do list for the dispatcher: orders that need a rider, and a rider who needs an order. Comparing two lists this way, what's only in one, only in the other, is what FULL JOIN is for.",
      query: `${fullSql}WHERE o.id IS NULL OR r.id IS NULL;`,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      result: { cols: ["id", "name"], rows: loose },
      app: list("Needs attention", loose, (r) => r[0] === null ? `${r[1]} is free` : `Order ${r[0]}`, (r) => r[0] === null ? "No order" : "No rider"),
    },
    {
      title: "Joining on a range",
      say: `The delivery fee depends on the order's total: ₹${BANDS[0][2]} under ₹150, ₹${BANDS[1][2]} up to ₹249, free from ₹250. The fee table holds ranges, so the join matches a total to the band it falls in, with BETWEEN instead of =. Order 4, 3 × ₹90 = ₹270, delivers free.`,
      query: "SELECT o.id, o.qty * d.price AS total, f.fee\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\nJOIN (VALUES (0, 149, 30), (150, 249, 20),\n  (250, 99999, 0)) AS f (lo, hi, fee)\n  ON o.qty * d.price BETWEEN f.lo AND f.hi\nORDER BY o.id;",
      wire: "to-app",
      table: orders,
      show: [0, 2, 4],
      pick: [4],
      result: { cols: ["id", "total", "fee"], rows: fees },
      app: list("Delivery fees", fees, (r) => `Order ${r[0]}: ₹${r[1]}`, (r) => (r[2] ? `Fee ₹${r[2]}` : "Free delivery")),
    },
  ],
  tryIt: {
    table: "riders",
    say: "Real Postgres. Pair every dish with every customer, and try RIGHT and FULL joins of your own.",
    queries: [
      "SELECT c.name, d.name AS dish\nFROM customers AS c\nCROSS JOIN dishes AS d\nWHERE c.id = 1;",
      "SELECT c.name, w.balance\nFROM wallets AS w\nRIGHT JOIN customers AS c ON c.id = w.customer_id;",
      "SELECT c.name, o.id\nFROM customers AS c\nFULL JOIN orders AS o ON o.customer_id = c.id\nWHERE o.id IS NULL;",
    ],
  },
  quiz: [
    {
      q: "How many rows does a CROSS JOIN of 3 riders and 2 shifts give?",
      options: ["6", "5", "3"],
      answer: 0,
      why: "CROSS JOIN pairs every row on one side with every row on the other: 3 × 2.",
    },
    {
      q: "A per-rider report leaves out riders with no trips. What fixes it?",
      options: ["Start from every rider (and day) and LEFT JOIN the orders onto them", "Add ORDER BY", "Use INNER JOIN"],
      answer: 0,
      why: "Grouping orders can only count riders who appear in orders. Starting from the riders keeps them, with a count of 0.",
    },
    {
      q: "What does FULL JOIN keep that LEFT JOIN doesn't?",
      options: ["Unmatched rows from the right-hand table too", "Only matched rows", "Duplicate rows"],
      answer: 0,
      why: "LEFT JOIN keeps unmatched rows from the left only; FULL JOIN keeps them from both sides, with NULLs where there's no match.",
    },
  ],
};
