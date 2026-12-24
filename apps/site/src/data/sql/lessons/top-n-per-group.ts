/** Lesson 31: number the rows inside each group, then keep the first N of each. */
import type { Cell, SqlLessonData } from "../types";
import { dishes } from "../world";
import { and, choose, every, list, rupees, scan } from "./build";

const TOP = "Top dish per kitchen";
const K = 2;
const P = 3;
const price = (i: number) => dishes.rows[i][P] as number;
const kitchen = (i: number) => dishes.rows[i][K] as string;
/** Grouped by kitchen (in order of first appearance), dearest first inside each. */
const kitchens = [...new Set(dishes.rows.map((r) => r[K] as string))];
const order = kitchens.flatMap((k) => every(dishes.rows.length).filter((i) => kitchen(i) === k).sort((a, b) => price(b) - price(a)));
const rn = (i: number) => order.filter((j) => kitchen(j) === kitchen(i)).indexOf(i) + 1;

const ranked = `SELECT name, kitchen, price,
       ROW_NUMBER() OVER (PARTITION BY kitchen
                          ORDER BY price DESC) AS rn
FROM dishes`;
const query = `WITH ranked AS (
  ${ranked.replaceAll("\n", "\n  ")}
)
SELECT name, kitchen, price
FROM ranked
WHERE rn = 1;`;

const numbered = scan({
  table: dishes, query: `${ranked};`, order, pick: [1, 2, 3], test: [2, 3], cols: ["name", "kitchen", "price", "rn"],
  decide: (r, i) => ({ pass: true, text: `${kitchen(i)}, ${rupees(price(i))}: number ${rn(i)} in its kitchen`, verdict: `rn ${rn(i)}`, out: [r[1], r[K], r[P], rn(i)], lit: order.filter((j) => kitchen(j) === kitchen(i)) }),
  title: (r, i) => `${r[1]}: rn ${rn(i)}`,
  say: (r, i) => {
    const mates = order.filter((j) => kitchen(j) === kitchen(i));
    if (mates.length === 1) return `${r[K]} has only ${r[1]}, so it is number 1 there.`;
    return rn(i) === 1
      ? `Each kitchen is numbered on its own, dearest first. In ${r[K]}, ${r[1]} at ${rupees(price(i))} is the dearest: number 1.`
      : `${r[1]} at ${rupees(price(i))} comes after ${dishes.rows[mates[rn(i) - 2]][1]} in ${r[K]}: number ${rn(i)}. The count starts again at 1 in every kitchen.`;
  },
  app: { title: TOP, state: "waiting" },
});

const kept = scan({
  table: dishes, query, order, pick: [1, 2, 3], test: [2, 3], cols: ["name", "kitchen", "price"],
  decide: (r, i) => ({ pass: rn(i) === 1, text: `rn = ${rn(i)}`, verdict: rn(i) === 1 ? "kept" : "left out" }),
  title: (r, i) => `${r[1]}: rn ${rn(i)}`,
  say: (r, i, c) => (c.pass
    ? `${r[1]} has rn 1, the dearest in ${r[K]}: kept.`
    : `${r[1]} has rn ${rn(i)}: not the top of ${r[K]}, so WHERE rn = 1 leaves it out.`),
  app: { title: TOP, state: "waiting" },
});
const tops = kept.result;
const two = order.filter((i) => rn(i) <= 2).map((i): Cell[] => [dishes.rows[i][1], kitchen(i), price(i)]);

