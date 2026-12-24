/** Lesson 23: a subquery that refers to the outer row, so it's worked out again for each row. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { and, choose, every, list, matches, rupees, scan } from "./build";

const SCREEN = "Best of each kitchen";
const query = "SELECT name, price\nFROM dishes AS d\nWHERE price = (\n  SELECT MAX(price)\n  FROM dishes\n  WHERE kitchen = d.kitchen\n);";
const top = (k: Cell) => Math.max(...dishes.rows.filter((r) => r[2] === k).map((r) => r[3] as number));
const sameKitchen = (k: Cell) => dishes.rows.flatMap((r, i) => (r[2] === k ? [i] : []));

const scanned = scan({
  table: dishes, as: "d", query, pick: [1, 3], test: [2, 3], cols: ["name", "price"],
  join: { table: dishes, pick: [3], test: [2] },
  decide: (r) => {
    const t = top(r[2]);
    const pass = r[3] === t;
    return { pass, text: `MAX for ${r[2]} = ${t}; ${r[3]} = ${t} is ${pass}`, out: [r[1], r[3]], match: sameKitchen(r[2]) };
  },
  title: (r, i, c) => `${r[1]}: ${c.pass ? "the top" : "not the top"}`,
  say: (r, i, c, kept) => {
    const others = sameKitchen(r[2]).length;
    let s = `For ${r[1]}, d.kitchen is ${r[2]}, so the inner query runs with that kitchen: ${others === 1 ? "its only dish" : `its ${others} dishes`}, MAX ${rupees(top(r[2]))}. ${c.pass ? `${rupees(r[3])} is the top: kept.` : `${rupees(r[3])} isn't the top: left out.`}`;
    if (i === dishes.rows.length - 1) s += ` The inner query ran ${dishes.rows.length} times, once per dish, and ${kept} dishes were kept.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const best = scanned.result;
const counts: Cell[][] = customers.rows.map((c) => [c[1], matches(orders, "customer_id", c[0]).length]);
const zeroes = counts.filter((c) => c[1] === 0).map((c) => c[0]);

export const lesson: SqlLessonData = {
  slug: "correlated-subqueries",
  title: "Correlated subqueries",
  brief: "Last lesson's subqueries stood on their own. A correlated subquery refers to the row the outer query is on, so it's worked out again for every row.",
  steps: [
    {
      title: "Each kitchen's top dish",
      say: "The app wants the priciest dish of each kitchen. The inner query asks for the highest price in the same kitchen as the outer dish: d.kitchen means \"the kitchen of the dish we're on now\". That link to the outer row is what makes it correlated.",
      query,
      wire: "to-db",
      lines: [5],
      table: dishes,
      as: "d",
      pick: [1, 3],
      test: [2, 3],
      join: { table: dishes, pick: [3], test: [2] },
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps.map((s, i) => (i === 2 ? {
      ...s,
      ask: { q: `${dishes.rows[2][1]} (${rupees(dishes.rows[2][3])}) is from ${dishes.rows[2][2]}. Is it that kitchen's priciest dish?`, ...choose(["Yes", "No"], dishes.rows[2][3] === top(dishes.rows[2][2]) ? "Yes" : "No") },
    } : s)),
    {
      title: `${best.rows.length} kitchens, ${best.rows.length} dishes`,
      say: `One dish per kitchen: ${best.rows.map((r) => `${r[0]} (${rupees(r[1])})`).join(", ")}. Running the inner query once per row is fine for 5 dishes; on a big table Postgres often rewrites it into a join, and sometimes it can't, which gets slow.`,
      query,
      wire: "to-app",
      table: dishes,
      as: "d",
      pick: [1, 3],
      test: [2, 3],
      done: every(dishes.rows.length),
      skip: scanned.skip,
      result: best,
      app: list(SCREEN, best, (r) => String(r[0]), (r) => `${dishes.rows.find((d) => d[1] === r[0])![2]} · ${rupees(r[1])}`),
    },
    {
      title: "A value per row in SELECT",
      say: `A correlated subquery can also sit in SELECT and give one value per row. Here it counts each customer's orders. Customers with none get 0 (${and(zeroes)}), because COUNT of no rows is 0: the same answer LEFT JOIN with COUNT(orders.id) gave in chapter 3.`,
      query: "SELECT name,\n  (SELECT COUNT(*)\n   FROM orders\n   WHERE orders.customer_id = customers.id) AS orders\nFROM customers;",
      wire: "to-app",
      lines: [3],
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      result: { cols: ["name", "orders"], rows: counts },
      app: list("Customers", { cols: [], rows: counts }, (r) => String(r[0]), (r) => `${r[1]} orders`),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Remove WHERE kitchen = d.kitchen and the subquery stops being correlated: it finds the highest price of all, and only one dish is left.",
    queries: [
      "SELECT name, price\nFROM dishes AS d\nWHERE price = (\n  SELECT MAX(price)\n  FROM dishes\n);",
      "SELECT name, price,\n  (SELECT COUNT(*) FROM orders\n   WHERE orders.dish_id = d.id) AS times_ordered\nFROM dishes AS d;",
      "SELECT name\nFROM dishes AS d\nWHERE price > (\n  SELECT AVG(price) FROM dishes\n  WHERE kitchen = d.kitchen\n);",
    ],
  },
  quiz: [
    {
      q: "What makes a subquery correlated?",
      options: ["It refers to a column of the outer query's current row", "It's in the FROM clause", "It uses MAX"],
      answer: 0,
      why: "Because it depends on the outer row, its answer can differ from row to row, so it's worked out for each one.",
    },
    {
      q: "dishes has 5 rows. How many times can the correlated subquery in WHERE run?",
      options: ["Once", "Up to 5 times, once per row"],
      answer: 1,
      why: "It's worked out for each outer row (Postgres may find a faster way, but that's what the query means).",
    },
    {
      q: "A customer has no orders. What does (SELECT COUNT(*) FROM orders WHERE orders.customer_id = customers.id) give?",
      options: ["0", "NULL", "The row is dropped"],
      answer: 0,
      why: "COUNT of no rows is 0, and a subquery in SELECT never removes the outer row.",
    },
  ],
};
