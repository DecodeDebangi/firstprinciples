/** Lesson 18: COUNT(*) counts rows; COUNT(column) counts values that aren't NULL. */
import type { SqlLessonData, SqlStep } from "../types";
import { orders } from "../world";
import { ORDER_KEYS, and, choose, every } from "./build";

const SCREEN = "Dispatch";
const query = "SELECT COUNT(*) AS orders,\n       COUNT(rider_id) AS with_rider\nFROM orders;";
const cols = ["orders", "with_rider"];
const R = 3; // rider_id
const waiting = orders.rows.filter((r) => r[R] === null).map((r) => r[0]);

const reads: SqlStep[] = orders.rows.map((r, i) => {
  const seen = orders.rows.slice(0, i + 1);
  const star = seen.length;
  const col = seen.filter((x) => x[R] !== null).length;
  const none = r[R] === null;
  return {
    title: `Order ${r[0]}: ${none ? "no rider" : `rider ${r[R]}`}`,
    say: none
      ? `Order ${r[0]} has rider_id NULL. COUNT(*) counts the row anyway (${star}); COUNT(rider_id) only counts values, and NULL isn't one, so it stays at ${col}.`
      : `Order ${r[0]} has rider ${r[R]}. Both counts go up: ${star} rows, ${col} riders.`,
    query,
    lines: none ? [1] : undefined,
    table: orders,
    show: ORDER_KEYS,
    pick: [R],
    read: i,
    done: every(i),
    check: { text: `COUNT(*) ${star} · COUNT(rider_id) ${col}`, pass: true, verdict: none ? "NULL not counted" : "both +1" },
    draft: true,
    result: { cols, rows: [[star, col]] },
    app: { title: SCREEN, state: "waiting" },
  };
});

const star = orders.rows.length;
const withRider = orders.rows.filter((r) => r[R] !== null).length;
const distinctRiders = new Set(orders.rows.map((r) => r[R]).filter((v) => v !== null)).size;
const totals = { cols, rows: [[star, withRider]] };

export const lesson: SqlLessonData = {
  slug: "count-star-vs-column",
  title: "COUNT(*) vs COUNT(column)",
  brief: "COUNT(*) counts rows. COUNT(rider_id) counts rider ids, and skips the NULLs. The difference is how many orders are still waiting.",
  steps: [
    {
      title: "Two counts",
      say: `The dispatch screen wants the number of orders, and how many already have a rider. COUNT(*) counts rows, whatever is in them. COUNT(rider_id) counts the rows where rider_id has a value.`,
      query,
      wire: "to-db",
      table: orders,
      show: ORDER_KEYS,
      pick: [R],
      app: { title: SCREEN, state: "waiting" },
    },
    ...reads.map((s, i) => (i === 0 ? { ...s, ask: { q: `Orders ${and(waiting)} have no rider. What will COUNT(rider_id) be?`, ...choose([String(withRider), String(star), "0"], String(withRider)) } } : s)),
    {
      title: `${star} orders, ${withRider} with a rider`,
      say: `${star} − ${withRider} = ${star - withRider} orders are waiting, exactly the rows with NULL. Every aggregate skips NULLs the same way: SUM, AVG, MIN and MAX ignore them, and only COUNT(*) counts every row.`,
      query,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [R],
      done: every(orders.rows.length),
      result: totals,
      app: { title: SCREEN, state: "list", items: [{ name: "Orders", sub: String(star) }, { name: "With a rider", sub: String(withRider) }, { name: "Waiting", sub: String(star - withRider) }] },
    },
    {
      title: "COUNT(DISTINCT …)",
      say: `COUNT(DISTINCT rider_id) counts different values: riders 1 and 2 each carried two orders, so ${distinctRiders} riders are busy. NULL is still left out.`,
      query: "SELECT COUNT(DISTINCT rider_id) AS riders_busy\nFROM orders;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [R],
      done: every(orders.rows.length),
      result: { cols: ["riders_busy"], rows: [[distinctRiders]] },
      app: { title: SCREEN, state: "list", items: [{ name: "Riders out", sub: String(distinctRiders) }] },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Count different columns, and compare COUNT(*) with COUNT(column) after a LEFT JOIN, where the missing side is all NULL.",
    queries: [
      "SELECT COUNT(*) - COUNT(rider_id) AS waiting\nFROM orders;",
      "SELECT customers.name,\n       COUNT(*) AS rows,\n       COUNT(orders.id) AS orders\nFROM customers\nLEFT JOIN orders ON orders.customer_id = customers.id\nGROUP BY customers.name;",
      "SELECT AVG(referred_by)\nFROM customers;",
    ],
  },
  quiz: [
    {
      q: "A column holds 4, NULL, 7. What are COUNT(*) and COUNT(column)?",
      options: ["3 and 2", "3 and 3", "2 and 2"],
      answer: 0,
      why: "COUNT(*) counts all 3 rows; COUNT(column) skips the NULL.",
    },
    {
      q: "customers LEFT JOIN orders, grouped by customer. A customer has no orders. What does COUNT(*) give for them?",
      options: ["0", "1"],
      answer: 1,
      why: "LEFT JOIN keeps them as one row (with NULLs), and COUNT(*) counts that row. COUNT(orders.id) gives the right answer, 0.",
    },
    {
      q: "Riders 1, 2, 1, NULL. What is COUNT(DISTINCT rider_id)?",
      options: ["2", "3", "4"],
      answer: 0,
      why: "The different values are 1 and 2; NULL isn't counted.",
    },
  ],
};
