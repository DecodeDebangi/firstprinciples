/** Lesson 56: counting only some rows with FILTER, turning rows into columns, gathering text with string_agg, subtotals with ROLLUP. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { choose } from "./build";

const dish = (id: Cell) => dishes.rows.find((d) => d[0] === id)!;
const cust = (id: Cell) => customers.rows.find((c) => c[0] === id)![1] as string;
const buyers = [...new Set(orders.rows.map((o) => o[1]))].sort((a, b) => (a as number) - (b as number));
const mine = (id: Cell) => orders.rows.filter((o) => o[1] === id);
const vegSplit: Cell[][] = buyers.map((id) => [cust(id), mine(id).filter((o) => dish(o[2])[4]).length, mine(id).filter((o) => !dish(o[2])[4]).length]);
const day = (o: Cell[]) => (o[5] as string).slice(0, 10);
const kitchens = [...new Set(dishes.rows.map((d) => d[2] as string))].sort();
const DAYS = ["2026-12-21", "2026-12-22"];
const plates = (k: string, d: string) => orders.rows.filter((o) => dish(o[2])[2] === k && day(o) === d).reduce((s, o) => s + (o[4] as number), 0);
const long: Cell[][] = kitchens.flatMap((k) => DAYS.filter((d) => plates(k, d) > 0).map((d) => [k, d, plates(k, d)]));
const wide: Cell[][] = kitchens.map((k) => [k, ...DAYS.map((d) => plates(k, d) || null)]);
const lists: Cell[][] = buyers.map((id) => [cust(id), mine(id).map((o) => dish(o[2])[1]).join(", ")]);
const perDish = (n: Cell) => orders.rows.filter((o) => dish(o[2])[1] === n).reduce((s, o) => s + (o[4] as number), 0);
const rolled: Cell[][] = [
  ...kitchens.flatMap((k) => {
    const names = dishes.rows.filter((d) => d[2] === k).map((d) => d[1] as string).sort();
    return [...names.map((n) => [k, n, perDish(n)]), [k, null, names.reduce((s, n) => s + perDish(n), 0)]];
  }),
  [null, null, orders.rows.reduce((s, o) => s + (o[4] as number), 0)],
];
const table = (title: string, cols: string[], rows: Cell[][], note?: string) => ({ title, state: "table" as const, table: { cols, rows }, note });
const joins = "FROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\n";

export const lesson: SqlLessonData = {
  slug: "filter-and-pivoting",
  title: "FILTER and pivoting",
  brief: "GROUP BY gives one number per group. Often a report wants several: veg and non-veg counts side by side, or one column per day. FILTER lets each aggregate count only the rows it's interested in, which also turns rows into columns. string_agg gathers text into one cell, and ROLLUP adds subtotals.",
  steps: [
    {
      title: "Two counts in one row",
      say: "For each customer: how many veg orders, and how many non-veg? FILTER (WHERE …) after an aggregate makes it count only the rows that pass. Both counts read the same group of rows, each picking its own.",
      query: "SELECT c.name,\n  COUNT(*) FILTER (WHERE d.veg) AS veg,\n  COUNT(*) FILTER (WHERE NOT d.veg)\n    AS non_veg\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id\nGROUP BY c.id, c.name\nORDER BY c.id;",
      wire: "to-app",
      table: dishes,
      test: [4],
      result: { cols: ["name", "veg", "non_veg"], rows: vegSplit },
      app: table("Veg or not", ["name", "veg", "non_veg"], vegSplit),
    },
    {
      title: "The long shape",
      say: "Plates per kitchen per day, grouped the usual way: one row per kitchen and day. Correct, but hard to read across, and a kitchen-day with no orders simply isn't there (Green Bowl on the 22nd).",
      query: `SELECT d.kitchen, o.placed_at::date AS day,\n       SUM(o.qty) AS plates\n${joins}GROUP BY d.kitchen, day\nORDER BY d.kitchen, day;`,
      wire: "to-app",
      table: orders,
      show: [0, 2, 4, 5],
      test: [5],
      result: { cols: ["kitchen", "day", "plates"], rows: long },
      app: table("Plates per day", ["kitchen", "day", "plates"], long),
    },
    {
      title: "Rows into columns",
      say: "Group by kitchen only, and give each day its own SUM with a FILTER: one column per day. That's a pivot. Green Bowl has no orders on the 22nd, and a SUM of no rows is NULL, not 0; COALESCE(SUM(…), 0) would show 0.",
      query: `SELECT d.kitchen,\n  SUM(o.qty) FILTER (WHERE\n    o.placed_at::date = '2026-12-21') AS dec_21,\n  SUM(o.qty) FILTER (WHERE\n    o.placed_at::date = '2026-12-22') AS dec_22\n${joins}GROUP BY d.kitchen\nORDER BY d.kitchen;`,
      wire: "to-app",
      table: orders,
      show: [0, 2, 4, 5],
      test: [5],
      result: { cols: ["kitchen", "dec_21", "dec_22"], rows: wide },
      app: table("Plates per day", ["kitchen", "21 Dec", "22 Dec"], wide),
      ask: { q: "Green Bowl had no orders on the 22nd. What does its dec_22 cell hold?", ...choose(["NULL", "0", "The row is missing"], "NULL") },
    },
    {
      title: "Many values in one cell",
      say: "string_agg joins a group's values into one piece of text, with a separator and its own ORDER BY. Handy for showing a customer's dishes on one line. It's for display only: storing lists in a cell is what the many-to-many lesson warned against. (array_agg does the same into an array.)",
      query: "SELECT c.name,\n  string_agg(d.name, ', ' ORDER BY o.id)\n    AS dishes\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id\nGROUP BY c.id, c.name\nORDER BY c.id;",
      wire: "to-app",
      table: orders,
      show: [0, 1, 2],
      result: { cols: ["name", "dishes"], rows: lists },
      app: { title: "Who ordered what", state: "list", items: lists.map((r) => ({ name: String(r[0]), sub: String(r[1]) })) },
    },
    {
      title: "Subtotals with ROLLUP",
      say: "GROUP BY ROLLUP (kitchen, name) gives the usual per-dish rows, plus a subtotal row per kitchen (name is NULL) and one grand total (both NULL): 10 plates in all. A report gets its totals without a second query.",
      query: `SELECT d.kitchen, d.name, SUM(o.qty) AS plates\n${joins}GROUP BY ROLLUP (d.kitchen, d.name)\nORDER BY d.kitchen, d.name;`,
      wire: "to-app",
      table: dishes,
      show: [1, 2],
      result: { cols: ["kitchen", "name", "plates"], rows: rolled },
      app: table("Plates sold", ["kitchen", "dish", "plates"], rolled.map((r) => [r[0] ?? "All kitchens", r[1] ?? "Total", r[2]])),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Count with FILTER, pivot by rider, and add subtotals.",
    queries: [
      "SELECT COUNT(*) AS all_orders,\n  COUNT(*) FILTER (WHERE rider_id IS NULL) AS waiting,\n  SUM(qty) FILTER (WHERE qty > 1) AS big_order_plates\nFROM orders;",
      "SELECT customer_id,\n  COUNT(*) FILTER (WHERE rider_id = 1) AS imran,\n  COUNT(*) FILTER (WHERE rider_id = 2) AS sunita\nFROM orders\nGROUP BY customer_id\nORDER BY customer_id;",
      "SELECT area, string_agg(name, ', ' ORDER BY name) AS people\nFROM customers\nGROUP BY ROLLUP (area);",
    ],
  },
  quiz: [
    {
      q: "What does COUNT(*) FILTER (WHERE d.veg) count?",
      options: ["Only the group's rows where d.veg is true", "Every row", "The number of veg dishes on the menu"],
      answer: 0,
      why: "FILTER limits one aggregate to the rows that pass its condition; other aggregates in the same query see all the rows.",
    },
    {
      q: "A kitchen had no orders on a day. What does SUM(qty) FILTER (…) give for that day?",
      options: ["NULL", "0", "An error"],
      answer: 0,
      why: "SUM over no rows is NULL. Wrap it in COALESCE(…, 0) to show 0.",
    },
    {
      q: "In a GROUP BY ROLLUP (kitchen, name) result, what is a row with name NULL?",
      options: ["The subtotal for that kitchen", "A dish with no name", "An error"],
      answer: 0,
      why: "ROLLUP adds a row per kitchen with name left NULL for its subtotal, and a grand total with both NULL.",
    },
  ],
};
