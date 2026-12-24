/** Lesson 45: one query for a list, then one more per item: the N+1 pattern, and the one or two queries that replace it. */
import type { Cell, SqlLessonData } from "../types";
import { customers, orders } from "../world";
import { and, choose, ORDER_KEYS } from "./build";

const APP = "All orders";
const C = 1;
const name = (id: Cell) => customers.rows.find((r) => r[0] === id)![1] as string;
const at = (id: Cell) => customers.rows.findIndex((r) => r[0] === id);
const list = orders.rows.map((r) => [r[0], r[C]]);
const N = list.length;
const ids = [...new Set(list.map((r) => r[1]))].sort((a, b) => (a as number) - (b as number));
const screen = (named: number, sent: number) => ({
  title: APP, state: "list" as const,
  items: list.map((r, i) => ({ name: `Order ${r[0]}`, sub: i < named ? name(r[1]) : "…" })),
  note: `Queries sent: ${sent}`,
});
const one = (k: number) => `SELECT name\nFROM customers\nWHERE id = ${list[k][1]};`;
const joined = "SELECT o.id, c.name\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nORDER BY o.id;";
const both: Cell[][] = list.map((r) => [r[0], name(r[1])]);
const batch = `SELECT id, name\nFROM customers\nWHERE id IN (${ids.join(", ")});`;

export const lesson: SqlLessonData = {
  slug: "n-plus-1-queries",
  title: "N+1 queries",
  brief: "An app lists orders with one query, then asks for each order's customer with one more query per order. For N orders that's N+1 trips to the database. A join, or one query for all the customers, does it in one or two.",
  steps: [
    {
      title: "First, the list",
      say: "The screen shows every order with its customer's name. The code first asks for the orders: one query.",
      query: "SELECT id, customer_id\nFROM orders\nORDER BY id;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [0, C],
      result: { cols: ["id", "customer_id"], rows: list },
      app: screen(0, 1),
    },
    {
      title: "Then a query per order",
      say: `Then, in a loop over the orders, it asks for each one's customer. Order ${list[0][0]} belongs to customer ${list[0][1]}: query 2.`,
      query: one(0),
      wire: "to-app",
      table: customers,
      lit: [at(list[0][1])],
      result: { cols: ["name"], rows: [[name(list[0][1])]] },
      app: screen(1, 2),
    },
    {
      title: "And another",
      say: `Order ${list[1][0]}: customer ${list[1][1]}, query 3. Each query is a full trip: the app sends it, waits for the database, and gets the answer back before the next one leaves.`,
      query: one(1),
      wire: "to-app",
      table: customers,
      lit: [at(list[1][1])],
      result: { cols: ["name"], rows: [[name(list[1][1])]] },
      app: screen(2, 3),
      ask: { q: `The screen lists ${N} orders. How many queries does this code send in all?`, ...choose([String(N), String(N + 1), "2"], String(N + 1)) },
    },
    {
      title: `${N + 1} queries for ${N} orders`,
      say: `…and so on to the last order. ${N + 1} queries: 1 for the list plus ${N}, one per order. Some even repeat: customer ${list[0][1]} was asked for twice. With 50 orders on the screen it's 51 trips, and if each trip takes a millisecond across the network, that's the screen's time gone on travel.`,
      query: one(N - 1),
      wire: "to-app",
      table: customers,
      lit: [at(list[N - 1][1])],
      result: { cols: ["name"], rows: [[name(list[N - 1][1])]] },
      app: screen(N, N + 1),
    },
    {
      title: "One query: a JOIN",
      say: "The database can match orders to customers itself. One join, one trip, every name.",
      query: joined,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [0, C],
      join: { table: customers, as: "c", pick: [1], test: [0] },
      as: "o",
      result: { cols: ["id", "name"], rows: both },
      app: screen(N, 1),
    },
    {
      title: "Or two: fetch the customers at once",
      say: `If the code needs the orders and customers separately (many ORMs work like this), it can collect the customer ids from the first query, ${and(ids)}, and ask for them all in a second. Two queries, however long the list.`,
      query: batch,
      wire: "to-app",
      table: customers,
      test: [0],
      lit: ids.map(at),
      result: { cols: ["id", "name"], rows: ids.map((id) => [id, name(id)]) },
      app: screen(N, 2),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Fetch orders with their dish names in one query, or batch-fetch with ANY and an array.",
    queries: [
      "SELECT o.id, d.name AS dish\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\nORDER BY o.id;",
      "SELECT id, name\nFROM dishes\nWHERE id = ANY (ARRAY[1, 3, 5]);",
    ],
  },
  quiz: [
    {
      q: "A page shows 20 posts, and the code queries each post's author separately. How many queries is that?",
      options: ["21", "20", "1"],
      answer: 0,
      why: "One for the list of posts, plus one per post: N + 1.",
    },
    {
      q: "Why are N+1 queries slow even when each query is fast?",
      options: ["Each query is a separate round trip to the database", "Postgres slows down on repeated queries", "Small queries can't use indexes"],
      answer: 0,
      why: "The time goes on many trips back and forth, not on the work each query does.",
    },
    {
      q: "Which replaces the N per-item queries?",
      options: ["A JOIN, or one query with WHERE id IN (...)", "A bigger LIMIT", "More database connections"],
      answer: 0,
      why: "Either way, all the related rows come back in one trip.",
    },
  ],
};
