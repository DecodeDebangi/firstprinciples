/** Lesson 19: a join copies rows on the "one" side, so summing their columns afterwards counts them more than once. */
import type { Cell, SqlLessonData } from "../types";
import { dishes, orders } from "../world";
import { ORDER_KEYS, choose, every, matches, rupees } from "./build";

const SCREEN = "Kitchen report";
const fanQuery = "SELECT dishes.kitchen,\n       SUM(dishes.price) AS menu_total,\n       COUNT(orders.id) AS orders\nFROM dishes\nLEFT JOIN orders ON orders.dish_id = dishes.id\nGROUP BY dishes.kitchen;";
const cols = ["kitchen", "menu_total", "orders"];
const join = { table: orders, show: ORDER_KEYS, pick: [0], test: [2] };
const all = every(dishes.rows.length);

// The joined rows before grouping: one per (dish, order) pair, or the dish alone with NULL.
const pairs: Cell[][] = dishes.rows.flatMap((d) => {
  const m = matches(orders, "dish_id", d[0]);
  return m.length ? m.map((k) => [d[1], d[2], d[3], orders.rows[k][0]]) : [[d[1], d[2], d[3], null]];
});
const kitchensOf = [...new Set(dishes.rows.map((d) => d[2]))];
const fanned: Cell[][] = kitchensOf.map((k) => {
  const rows = pairs.filter((p) => p[1] === k);
  return [k, rows.reduce((a, p) => a + (p[2] as number), 0), rows.filter((p) => p[3] !== null).length];
});
const right: Cell[][] = kitchensOf.map((k) => {
  const ds = dishes.rows.filter((d) => d[2] === k);
  return [k, ds.reduce((a, d) => a + (d[3] as number), 0), ds.reduce((a, d) => a + matches(orders, "dish_id", d[0]).length, 0)];
});
const revenue: Cell[][] = kitchensOf.map((k) => [k, orders.rows.reduce((a, o) => {
  const d = dishes.rows[matches(dishes, "id", o[2])[0]];
  return d[2] === k ? a + (d[3] as number) * (o[4] as number) : a;
}, 0)]);

// The kitchen whose total is wrong, and the dish that was copied.
const wrong = fanned.find((f, i) => f[1] !== right[i][1])!;
const wrongRight = right.find((r) => r[0] === wrong[0])!;
const copied = dishes.rows.find((d) => d[2] === wrong[0] && matches(orders, "dish_id", d[0]).length > 1)!;
const copies = matches(orders, "dish_id", copied[0]);
const report = (rows: Cell[][], sub: (r: Cell[]) => string) => ({ title: SCREEN, state: "list" as const, items: rows.map((r) => ({ name: String(r[0]), sub: sub(r) })) });

