/** Lesson 32: ORDER BY inside OVER turns SUM into a running total, and ties share one. */
import type { Cell, SqlLessonData } from "../types";
import { orders } from "../world";
import { and, choose, every, list, scan } from "./build";

const DAY = "Plates so far";
const Q = 4;
const T = 5;
const D = 2;
const qty = (i: number) => orders.rows[i][Q] as number;
const at = (i: number) => orders.rows[i][T] as string;
const day = (i: number) => at(i).slice(0, 10);
const order = every(orders.rows.length).sort((a, b) => at(a).localeCompare(at(b)));
const upTo = (k: number, keep: (i: number) => boolean = () => true) => order.slice(0, k + 1).filter(keep).reduce((a, i) => a + qty(i), 0);
const SHOW = [0, Q, T];

const query = "SELECT id, qty, placed_at,\n  SUM(qty) OVER (ORDER BY placed_at)\n    AS plates_so_far\nFROM orders\nORDER BY placed_at;";

const running = scan({
  table: orders, query, order, show: SHOW, pick: SHOW, test: [Q, T], cols: ["id", "qty", "placed_at", "plates_so_far"],
  decide: (r, i, k) => ({ pass: true, text: k === 0 ? `the first row: ${upTo(k)}` : `${order.slice(0, k + 1).map(qty).join(" + ")} = ${upTo(k)}`, verdict: `so far ${upTo(k)}`, out: [r[0], r[Q], r[T], upTo(k)], lit: order.slice(0, k + 1) }),
  title: (r, i, c, k) => `Order ${r[0]}: ${upTo(k)}`,
  say: (r, i, c, kept, k) => k === 0
    ? `With ORDER BY placed_at inside OVER, a row's window is every row from the first up to itself. Order ${r[0]} is the earliest, so its window is just itself: ${qty(i)} plates.`
    : `Order ${r[0]} adds ${qty(i)} to the ${upTo(k - 1)} before it: ${upTo(k)} plates so far. The window grew by one row.`,
  app: { title: DAY, state: "waiting" },
});

const perDay = order.map((i, k): Cell[] => [orders.rows[i][0], qty(i), day(i), upTo(k, (j) => day(j) === day(i))]);
const days = [...new Set(order.map(day))];
const firstOfDay2 = order.findIndex((i) => day(i) === days[1]);

/** Ties: by dish, orders of the same dish share one running total. */
const byDish = every(orders.rows.length).sort((a, b) => (orders.rows[a][D] as number) - (orders.rows[b][D] as number) || (orders.rows[a][0] as number) - (orders.rows[b][0] as number));
const dish = (i: number) => orders.rows[i][D] as number;
const peerTotal = (k: number) => byDish.filter((j) => dish(j) <= dish(byDish[k])).reduce((a, j) => a + qty(j), 0);
const rowTotal = (k: number) => byDish.slice(0, k + 1).reduce((a, j) => a + qty(j), 0);
const tied = byDish.filter((i) => byDish.filter((j) => dish(j) === dish(i)).length > 1);
const tiedDish = dish(tied[0]);
const peerRows = byDish.map((i, k): Cell[] => [orders.rows[i][0], dish(i), qty(i), peerTotal(k)]);
const rowRows = byDish.map((i, k): Cell[] => [orders.rows[i][0], dish(i), qty(i), rowTotal(k)]);

