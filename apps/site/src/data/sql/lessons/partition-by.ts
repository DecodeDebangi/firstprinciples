/** Lesson 29: PARTITION BY splits the window into one per group, so each row sees only its own group. */
import type { Cell, SqlLessonData } from "../types";
import { dishes } from "../world";
import { and, choose, every, list, rupees, scan } from "./build";

const MENU = "Kitchens";
const K = 2;
const P = 3;
const kitchens = [...new Set(dishes.rows.map((r) => r[K] as string))];
const same = (k: Cell) => dishes.rows.flatMap((r, i) => (r[K] === k ? [i] : []));
const sum = (k: Cell) => same(k).reduce((a, i) => a + (dishes.rows[i][P] as number), 0);
const min = (k: Cell) => Math.min(...same(k).map((i) => dishes.rows[i][P] as number));
const query = "SELECT name, kitchen, price,\n  SUM(price) OVER (PARTITION BY kitchen)\n    AS kitchen_total\nFROM dishes;";

const scanned = scan({
  table: dishes, query, pick: [1, 2, 3], test: [2, 3], cols: ["name", "kitchen", "price", "kitchen_total"],
  decide: (r) => {
    const mates = same(r[K]);
    return { pass: true, text: `window: the ${mates.length} ${r[K]} row${mates.length > 1 ? "s" : ""}, SUM = ${sum(r[K])}`, verdict: `kitchen_total ${sum(r[K])}`, out: [r[1], r[K], r[P], sum(r[K])], lit: mates };
  },
  title: (r) => `${r[1]}`,
  say: (r, i) => {
    const mates = same(r[K]);
    const names = mates.map((j) => dishes.rows[j][1]);
    if (mates.length === 1) return `${r[1]} is the only dish from ${r[K]}, so its window holds just itself: kitchen_total is ${sum(r[K])}, its own price.`;
    return mates[0] === i
      ? `${r[1]} is from ${r[K]}. PARTITION BY kitchen means its window is only the ${r[K]} rows: ${and(names)}. Their prices add up to ${sum(r[K])}.`
      : `${r[1]} is also from ${r[K]}, so it sees the same window as ${dishes.rows[mates[0]][1]} and gets the same ${sum(r[K])}.`;
  },
  app: { title: MENU, state: "waiting" },
});

const grouped: Cell[][] = kitchens.map((k) => [k, sum(k)]);
const gaps: Cell[][] = dishes.rows.map((r) => [r[1], r[K], r[P], (r[P] as number) - min(r[K])]);
const spice = kitchens[1];

export const lesson: SqlLessonData = {
  slug: "partition-by",
  title: "PARTITION BY",
  brief: "OVER (PARTITION BY kitchen) gives each row a window of just the rows that share its kitchen. It's GROUP BY's buckets, without folding the rows into one.",
  steps: [
    {
      title: "GROUP BY gives one row a kitchen",
      say: `GROUP BY kitchen sums each kitchen's prices: ${and(grouped.map((g) => `${g[0]} ${g[1]}`))}. ${kitchens.length} kitchens, ${kitchens.length} rows. But the dishes are gone again.`,
      query: "SELECT kitchen, SUM(price) AS kitchen_total\nFROM dishes\nGROUP BY kitchen;",
      wire: "to-app",
      table: dishes,
      pick: [2, 3],
      test: [2],
      done: every(dishes.rows.length),
      result: { cols: ["kitchen", "kitchen_total"], rows: grouped },
      app: list(MENU, { cols: [], rows: grouped }, (r) => String(r[0]), (r) => rupees(r[1])),
    },
    {
      title: "Same buckets, inside OVER",
      say: "Put PARTITION BY kitchen inside OVER instead. Each row is still kept, but its window is cut down to the rows in its own kitchen.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      app: { title: MENU, state: "waiting" },
      ask: { q: `What kitchen_total will ${dishes.rows[0][1]} (${dishes.rows[0][K]}) get?`, ...choose([String(dishes.rows[0][P]), String(sum(dishes.rows[0][K])), String(dishes.rows.reduce((a, r) => a + (r[P] as number), 0))], String(sum(dishes.rows[0][K]))) },
    },
    ...scanned.steps,
    {
      title: "How far above the cheapest",
      say: `Any aggregate works in a window. price − MIN(price) over the kitchen says how much dearer each dish is than its kitchen's cheapest: in ${spice}, ${gaps.filter((g) => g[1] === spice).map((g) => `${g[0]} is ${g[3]} more`).join(" and ")}.`,
      query: "SELECT name, kitchen, price,\n  price - MIN(price) OVER (PARTITION BY kitchen)\n    AS above_cheapest\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [1, 2, 3],
      test: [2, 3],
      done: every(dishes.rows.length),
      result: { cols: ["name", "kitchen", "price", "above_cheapest"], rows: gaps },
      app: list(MENU, { cols: [], rows: gaps }, (r) => String(r[0]), (r) => (r[3] === 0 ? `cheapest at ${r[1]}` : `${rupees(r[3])} above the cheapest`)),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Partition by another column, or put two windows in one query.",
    queries: [
      "SELECT name, veg, price,\n       AVG(price) OVER (PARTITION BY veg) AS avg_for_its_kind\nFROM dishes;",
      "SELECT name, kitchen,\n       COUNT(*) OVER (PARTITION BY kitchen) AS in_kitchen,\n       COUNT(*) OVER () AS on_menu\nFROM dishes;",
      "SELECT customer_id, id, qty,\n       SUM(qty) OVER (PARTITION BY customer_id) AS their_plates\nFROM orders;",
    ],
  },
  quiz: [
    {
      q: "dishes has 5 rows in 3 kitchens. How many rows does SELECT name, SUM(price) OVER (PARTITION BY kitchen) FROM dishes return?",
      options: ["3", "5"],
      answer: 1,
      why: "PARTITION BY only narrows each row's window; every row is still returned.",
    },
    {
      q: "Which rows are in a row's window with OVER (PARTITION BY kitchen)?",
      options: ["Rows with the same kitchen as it", "Every row", "Only rows above it"],
      answer: 0,
      why: "Each partition is one kitchen, and a row only sees its own partition.",
    },
    {
      q: "A kitchen has a single dish. What is that dish's SUM(price) OVER (PARTITION BY kitchen)?",
      options: ["Its own price", "NULL", "The whole menu's total"],
      answer: 0,
      why: "Its window holds only itself, so the sum is its own price.",
    },
  ],
};
