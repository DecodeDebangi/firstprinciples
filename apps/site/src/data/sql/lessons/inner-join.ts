/** Lesson 10: JOIN pairs each order with the customer it points at, one order at a time. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { ORDER_KEYS, and, choose, every, list, matches, scan } from "./build";

const SCREEN = "Today's orders";
const query = "SELECT orders.id, customers.name\nFROM orders\nJOIN customers\n  ON customers.id = orders.customer_id;";
const join = { table: customers, pick: [1], test: [0] };
const seen = new Set<Cell>();

const scanned = scan({
  table: orders, show: ORDER_KEYS, query, pick: [0], test: [1], cols: ["id", "name"], join,
  decide: (r) => {
    const m = matches(customers, "id", r[1]);
    const name = customers.rows[m[0]][1];
    return { pass: m.length > 0, text: `customer_id ${r[1]} = customers.id ${r[1]}`, verdict: `→ ${name}`, out: [r[0], name], match: m };
  },
  title: (r, i, c) => `Order ${r[0]}: ${c.out![1]}`,
  say: (r, i, c, kept) => {
    const name = c.out![1];
    let s = i === 0
      ? `Order ${r[0]} has customer_id ${r[1]}. The database looks in customers for id ${r[1]}, finds ${name}, and joins the two rows into one result row: order ${r[0]}, ${name}.`
      : seen.has(r[1])
        ? `Order ${r[0]} is ${name}'s again: customer_id ${r[1]} matches the same customer row. One customer row can pair with any number of orders.`
        : `Order ${r[0]}: customer_id ${r[1]} matches ${name}. Another result row.`;
    seen.add(r[1]);
    if (i === orders.rows.length - 1) s += ` Every order found its customer, so the result has ${kept} rows.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const paired = scanned.result;
const used = new Set(orders.rows.map((r) => r[1]));
const missing = customers.rows.filter((r) => !used.has(r[0])).map((r) => r[1]);
const threeWay = orders.rows.map((r) => [r[0], customers.rows[matches(customers, "id", r[1])[0]][1], dishes.rows[matches(dishes, "id", r[2])[0]][1]] as Cell[]);

export const lesson: SqlLessonData = {
  slug: "inner-join",
  title: "INNER JOIN, row by row",
  brief: "JOIN puts two tables side by side. For each order, the database finds the customer it points at and makes one row from the pair.",
  steps: [
    {
      title: "Who ordered?",
      say: "The order list should show each order with the customer's name, which lives in another table. JOIN puts two tables together, and ON says which rows belong together: the customer whose id equals the order's customer_id.",
      query,
      wire: "to-db",
      table: orders,
      show: ORDER_KEYS,
      pick: [0],
      test: [1],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: "Who's missing?",
      say: `${paired.rows.length} rows go back. ${and(missing)} aren't in them: plain JOIN means INNER JOIN, which keeps only rows that found a partner, and no order points at ${missing.length === 1 ? "that customer" : "those customers"}. The next lesson keeps them.`,
      query,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [0],
      test: [1],
      done: every(orders.rows.length),
      join,
      result: paired,
      app: list(SCREEN, paired, (r) => String(r[1]), (r) => `Order ${r[0]}`),
      ask: { q: `${and(missing)} have no orders. Are they in the result?`, ...choose(["Yes, with no order", "No"], "No") },
    },
    {
      title: "Short names, one more table",
      say: "AS gives each table a short name, so o.id means orders.id. A second JOIN adds dishes the same way, so every order now shows who ordered what. Two columns are called name, so AS dish renames one in the result.",
      query: "SELECT o.id, c.name, d.name AS dish\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      as: "o",
      pick: [0],
      test: [1, 2],
      done: every(orders.rows.length),
      join: { table: dishes, as: "d", pick: [1], test: [0] },
      result: { cols: ["id", "name", "dish"], rows: threeWay },
      app: list(SCREEN, { cols: [], rows: threeWay }, (r) => String(r[2]), (r) => String(r[1])),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres with all four tables: dishes, customers, riders and orders. Join orders to riders and count the rows, or leave out the table names and see Postgres complain.",
    queries: [
      "SELECT orders.id, riders.name\nFROM orders\nJOIN riders\n  ON riders.id = orders.rider_id;",
      "SELECT o.id, c.name, d.name AS dish\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id;",
      { sql: "SELECT id, name\nFROM orders\nJOIN customers\n  ON customers.id = orders.customer_id;", fails: true, because: "ambiguous" },
    ],
  },
  quiz: [
    {
      q: "What does ON customers.id = orders.customer_id decide?",
      options: ["Which rows of the two tables belong together", "Which columns are sent back", "The order of the result"],
      answer: 0,
      why: "ON is the test for a pair: an order and a customer are joined only when it's true.",
    },
    {
      q: "Asha has 2 orders. How many times does she appear in orders JOIN customers?",
      options: ["Once", "Twice", "Not at all"],
      answer: 1,
      why: "Each order makes its own result row, and both of Asha's orders pair with her customer row.",
    },
    {
      q: "Both tables have a column called id. What does SELECT id do in the join?",
      options: ["Picks orders.id", "Fails: Postgres can't tell which id you mean", "Sends both"],
      answer: 1,
      why: "The name is ambiguous, so Postgres refuses. Write orders.id or customers.id (or a short name like o.id).",
    },
  ],
};
