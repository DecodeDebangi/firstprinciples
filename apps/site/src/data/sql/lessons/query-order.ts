/** Lesson 21: a query is written SELECT-first but runs FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. */
import type { Cell, SqlLessonData, SqlStep } from "../types";
import { dishes } from "../world";
import { and, choose, every, rupees } from "./build";

const SCREEN = "Kitchen of the day";
const MIN_PRICE = 100;
const MAX_TOP = 150;
const query = [
  "SELECT kitchen, COUNT(*) AS dishes,",
  "       MAX(price) AS top_price",
  "FROM dishes",
  `WHERE price >= ${MIN_PRICE}`,
  "GROUP BY kitchen",
  `HAVING MAX(price) < ${MAX_TOP}`,
  "ORDER BY top_price DESC",
  "LIMIT 1;",
].join("\n");
const L = { select: [0, 1], from: [2], where: [3], group: [4], having: [5], order: [6], limit: [7] };
const all = every(dishes.rows.length);

const kept = dishes.rows.filter((r) => (r[3] as number) >= MIN_PRICE);
const whereSkip = dishes.rows.flatMap((r, i) => ((r[3] as number) >= MIN_PRICE ? [] : [i]));
const groups = [...new Set(kept.map((r) => r[2]))].map((k) => {
  const ps = kept.filter((r) => r[2] === k).map((r) => r[3] as number);
  return [k, ps.length, Math.max(...ps)] as Cell[];
});
const survivors = groups.filter((g) => (g[2] as number) < MAX_TOP);
const gone = groups.filter((g) => (g[2] as number) >= MAX_TOP);
const sorted = [...survivors].sort((a, b) => (b[2] as number) - (a[2] as number));
const winner = sorted.slice(0, 1);
const cols = ["kitchen", "dishes", "top_price"];

const stage = (s: Omit<SqlStep, "query" | "table" | "app"> & Partial<Pick<SqlStep, "app">>): SqlStep => ({ query, table: dishes, app: { title: SCREEN, state: "waiting" }, ...s });

export const lesson: SqlLessonData = {
  slug: "query-order",
  title: "The order a query really runs in",
  brief: "SQL is written starting with SELECT, but the database works through it in a different order. Knowing that order explains which names you can use where.",
  steps: [
    {
      title: "Written top to bottom",
      say: "The app wants one kitchen: among dishes of ₹100 or more, the kitchen whose priciest dish is under ₹150, highest first. The query uses every clause from this chapter. It's written SELECT first, but that's not the order it runs in.",
      query,
      wire: "to-db",
      table: dishes,
      app: { title: SCREEN, state: "waiting" },
    },
    stage({
      title: "1. FROM",
      say: `First FROM: which table to read. Every one of the ${dishes.rows.length} rows of dishes is in play.`,
      lines: L.from,
      pick: [1, 2, 3],
      done: all,
      draft: true,
      result: { cols: ["name", "kitchen", "price"], rows: dishes.rows.map((r) => [r[1], r[2], r[3]]) },
    }),
    stage({
      title: "2. WHERE",
      say: `WHERE drops single rows: ${and(dishes.rows.filter((r) => (r[3] as number) < MIN_PRICE).map((r) => `${r[1]} (${rupees(r[3])})`))} costs under ${rupees(MIN_PRICE)}. ${kept.length} rows go on.`,
      lines: L.where,
      pick: [1, 2, 3],
      test: [3],
      done: all,
      skip: whereSkip,
      draft: true,
      result: { cols: ["name", "kitchen", "price"], rows: kept.map((r) => [r[1], r[2], r[3]]) },
    }),
    stage({
      title: "3. GROUP BY",
      say: `GROUP BY puts the ${kept.length} rows into ${groups.length} kitchen buckets, and the aggregates are worked out per bucket: ${groups.map((g) => `${g[0]} has ${g[1]}, top ${rupees(g[2])}`).join("; ")}.`,
      lines: L.group,
      pick: [2, 3],
      test: [2],
      done: all,
      skip: whereSkip,
      draft: true,
      result: { cols: ["kitchen", "count", "max"], rows: groups },
    }),
    stage({
      title: "4. HAVING",
      say: `HAVING drops whole buckets: ${and(gone.map((g) => `${g[0]}'s top price is ${rupees(g[2])}`))}, not under ${rupees(MAX_TOP)}. ${survivors.length} buckets are left.`,
      lines: L.having,
      pick: [2, 3],
      done: all,
      skip: whereSkip,
      draft: true,
      result: { cols: ["kitchen", "count", "max"], rows: survivors },
      ask: { q: `Which kitchen does HAVING MAX(price) < ${MAX_TOP} drop?`, ...choose(groups.map((g) => String(g[0])), String(gone[0][0])) },
    }),
    stage({
      title: "5. SELECT",
      say: "Only now does SELECT run: it picks the columns and gives them their names, dishes and top_price. That's why WHERE can't use top_price: when WHERE ran, the name didn't exist yet.",
      lines: L.select,
      pick: [2, 3],
      done: all,
      skip: whereSkip,
      draft: true,
      result: { cols, rows: survivors },
    }),
    stage({
      title: "6. ORDER BY",
      say: `ORDER BY runs after SELECT, so it can use the new name top_price. Highest first: ${sorted.map((g) => `${g[0]} (${rupees(g[2])})`).join(", ")}.`,
      lines: L.order,
      pick: [2, 3],
      done: all,
      skip: whereSkip,
      draft: true,
      result: { cols, rows: sorted },
    }),
    stage({
      title: "7. LIMIT",
      say: `Last, LIMIT 1 keeps the first row: ${winner[0][0]}. FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT: whenever a query surprises you, walk through it in this order.`,
      lines: L.limit,
      wire: "to-app",
      pick: [2, 3],
      done: all,
      skip: whereSkip,
      result: { cols, rows: winner },
      app: { title: SCREEN, state: "list", items: winner.map((g) => ({ name: String(g[0]), sub: `top ${rupees(g[2])}` })) },
    }),
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Use the name top_price in ORDER BY (fine, it runs after SELECT), then in WHERE (an error: WHERE runs first).",
    queries: [
      "SELECT kitchen, MAX(price) AS top_price\nFROM dishes\nGROUP BY kitchen\nORDER BY top_price;",
      "SELECT name, price * 2 AS doubled\nFROM dishes\nORDER BY doubled DESC\nLIMIT 2;",
      { sql: "SELECT name, price * 2 AS doubled\nFROM dishes\nWHERE doubled > 200;", fails: true, because: "does not exist" },
    ],
  },
  quiz: [
    {
      q: "Which runs first?",
      options: ["WHERE", "SELECT", "ORDER BY"],
      answer: 0,
      why: "The order is FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.",
    },
    {
      q: "SELECT price * 2 AS doubled … WHERE doubled > 200 fails. Why?",
      options: ["WHERE runs before SELECT names the column", "You can't multiply in SELECT", "doubled is a reserved word"],
      answer: 0,
      why: "When WHERE runs, the name doubled doesn't exist yet. Repeat the expression (WHERE price * 2 > 200) instead.",
    },
    {
      q: "Can ORDER BY use a name made in SELECT?",
      options: ["Yes, it runs after SELECT", "No, never"],
      answer: 0,
      why: "ORDER BY is one of the last steps, so the names SELECT gave are ready.",
    },
  ],
};