export const lesson: SqlLessonData = {
  slug: "top-n-per-group",
  title: "Top N per group",
  brief: "To get the top one (or top N) rows of each group, number the rows inside each group with ROW_NUMBER, then keep the ones numbered 1 to N. The keeping has to happen in an outer query.",
  steps: [
    {
      title: "Number inside each kitchen",
      say: "The app shows each kitchen's dearest dish. MAX(price) with GROUP BY gives the price, but not which dish it is. Instead, number the dishes inside each kitchen: PARTITION BY kitchen starts a new count per kitchen, ORDER BY price DESC puts the dearest first.",
      query: `${ranked};`,
      wire: "to-db",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      lines: [1, 2],
      app: { title: TOP, state: "waiting" },
    },
    ...numbered.steps,
    {
      title: "WHERE can't see rn",
      say: "Now keep rn = 1. Writing WHERE rn = 1 in the same query fails: WHERE runs before window functions are worked out, so rn doesn't exist yet. Wrap the numbering in a CTE (or a subquery) and filter outside it.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      lines: [6, 7, 8],
      app: { title: TOP, state: "waiting" },
      ask: { q: `${dishes.rows[order[1]][1]} is number ${rn(order[1])} in ${kitchen(order[1])}. Does WHERE rn = 1 keep it?`, ...choose(["Yes", "No"], "No") },
    },
    ...kept.steps,
    {
      title: `One dish per kitchen`,
      say: `${tops.rows.length} kitchens, ${tops.rows.length} dishes: ${and(tops.rows.map((r) => `${r[0]} (${r[1]})`))}. Change rn = 1 to rn <= 2 and it's the top two of each.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      done: order,
      skip: kept.skip,
      result: tops,
      app: list(TOP, tops, (r) => String(r[0]), (r) => `${r[1]} · ${rupees(r[2])}`),
    },
    {
      title: "Top two per kitchen",
      say: `With rn <= 2, ${and(kitchens.map((k) => `${k} keeps ${Math.min(2, order.filter((i) => kitchen(i) === k).length)}`))}. A kitchen with fewer than N dishes just keeps what it has.`,
      query: query.replace("WHERE rn = 1", "WHERE rn <= 2"),
      wire: "to-app",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      done: order,
      result: { cols: ["name", "kitchen", "price"], rows: two },
      app: list("Top two per kitchen", { cols: [], rows: two }, (r) => String(r[0]), (r) => `${r[1]} · ${rupees(r[2])}`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. The same shape finds each customer's latest order. Try the version that filters in WHERE too, to see the error.",
    queries: [
      "WITH ranked AS (\n  SELECT customer_id, id, placed_at,\n         ROW_NUMBER() OVER (PARTITION BY customer_id\n                            ORDER BY placed_at DESC) AS rn\n  FROM orders\n)\nSELECT customer_id, id, placed_at\nFROM ranked\nWHERE rn = 1;",
      "SELECT name, kitchen, price\nFROM (\n  SELECT *, RANK() OVER (PARTITION BY kitchen\n                         ORDER BY price) AS r\n  FROM dishes\n) AS cheap\nWHERE r = 1;",
      { sql: "SELECT name, kitchen,\n  ROW_NUMBER() OVER (PARTITION BY kitchen ORDER BY price DESC) AS rn\nFROM dishes\nWHERE rn = 1;", fails: true, because: "does not exist" },
    ],
  },
  quiz: [
    {
      q: "Why can't you write WHERE rn = 1 in the same query that works out rn with ROW_NUMBER?",
      options: ["WHERE runs before window functions, so rn doesn't exist yet", "rn is a reserved word", "WHERE can't compare numbers"],
      answer: 0,
      why: "Window functions are worked out after WHERE, GROUP BY and HAVING, so filter on them in an outer query.",
    },
    {
      q: "Two dishes in one kitchen share the top price. Which function keeps both with = 1?",
      options: ["ROW_NUMBER", "RANK"],
      answer: 1,
      why: "RANK gives tied rows the same number, so both are 1; ROW_NUMBER gives one of them 2.",
    },
    {
      q: "In ROW_NUMBER() OVER (PARTITION BY kitchen ORDER BY price DESC), what does PARTITION BY kitchen do?",
      options: ["Starts the count again at 1 for every kitchen", "Sorts the output by kitchen", "Keeps one row per kitchen"],
      answer: 0,
      why: "Each kitchen is its own window, so each gets its own 1, 2, 3 ...",
    },
  ],
};
