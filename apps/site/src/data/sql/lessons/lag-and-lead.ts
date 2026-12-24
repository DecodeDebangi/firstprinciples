/** Lesson 33: LAG and LEAD read a value from the row before or after, in the window's order. */
import type { Cell, SqlLessonData } from "../types";
import { customers, orders } from "../world";
import { and, choose, every, list, scan } from "./build";

const GAPS = "Gaps between orders";
const C = 1;
const T = 5;
const at = (i: number) => orders.rows[i][T] as string;
const id = (i: number) => orders.rows[i][0] as number;
const order = every(orders.rows.length).sort((a, b) => at(a).localeCompare(at(b)));
const SHOW = [0, C, T];
const ms = (s: string) => Date.parse(s.replace(" ", "T").replace(/\+00$/, "Z"));
/** A gap as Postgres writes an interval under a day: HH:MM:SS. */
function interval(from: string, to: string): string {
  const m = (ms(to) - ms(from)) / 60000;
  if (m < 0 || m >= 24 * 60) throw new Error(`gap ${from} → ${to} isn't under a day; write it the way Postgres does`);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(m / 60))}:${p(m % 60)}:00`;
}
const gap = (k: number) => (k === 0 ? null : interval(at(order[k - 1]), at(order[k])));
const hhmm = (i: number) => at(i).slice(11, 16);

const query = "SELECT id, placed_at,\n  LAG(placed_at) OVER (ORDER BY placed_at)\n    AS previous,\n  placed_at - LAG(placed_at) OVER (ORDER BY placed_at)\n    AS gap\nFROM orders\nORDER BY placed_at;";
const cols = ["id", "placed_at", "previous", "gap"];

const walked = scan({
  table: orders, query, order, show: SHOW, pick: [0, T], test: [T], cols,
  decide: (r, i, k) => ({
    pass: true,
    text: k === 0 ? "no row before it: LAG is NULL" : `row before: order ${id(order[k - 1])} at ${hhmm(order[k - 1])}`,
    verdict: k === 0 ? "gap NULL" : `gap ${gap(k)}`,
    out: [r[0], r[T], k === 0 ? null : at(order[k - 1]), gap(k)],
    lit: k === 0 ? [i] : [order[k - 1], i],
  }),
  title: (r, i, c, k) => (k === 0 ? `Order ${r[0]}: nothing before` : `Order ${r[0]}: ${gap(k)}`),
  say: (r, i, c, kept, k) => k === 0
    ? `In placed_at order, order ${r[0]} is first. LAG looks one row back and finds nothing, so previous is NULL, and so is the gap: anything minus NULL is NULL.`
    : `LAG(placed_at) on order ${r[0]} gives the row before it, order ${id(order[k - 1])}, placed at ${hhmm(order[k - 1])}. ${hhmm(i)} minus that is ${gap(k)}.`,
  app: { title: GAPS, state: "waiting" },
});
const all = walked.result;
const widest = all.rows.slice(1).reduce((a, r) => (String(r[3]) > String(a[3]) ? r : a));

/** Each customer's next order, by LEAD over their own orders. */
const byCustomer = every(orders.rows.length).sort((a, b) => (orders.rows[a][C] as number) - (orders.rows[b][C] as number) || at(a).localeCompare(at(b)));
const theirs = (i: number) => byCustomer.filter((j) => orders.rows[j][C] === orders.rows[i][C]);
const next = (i: number): Cell => { const t = theirs(i); const n = t[t.indexOf(i) + 1]; return n === undefined ? null : id(n); };
const leadRows = byCustomer.map((i): Cell[] => [orders.rows[i][C], id(i), next(i)]);
const name = (c: Cell) => customers.rows.find((r) => r[0] === c)?.[1];
const back = leadRows.filter((r) => r[2] !== null);

export const lesson: SqlLessonData = {
  slug: "lag-and-lead",
  title: "LAG and LEAD",
  brief: "LAG(x) gives x from the row before this one, LEAD(x) from the row after, in the order OVER sets. That's how a query compares a row with its neighbour.",
  steps: [
    {
      title: "How long between orders?",
      say: "The kitchen wants to know how long it waits between orders. Each answer needs two rows, this order and the one before. LAG(placed_at) OVER (ORDER BY placed_at) fetches the earlier one's time onto this row.",
      query,
      wire: "to-db",
      table: orders,
      show: SHOW,
      pick: [0, T],
      test: [T],
      lines: [1, 2, 3, 4],
      app: { title: GAPS, state: "waiting" },
    },
    ...walked.steps,
    {
      title: "The longest wait",
      say: `The longest gap is ${widest[3]}, before order ${widest[0]}: the quiet night between the two days. Without LAG you'd join orders to itself and hunt for each order's previous one.`,
      query,
      wire: "to-app",
      table: orders,
      show: SHOW,
      pick: [0, T],
      test: [T],
      done: order,
      result: all,
      app: list(GAPS, all, (r) => `Order ${r[0]}`, (r) => (r[3] === null ? "first order" : `${r[3]} after the one before`)),
    },
    {
      title: "LEAD looks ahead",
      say: `LEAD is the same, one row forward. With PARTITION BY customer_id, it gives each order the same customer's next order, or NULL if they haven't ordered again: ${and(back.map((r) => `${name(r[0])} came back with order ${r[2]}`))}.`,
      query: "SELECT customer_id, id,\n  LEAD(id) OVER (PARTITION BY customer_id\n                 ORDER BY placed_at) AS next_order\nFROM orders\nORDER BY customer_id, placed_at;",
      wire: "to-app",
      table: orders,
      show: SHOW,
      pick: [0, C],
      test: [C, T],
      done: byCustomer,
      lit: byCustomer.filter((i) => theirs(i).length > 1),
      result: { cols: ["customer_id", "id", "next_order"], rows: leadRows },
      app: list("Came back?", { cols: [], rows: leadRows }, (r) => `${name(r[0])} · order ${r[1]}`, (r) => (r[2] === null ? "no next order yet" : `next: order ${r[2]}`)),
      ask: { q: `${name(leadRows[0][0])} ordered twice. What is next_order on their later order?`, ...choose(["NULL", String(leadRows[0][1]), String(leadRows[1][1])], "NULL") },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. LAG takes a step size and a default for when there's no row: LAG(qty, 1, 0).",
    queries: [
      "SELECT id, qty,\n       qty - LAG(qty, 1, 0) OVER (ORDER BY placed_at) AS change\nFROM orders\nORDER BY placed_at;",
      "SELECT id, placed_at,\n       LEAD(placed_at, 2) OVER (ORDER BY placed_at) AS two_later\nFROM orders\nORDER BY placed_at;",
      "SELECT customer_id, id,\n       LAG(dish_id) OVER (PARTITION BY customer_id\n                          ORDER BY placed_at) AS last_dish\nFROM orders\nORDER BY customer_id, placed_at;",
    ],
  },
  quiz: [
    {
      q: "On the first row of the window's order, what does LAG(x) return?",
      options: ["NULL", "x of the same row", "x of the last row"],
      answer: 0,
      why: "There is no row before the first one, so LAG gives NULL, unless you pass a default as its third argument.",
    },
    {
      q: "Which gives the value from the next row?",
      options: ["LEAD", "LAG"],
      answer: 0,
      why: "LEAD looks forward, LAG looks back.",
    },
    {
      q: "With PARTITION BY customer_id, what does LAG(placed_at) on a customer's first order return?",
      options: ["NULL", "The previous order by anyone"],
      answer: 0,
      why: "LAG only looks inside the row's own partition, and that customer has no earlier order.",
    },
  ],
};
