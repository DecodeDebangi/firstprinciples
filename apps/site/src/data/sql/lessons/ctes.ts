/** Lesson 24: WITH names a step of the query up front, so a long query reads top to bottom. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { choose, every, matches, rupees } from "./build";

const statsQuery = [
  "WITH kitchen_stats AS (",
  "  SELECT kitchen, COUNT(*) AS dishes,",
  "         MAX(price) AS top",
  "  FROM dishes",
  "  GROUP BY kitchen",
  ")",
  "SELECT *",
  "FROM kitchen_stats",
  "WHERE dishes >= 2;",
].join("\n");
const stats: Cell[][] = [...new Set(dishes.rows.map((d) => d[2]))].map((k) => {
  const ps = dishes.rows.filter((d) => d[2] === k).map((d) => d[3] as number);
  return [k, ps.length, Math.max(...ps)];
});
const busy = stats.filter((s) => (s[1] as number) >= 2);

const spendQuery = [
  "WITH spend AS (",
  "  SELECT customer_id, SUM(price * qty) AS total",
  "  FROM orders",
  "  JOIN dishes ON dishes.id = orders.dish_id",
  "  GROUP BY customer_id",
  ")",
  "SELECT customers.name, spend.total",
  "FROM spend",
  "JOIN customers ON customers.id = spend.customer_id",
  "ORDER BY spend.total DESC;",
].join("\n");
const spend: Cell[][] = [...new Set(orders.rows.map((o) => o[1]))].map((c) => [c, orders.rows.filter((o) => o[1] === c).reduce((a, o) => a + (dishes.rows[matches(dishes, "id", o[2])[0]][3] as number) * (o[4] as number), 0)]);
const named: Cell[][] = spend
  .map((s) => [customers.rows[matches(customers, "id", s[0])[0]][1], s[1]])
  .sort((a, b) => (b[1] as number) - (a[1] as number));
const showOrders = [0, 1, 2, 4];

export const lesson: SqlLessonData = {
  slug: "ctes",
  title: "CTEs",
  brief: "WITH gives a step of a query a name, written first, so a long query reads like a list of steps instead of brackets inside brackets.",
  steps: [
    {
      title: "Name a step",
      say: "WITH kitchen_stats AS ( … ) runs a query and names its result kitchen_stats, for the rest of this one query. The name is a CTE, short for common table expression. It does the same job as last lesson's subquery in FROM, but it's written first and has a name you can read.",
      query: statsQuery,
      wire: "to-db",
      lines: [0, 5],
      table: dishes,
      pick: [2, 3],
      app: { title: "Kitchens", state: "waiting" },
    },
    {
      title: "The CTE runs",
      say: `First the query inside WITH: one row per kitchen with its count and top price. This is kitchen_stats: ${stats.map((s) => `${s[0]} ${s[1]}`).join(", ")}. Nothing is saved; it exists only while this query runs.`,
      query: statsQuery,
      lines: [1, 2, 3, 4],
      table: dishes,
      pick: [2, 3],
      done: every(dishes.rows.length),
      draft: true,
      result: { cols: ["kitchen", "dishes", "top"], rows: stats },
      app: { title: "Kitchens", state: "waiting" },
    },
    {
      title: "The main query reads it",
      say: `Then the main query reads kitchen_stats like any table and keeps kitchens with at least 2 dishes: ${busy.map((s) => s[0]).join(" and ")}.`,
      query: statsQuery,
      wire: "to-app",
      lines: [6, 7, 8],
      table: dishes,
      pick: [2, 3],
      done: every(dishes.rows.length),
      result: { cols: ["kitchen", "dishes", "top"], rows: busy },
      app: { title: "Kitchens", state: "list", items: busy.map((s) => ({ name: String(s[0]), sub: `${s[1]} dishes · top ${rupees(s[2])}` })) },
    },
    {
      title: "Who spends the most?",
      say: "A bigger question: each customer's total spend, biggest first. Step one, in the CTE: add up price × qty per customer_id. Step two, in the main query: put names on those totals and sort them.",
      query: spendQuery,
      wire: "to-db",
      lines: [0, 5],
      table: orders,
      show: showOrders,
      pick: [1, 2, 4],
      app: { title: "Top customers", state: "waiting" },
    },
    {
      title: "Step one: spend",
      say: `spend has one row per customer who ordered: ${spend.map((s) => `customer ${s[0]} ${rupees(s[1])}`).join(", ")}. Customers with no orders aren't in it.`,
      query: spendQuery,
      lines: [1, 2, 3, 4],
      table: orders,
      show: showOrders,
      pick: [1, 2, 4],
      done: every(orders.rows.length),
      join: { table: dishes, pick: [3], test: [0] },
      draft: true,
      result: { cols: ["customer_id", "total"], rows: spend },
      app: { title: "Top customers", state: "waiting" },
    },
    {
      title: "Step two: names, sorted",
      say: `The main query joins spend to customers for the names and sorts: ${named.map((n) => `${n[0]} ${rupees(n[1])}`).join(", ")}. Each step has a name, so the query reads top to bottom.`,
      query: spendQuery,
      wire: "to-app",
      lines: [6, 7, 8, 9],
      table: orders,
      show: showOrders,
      pick: [1, 2, 4],
      done: every(orders.rows.length),
      join: { table: customers, pick: [1], test: [0] },
      result: { cols: ["name", "total"], rows: named },
      app: { title: "Top customers", state: "list", items: named.map((n) => ({ name: String(n[0]), sub: rupees(n[1]) })) },
      ask: { q: "Who spent the most?", ...choose(named.slice(0, 3).map((n) => String(n[0])).sort(), String(named[0][0])) },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Chain two CTEs (the second can read the first), or use one CTE twice in the main query.",
    queries: [
      "WITH spend AS (\n  SELECT customer_id, SUM(price * qty) AS total\n  FROM orders\n  JOIN dishes ON dishes.id = orders.dish_id\n  GROUP BY customer_id\n),\nbig AS (\n  SELECT * FROM spend WHERE total > 300\n)\nSELECT * FROM big;",
      "WITH avg_price AS (\n  SELECT AVG(price) AS a FROM dishes\n)\nSELECT name, price\nFROM dishes, avg_price\nWHERE price > a;",
    ],
  },
  quiz: [
    {
      q: "Where can a CTE's name be used?",
      options: ["Only inside the one query that defines it", "In any later query, like a table"],
      answer: 0,
      why: "A CTE lasts only for its own query. To keep a named query around, make a view (two lessons on).",
    },
    {
      q: "WITH a AS (…), b AS (… FROM a …). Can b read a?",
      options: ["Yes, a later CTE can read an earlier one", "No"],
      answer: 0,
      why: "CTEs are written in order, and each can use the ones before it.",
    },
    {
      q: "What's the main reason to write a CTE instead of a subquery in FROM?",
      options: ["Readability: each step is named and written in order", "It's always faster", "Subqueries can't use GROUP BY"],
      answer: 0,
      why: "They usually run the same way; the CTE just makes a long query easier to read and check.",
    },
  ],
};