export const lesson: SqlLessonData = {
  slug: "running-totals",
  title: "Running totals",
  brief: "Add ORDER BY inside OVER and SUM stops being one total: each row's window runs from the first row up to itself, so the sum grows as you go down.",
  steps: [
    {
      title: "Plates through the day",
      say: "The kitchen wants a running count of plates as orders come in. Put ORDER BY placed_at inside OVER: each row's window now starts at the earliest order and stops at the row itself.",
      query,
      wire: "to-db",
      table: orders,
      show: SHOW,
      pick: SHOW,
      test: [Q, T],
      lines: [1, 2],
      app: { title: DAY, state: "waiting" },
    },
    ...running.steps,
    {
      title: "Start again each day",
      say: `Add PARTITION BY to restart the count. Cast placed_at to a date and each day gets its own running total: ${days[0]} ends at ${perDay[firstOfDay2 - 1][3]}, then ${days[1]} starts again at ${perDay[firstOfDay2][3]}. (These are UTC dates, as the dates lesson explained.)`,
      query: "SELECT id, qty, placed_at::date AS day,\n  SUM(qty) OVER (PARTITION BY placed_at::date\n                 ORDER BY placed_at)\n    AS plates_today\nFROM orders\nORDER BY placed_at;",
      wire: "to-app",
      table: orders,
      show: SHOW,
      pick: SHOW,
      test: [Q, T],
      done: order,
      lit: order.slice(firstOfDay2),
      result: { cols: ["id", "qty", "day", "plates_today"], rows: perDay },
      app: list(DAY, { cols: [], rows: perDay }, (r) => `Order ${r[0]}`, (r) => `${r[2]} · ${r[3]} plates today`),
      ask: { q: `On ${days[0]} the count reached ${perDay[firstOfDay2 - 1][3]}. What is plates_today for the first order on ${days[1]}?`, ...choose([String(qty(order[firstOfDay2])), String((perDay[firstOfDay2 - 1][3] as number) + qty(order[firstOfDay2]))], String(qty(order[firstOfDay2]))) },
    },
    {
      title: "Ties share a total",
      say: `Order by dish_id instead and two orders are for dish ${tiedDish}. Rows that tie on the ORDER BY are peers, and by default a window runs up to the current row and all its peers. So both dish ${tiedDish} orders get ${peerTotal(0)}, not ${rowTotal(0)} then ${rowTotal(1)}.`,
      query: "SELECT id, dish_id, qty,\n       SUM(qty) OVER (ORDER BY dish_id) AS so_far\nFROM orders\nORDER BY dish_id, id;",
      wire: "to-app",
      table: orders,
      show: [0, D, Q],
      pick: [0, D, Q],
      test: [D, Q],
      done: byDish,
      lit: tied,
      result: { cols: ["id", "dish_id", "qty", "so_far"], rows: peerRows },
      app: list(DAY, { cols: [], rows: peerRows }, (r) => `Order ${r[0]} · dish ${r[1]}`, (r) => `${r[3]} plates so far`),
    },
    {
      title: "ROWS: one row at a time",
      say: `To add one row at a time, say so: ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW counts rows, not peers, and adding id to the ORDER BY fixes which tied row goes first. Now dish ${tiedDish}'s orders read ${rowTotal(0)}, then ${rowTotal(1)}.`,
      query: "SELECT id, dish_id, qty,\n       SUM(qty) OVER (ORDER BY dish_id, id\n                      ROWS BETWEEN UNBOUNDED PRECEDING\n                           AND CURRENT ROW) AS so_far\nFROM orders\nORDER BY dish_id, id;",
      wire: "to-app",
      table: orders,
      show: [0, D, Q],
      pick: [0, D, Q],
      test: [D, Q],
      done: byDish,
      lit: tied,
      lines: [1, 2, 3],
      result: { cols: ["id", "dish_id", "qty", "so_far"], rows: rowRows },
      app: list(DAY, { cols: [], rows: rowRows }, (r) => `Order ${r[0]} · dish ${r[1]}`, (r) => `${r[3]} plates so far`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. A running total per customer, a moving sum over the last two orders, or a running count.",
    queries: [
      "SELECT customer_id, id, qty,\n       SUM(qty) OVER (PARTITION BY customer_id\n                      ORDER BY placed_at) AS their_plates\nFROM orders\nORDER BY customer_id, placed_at;",
      "SELECT id, qty,\n       SUM(qty) OVER (ORDER BY placed_at\n                      ROWS BETWEEN 1 PRECEDING\n                           AND CURRENT ROW) AS last_two\nFROM orders\nORDER BY placed_at;",
      "SELECT id, placed_at,\n       COUNT(*) OVER (ORDER BY placed_at) AS orders_so_far\nFROM orders\nORDER BY placed_at;",
    ],
  },
  quiz: [
    {
      q: "What changes when you add ORDER BY placed_at inside SUM(qty) OVER ()?",
      options: ["Each row sums only the rows up to itself, a running total", "The output is sorted, but every row still gets the same total", "Nothing"],
      answer: 0,
      why: "With ORDER BY, the default window runs from the first row up to the current row (and its ties).",
    },
    {
      q: "Two rows tie on the window's ORDER BY. With the default window, what running totals do they get?",
      options: ["The same total, including both rows", "Different totals, one row at a time"],
      answer: 0,
      why: "Tied rows are peers, and the default window includes all of the current row's peers.",
    },
    {
      q: "How do you make a running total restart for each customer?",
      options: ["PARTITION BY customer_id inside OVER", "GROUP BY customer_id", "ORDER BY customer_id at the end"],
      answer: 0,
      why: "Each partition gets its own window, so each customer's total starts from their first order.",
    },
  ],
};
