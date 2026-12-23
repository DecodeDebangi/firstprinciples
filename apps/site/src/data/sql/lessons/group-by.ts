/** Lesson 16: GROUP BY sorts rows into buckets and runs the aggregates once per bucket. */
import type { Cell, SqlLessonData, SqlStep } from "../types";
import { dishes } from "../world";
import { choose, every, rupees } from "./build";

const SCREEN = "Kitchens";
const query = "SELECT kitchen,\n       COUNT(*) AS dishes,\n       MIN(price) AS cheapest\nFROM dishes\nGROUP BY kitchen;";
const cols = ["kitchen", "dishes", "cheapest"];

/** Buckets after the first `n` rows, in the order they were opened: [kitchen, count, min]. */
function buckets(n: number): Cell[][] {
  const m = new Map<Cell, [number, number]>();
  for (const r of dishes.rows.slice(0, n)) {
    const b = m.get(r[2]);
    m.set(r[2], b ? [b[0] + 1, Math.min(b[1], r[3] as number)] : [1, r[3] as number]);
  }
  return [...m.entries()].map(([k, [c, p]]) => [k, c, p]);
}

const reads: SqlStep[] = dishes.rows.map((r, i) => {
  const before = buckets(i);
  const now = buckets(i + 1);
  const isNew = !before.some((b) => b[0] === r[2]);
  const mine = now.find((b) => b[0] === r[2])!;
  const k = now.indexOf(mine);
  return {
    title: `Row ${i + 1}: ${r[2]}`,
    say: isNew
      ? `${r[1]} is from ${r[2]}, which has no bucket yet, so the database opens one: 1 dish, cheapest ${rupees(r[3])}.`
      : `${r[1]} goes into the ${r[2]} bucket, which now holds ${mine[1]} dishes.${(r[3] as number) === mine[2] && (r[3] as number) < (before.find((b) => b[0] === r[2])![2] as number) ? ` ${rupees(r[3])} is its new cheapest.` : ` Its cheapest stays ${rupees(mine[2])}.`}`,
    query,
    table: dishes,
    pick: [2, 3],
    test: [2],
    read: i,
    done: every(i),
    check: { text: `kitchen = '${r[2]}'`, pass: true, verdict: isNew ? "new bucket" : `bucket ${k + 1}` },
    draft: true,
    result: { cols, rows: now, fresh: isNew ? now.length - 1 : undefined },
    app: { title: SCREEN, state: "waiting" },
  };
});

const final = buckets(dishes.rows.length);
const vegGroups = [true, false].map((v) => {
  const ps = dishes.rows.filter((r) => r[4] === v).map((r) => r[3] as number);
  return [v, ps.length, String(Math.round(ps.reduce((a, b) => a + b, 0) / ps.length))] as Cell[];
});

export const lesson: SqlLessonData = {
  slug: "group-by",
  title: "GROUP BY as buckets",
  brief: "One total for the whole table is rarely enough. GROUP BY drops each row into a bucket by a column's value, then works out the aggregates once per bucket.",
  steps: [
    {
      title: "A count per kitchen",
      say: "The kitchens screen wants each kitchen with how many dishes it cooks and its cheapest price. GROUP BY kitchen makes one bucket for each different kitchen; COUNT and MIN then run inside each bucket instead of over the whole table.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [2, 3],
      test: [2],
      app: { title: SCREEN, state: "waiting" },
    },
    ...reads,
    {
      title: `${final.length} buckets, ${final.length} rows`,
      say: `Each bucket becomes one result row: ${final.map((b) => `${b[0]} (${b[1]})`).join(", ")}. ${dishes.rows.length} rows in, ${final.length} rows out. As with DISTINCT, the buckets come back in no promised order unless you add ORDER BY.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [2, 3],
      test: [2],
      done: every(dishes.rows.length),
      result: { cols, rows: final },
      app: { title: SCREEN, state: "list", items: final.map((b) => ({ name: String(b[0]), sub: `${b[1]} · from ${rupees(b[2])}` })) },
      ask: { q: "How many rows does the result have?", ...choose(["1", String(final.length), String(dishes.rows.length)], String(final.length)) },
    },
    {
      title: "Grouped or aggregated",
      say: `Any column can be the bucket. GROUP BY veg makes ${vegGroups.length} buckets, true and false. Every column in SELECT must either be the one you grouped by or sit inside an aggregate: a bucket of 3 dishes has no single name to show, so SELECT name here would fail.`,
      query: "SELECT veg,\n       COUNT(*) AS dishes,\n       ROUND(AVG(price)) AS avg_price\nFROM dishes\nGROUP BY veg;",
      wire: "to-app",
      table: dishes,
      pick: [3, 4],
      test: [4],
      done: every(dishes.rows.length),
      result: { cols: ["veg", "dishes", "avg_price"], rows: vegGroups },
      app: { title: "Veg or not", state: "table", table: { cols: ["veg", "dishes", "avg_price"], rows: vegGroups } },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Group the dishes, or the orders (by customer, by dish), add ORDER BY to sort the buckets, and see what happens when SELECT asks for a column that isn't grouped.",
    queries: [
      "SELECT kitchen, COUNT(*) AS dishes\nFROM dishes\nGROUP BY kitchen\nORDER BY dishes DESC;",
      "SELECT customer_id, COUNT(*) AS orders,\n       SUM(qty) AS plates\nFROM orders\nGROUP BY customer_id;",
      "SELECT kitchen, veg, COUNT(*)\nFROM dishes\nGROUP BY kitchen, veg;",
      { sql: "SELECT kitchen, name\nFROM dishes\nGROUP BY kitchen;", fails: true, because: "must appear in the GROUP BY clause" },
    ],
  },
  quiz: [
    {
      q: "dishes has 5 rows from 3 kitchens. How many rows does SELECT kitchen, COUNT(*) … GROUP BY kitchen return?",
      options: ["1", "3", "5"],
      answer: 1,
      why: "One row per bucket, and there's one bucket per kitchen.",
    },
    {
      q: "Why does SELECT kitchen, name … GROUP BY kitchen fail?",
      options: ["A bucket holds several dishes, so there's no single name to show", "name is a reserved word", "GROUP BY needs ORDER BY"],
      answer: 0,
      why: "Each result row stands for a whole bucket. A column must be grouped, or folded into one value by an aggregate.",
    },
    {
      q: "In a GROUP BY query, where does COUNT(*) count?",
      options: ["Across the whole table", "Inside each bucket separately"],
      answer: 1,
      why: "With GROUP BY, every aggregate is worked out once per bucket.",
    },
  ],
};
