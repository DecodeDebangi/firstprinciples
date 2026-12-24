/** Lesson 30: three ways to number rows in order, and how each treats a tie. */
import type { Cell, SqlLessonData } from "../types";
import { orders } from "../world";
import { and, choose, every, list, scan } from "./build";

const BIG = "Biggest orders";
const Q = 4;
const qty = (i: number) => orders.rows[i][Q] as number;
const id = (i: number) => orders.rows[i][0] as number;
/** Most plates first; equal plates by id, as ROW_NUMBER's tie-break. */
const order = every(orders.rows.length).sort((a, b) => qty(b) - qty(a) || id(a) - id(b));
const rank = (k: number) => order.findIndex((i) => qty(i) === qty(order[k])) + 1;
const dense = (k: number) => new Set(order.slice(0, k + 1).map(qty)).size;
const out = (k: number): Cell[] => [id(order[k]), qty(order[k]), k + 1, rank(k), dense(k)];
const all = order.map((_, k) => out(k));
const cols = ["id", "qty", "row_number", "rank", "dense_rank"];

const query = `SELECT id, qty,
  ROW_NUMBER() OVER (ORDER BY qty DESC, id)
    AS row_number,
  RANK() OVER (ORDER BY qty DESC) AS rank,
  DENSE_RANK() OVER (ORDER BY qty DESC)
    AS dense_rank
FROM orders
ORDER BY qty DESC, id;`;

/** The first place where a tie starts, and the first row after it. */
const tieAt = order.findIndex((i, k) => k > 0 && qty(i) === qty(order[k - 1])) - 1;
const after = order.findIndex((i, k) => k > tieAt && qty(i) !== qty(order[tieAt]));

const scanned = scan({
  table: orders, query, order, show: [0, Q], pick: [0, Q], test: [Q], cols,
  decide: (_, i, k) => {
    const [, , rn, rk, dr] = out(k);
    return { pass: true, text: `qty ${qty(i)}: row ${rn}, rank ${rk}, dense ${dr}`, verdict: `${rn} · ${rk} · ${dr}`, out: out(k), lit: order.filter((j) => qty(j) === qty(i)) };
  },
  title: (_, i, c, k) => `Order ${id(i)}: ${k + 1}, ${rank(k)}, ${dense(k)}`,
  say: (_, i, c, kept, k) => {
    if (k === 0) return `Sorted by qty, biggest first, order ${id(i)} with ${qty(i)} plates comes first. All three say 1.`;
    if (rank(k) === rank(k - 1)) return `Order ${id(i)} also has ${qty(i)} plates: a tie. ROW_NUMBER still moves on to ${k + 1} (ties are split by id), but RANK and DENSE_RANK both stay at ${rank(k)}, ${dense(k)}: tied rows share a rank.`;
    if (k >= 2 && rank(k - 1) === rank(k - 2)) return `Order ${id(i)} has ${qty(i)} plates, the first after the tie. RANK skips to ${rank(k)}: ${k} rows come before it, so it's ${k} + 1. DENSE_RANK takes the next number, ${dense(k)}, with no gap.`;
    if (dense(k) !== k + 1) return `Order ${id(i)}, ${qty(i)} plates: no tie with the row before. ROW_NUMBER and RANK are both ${k + 1}, and DENSE_RANK is ${dense(k)}.`;
    return `Order ${id(i)}, ${qty(i)} plates, fewer than order ${id(order[k - 1])}: no tie, so all three move on together to ${k + 1}.`;
  },
  app: { title: BIG, state: "waiting" },
});
// Predict before the first row after the tie: what RANK does with the gap.
scanned.steps[after].ask = {
  q: `Orders ${and(order.slice(tieAt, after).map(id))} tie at rank ${rank(tieAt)}. What RANK does order ${id(order[after])} get?`,
  ...choose([String(rank(tieAt) + 1), String(after + 1)], String(rank(after))),
};

export const lesson: SqlLessonData = {
  slug: "row-number-rank-dense-rank",
  title: "ROW_NUMBER, RANK, DENSE_RANK",
  brief: "All three number rows in the order OVER (ORDER BY ...) gives. They only disagree on ties: ROW_NUMBER never repeats, RANK repeats and then leaves a gap, DENSE_RANK repeats with no gap.",
  steps: [
    {
      title: "Number the orders by size",
      say: "The kitchen wants its biggest orders, numbered. ORDER BY inside OVER sets the order the numbers follow; it doesn't sort the output, so the query sorts again at the end. Orders with the same qty are where the three functions part ways.",
      query,
      wire: "to-db",
      table: orders,
      show: [0, Q],
      pick: [0, Q],
      test: [Q],
      lines: [1, 2, 3, 4, 5],
      app: { title: BIG, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: "Which one to use",
      say: `Use ROW_NUMBER when every row needs its own number (pages, picking exactly one row). Use RANK for a leaderboard, where two orders tied at ${rank(tieAt)} push the next one to ${rank(after)}. Use DENSE_RANK when you want "the second-biggest size", whatever the ties.`,
      query,
      wire: "to-app",
      table: orders,
      show: [0, Q],
      pick: [0, Q],
      test: [Q],
      done: order,
      result: { cols, rows: all },
      app: list(BIG, { cols: [], rows: all }, (r) => `#${r[3]} · Order ${r[0]}`, (r) => `${r[1]} plates`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Rank something else, or drop id from ROW_NUMBER's ORDER BY: with no tie-break, which tied row comes first is up to Postgres.",
    queries: [
      "SELECT name, price,\n       RANK() OVER (ORDER BY price DESC) AS by_price\nFROM dishes\nORDER BY by_price;",
      "SELECT id, qty,\n       DENSE_RANK() OVER (ORDER BY qty DESC) AS size\nFROM orders\nORDER BY size, id;",
      "SELECT id, placed_at,\n       ROW_NUMBER() OVER (ORDER BY placed_at) AS nth_order\nFROM orders;",
      { sql: "SELECT id, ROW_NUMBER() AS n\nFROM orders;", fails: true, because: "requires an OVER clause" },
    ],
  },
  quiz: [
    {
      q: "Scores 9, 7, 7, 5 in that order. What does RANK give the 5?",
      options: ["3", "4"],
      answer: 1,
      why: "Three rows come before it, so RANK gives 3 + 1 = 4; the tie at 2 leaves 3 unused.",
    },
    {
      q: "Scores 9, 7, 7, 5 in that order. What does DENSE_RANK give the 5?",
      options: ["3", "4"],
      answer: 0,
      why: "DENSE_RANK counts distinct values: 9, 7, then 5 is the third.",
    },
    {
      q: "Which of the three never gives two rows the same number?",
      options: ["ROW_NUMBER", "RANK", "DENSE_RANK"],
      answer: 0,
      why: "ROW_NUMBER numbers rows 1, 2, 3 ... even when they tie; RANK and DENSE_RANK let ties share.",
    },
  ],
};