export const lesson: SqlLessonData = {
  slug: "join-fan-out",
  title: "Join fan-out",
  brief: "A join repeats a row once for every match. Count or add up that row's columns afterwards and the repeats are counted too: totals come out too big, with no error.",
  steps: [
    {
      title: "Menu total and orders",
      say: "The kitchen report wants, for each kitchen, the total price of the dishes on its menu and how many orders they've had. The orders are in another table, so the query joins them and groups by kitchen. It looks right.",
      query: fanQuery,
      wire: "to-db",
      table: dishes,
      pick: [2, 3],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "The join repeats rows",
      say: `Before grouping, look at what the join made: one row per dish and order. ${copied[1]} has ${copies.length} orders (${copies.map((k) => orders.rows[k][0]).join(" and ")}), so its row, price and all, appears ${copies.length === 2 ? "twice" : `${copies.length} times`}. That's fan-out: one row on the "one" side spreads over its many matches.`,
      query: "SELECT dishes.name, dishes.kitchen,\n       dishes.price, orders.id\nFROM dishes\nLEFT JOIN orders ON orders.dish_id = dishes.id;",
      wire: "to-app",
      table: dishes,
      pick: [1, 2, 3],
      done: all,
      join: { ...join, match: copies },
      result: { cols: ["name", "kitchen", "price", "id"], rows: pairs },
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "The total is too big",
      say: `${wrong[0]}'s menu costs ${rupees(wrongRight[1])}, but SUM(price) says ${rupees(wrong[1])}: ${copied[1]}'s ${rupees(copied[3])} was added once per order. The order count is right, because there really is one row per order. Nothing warns you; the number is just wrong.`,
      query: fanQuery,
      wire: "to-app",
      table: dishes,
      pick: [2, 3],
      done: all,
      join,
      result: { cols, rows: fanned },
      app: report(fanned, (r) => `${rupees(r[1])} · ${r[2]} orders`),
      ask: { q: `${wrong[0]}'s dishes cost ${dishes.rows.filter((d) => d[2] === wrong[0]).map((d) => rupees(d[3])).join(" and ")}. What does SUM(dishes.price) report for it?`, ...choose([rupees(wrongRight[1]), rupees(wrong[1]), rupees(copied[3])], rupees(wrong[1])) },
    },
    {
      title: "Count first, then join",
      say: `The fix: count the orders per dish first, in a small query of its own (named o), so each dish joins to at most one row. Now nothing is copied, and ${wrong[0]} shows ${rupees(wrongRight[1])}. (Queries inside queries get their own chapter next.)`,
      query: "SELECT dishes.kitchen,\n       SUM(dishes.price) AS menu_total,\n       SUM(o.n) AS orders\nFROM dishes\nLEFT JOIN (\n  SELECT dish_id, COUNT(*) AS n\n  FROM orders\n  GROUP BY dish_id\n) AS o ON o.dish_id = dishes.id\nGROUP BY dishes.kitchen;",
      wire: "to-app",
      table: dishes,
      pick: [2, 3],
      done: all,
      result: { cols, rows: right },
      app: report(right, (r) => `${rupees(r[1])} · ${r[2]} orders`),
    },
    {
      title: "When fan-out is right",
      say: "Fan-out isn't always a bug. Revenue is about orders: price × qty for each one. Joining orders to dishes gives exactly one row per order, so summing it counts each order once. The trap is adding up a column from the side that gets repeated.",
      query: "SELECT dishes.kitchen,\n       SUM(dishes.price * orders.qty) AS revenue\nFROM orders\nJOIN dishes ON dishes.id = orders.dish_id\nGROUP BY dishes.kitchen;",
      wire: "to-app",
      table: orders,
      show: [0, 2, 4],
      pick: [2, 4],
      done: every(orders.rows.length),
      join: { table: dishes, pick: [2, 3], test: [0] },
      result: { cols: ["kitchen", "revenue"], rows: revenue },
      app: report(revenue, (r) => rupees(r[1])),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Look at the joined rows before grouping to spot the repeats, then compare the wrong total with the fixed one.",
    queries: [
      "SELECT dishes.name, dishes.price, orders.id\nFROM dishes\nLEFT JOIN orders ON orders.dish_id = dishes.id;",
      "SELECT kitchen, SUM(price) AS menu_total\nFROM dishes\nGROUP BY kitchen;",
      "SELECT customers.name, SUM(orders.qty) AS plates\nFROM customers\nJOIN orders ON orders.customer_id = customers.id\nGROUP BY customers.name;",
    ],
  },
  quiz: [
    {
      q: "A dish costing ₹100 has 3 orders. dishes JOIN orders, then SUM(dishes.price) for that dish. What do you get?",
      options: ["₹100", "₹300", "₹3"],
      answer: 1,
      why: "The join makes 3 rows for that dish, each with price 100, and SUM adds all three.",
    },
    {
      q: "Which total is safe to take after joining orders to dishes?",
      options: ["SUM(dishes.price) per kitchen", "SUM(orders.qty) per kitchen", "Neither"],
      answer: 1,
      why: "Each order appears once in the join, so summing an orders column is right. Dish columns repeat once per order.",
    },
    {
      q: "What's one way to avoid fan-out?",
      options: ["Count or sum the many side first, then join one row per key", "Add ORDER BY", "Use LIMIT 1"],
      answer: 0,
      why: "Summing before joining leaves one row per dish to join, so nothing is repeated.",
    },
  ],
};
