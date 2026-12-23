/** Lesson 17: WHERE filters rows before grouping; HAVING filters buckets after it. */
import type { Cell, SqlLessonData, SqlStep } from "../types";
import { dishes } from "../world";
import { and, choose, every, rupees } from "./build";

const SCREEN = "Kitchens";
const MIN_PRICE = 100;
const MIN_DISHES = 2;
const cols = ["kitchen", "dishes"];
const all = every(dishes.rows.length);

/** [kitchen, count] buckets over the rows that pass `keep`, in the order they were opened. */
function buckets(rows: Cell[][]): Cell[][] {
  const m = new Map<Cell, number>();
  for (const r of rows) m.set(r[2], (m.get(r[2]) ?? 0) + 1);
  return [...m.entries()].map(([k, c]) => [k, c]);
}
const kitchens = (rows: Cell[][]) => ({ title: SCREEN, state: "list" as const, items: rows.map((b) => ({ name: String(b[0]), sub: `${b[1]} ${b[1] === 1 ? "dish" : "dishes"}` })) });

const grouped = buckets(dishes.rows);
const havingOnly = grouped.filter((b) => (b[1] as number) >= MIN_DISHES);
const dropped = grouped.filter((b) => (b[1] as number) < MIN_DISHES);

const bothQuery = `SELECT kitchen, COUNT(*) AS dishes\nFROM dishes\nWHERE price >= ${MIN_PRICE}\nGROUP BY kitchen\nHAVING COUNT(*) >= ${MIN_DISHES};`;
const passing = dishes.rows.filter((r) => (r[3] as number) >= MIN_PRICE);
const whereSkip = dishes.rows.flatMap((r, i) => ((r[3] as number) >= MIN_PRICE ? [] : [i]));
const afterWhere = buckets(passing);
const afterBoth = afterWhere.filter((b) => (b[1] as number) >= MIN_DISHES);
const cheap = dishes.rows.find((r) => (r[3] as number) < MIN_PRICE)!;
const cheapKitchen = grouped.find((b) => b[0] === cheap[2])!;

// WHERE, row by row, filling buckets as it goes.
const reads: SqlStep[] = dishes.rows.map((r, i) => {
  const ok = (r[3] as number) >= MIN_PRICE;
  const now = buckets(dishes.rows.slice(0, i + 1).filter((x) => (x[3] as number) >= MIN_PRICE));
  const mine = now.find((b) => b[0] === r[2]);
  return {
    title: `Row ${i + 1}: ${ok ? "into a bucket" : "left out"}`,
    say: ok
      ? `${r[1]} costs ${rupees(r[3])}, so it passes WHERE and goes into the ${r[2]} bucket (${mine![1]} so far).`
      : `${r[1]} costs ${rupees(r[3])}, under ${MIN_PRICE}, so WHERE drops it before any bucket sees it. It won't be counted for ${r[2]}.`,
    query: bothQuery,
    lines: [2],
    table: dishes,
    pick: [2, 3],
    test: [3],
    read: i,
    done: every(i),
    skip: whereSkip.filter((k) => k < i),
    check: { text: `${r[3]} >= ${MIN_PRICE} is ${ok}`, pass: ok, verdict: ok ? `→ ${r[2]}` : undefined },
    draft: true,
    result: { cols, rows: now },
    app: { title: SCREEN, state: "waiting" },
  };
});

export const lesson: SqlLessonData = {
  slug: "having-vs-where",
  title: "HAVING vs WHERE",
  brief: "WHERE filters rows before they're grouped. HAVING filters whole buckets after, using their counts and totals. Same idea, different moment.",
  steps: [
    {
      title: "First, the buckets",
      say: `The screen wants only kitchens with at least ${MIN_DISHES} dishes. That's a test on a count, and the count doesn't exist until the rows are grouped. So start with the buckets: ${grouped.map((b) => `${b[0]} ${b[1]}`).join(", ")}.`,
      query: "SELECT kitchen, COUNT(*) AS dishes\nFROM dishes\nGROUP BY kitchen;",
      wire: "to-db",
      table: dishes,
      pick: [2],
      test: [2],
      done: all,
      result: { cols, rows: grouped },
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "HAVING tests each bucket",
      say: `HAVING runs after GROUP BY and tests each bucket: ${grouped.map((b) => `${b[0]} has ${b[1]}`).join(", ")}. ${and(dropped.map((b) => b[0]))} ${dropped.length === 1 ? "has" : "have"} fewer than ${MIN_DISHES}, so ${dropped.length === 1 ? "it's" : "they're"} dropped. WHERE COUNT(*) >= ${MIN_DISHES} would be an error: WHERE runs before there are any counts.`,
      query: `SELECT kitchen, COUNT(*) AS dishes\nFROM dishes\nGROUP BY kitchen\nHAVING COUNT(*) >= ${MIN_DISHES};`,
      lines: [3],
      wire: "to-app",
      table: dishes,
      pick: [2],
      test: [2],
      done: all,
      result: { cols, rows: havingOnly },
      app: kitchens(havingOnly),
      ask: { q: `Which kitchen does HAVING COUNT(*) >= ${MIN_DISHES} drop?`, ...choose(grouped.map((b) => String(b[0])), String(dropped[0][0])) },
    },
    {
      title: "Now both",
      say: `New question: kitchens with at least ${MIN_DISHES} dishes costing ${rupees(MIN_PRICE)} or more. The price test is about single dishes, so it goes in WHERE; the count test is about buckets, so it stays in HAVING. Watch WHERE work first.`,
      query: bothQuery,
      lines: [2, 4],
      wire: "to-db",
      table: dishes,
      pick: [2, 3],
      test: [3],
      app: { title: SCREEN, state: "waiting" },
    },
    ...reads,
    {
      title: "HAVING last",
      say: `WHERE left ${passing.length} dishes in ${afterWhere.length} buckets: ${afterWhere.map((b) => `${b[0]} ${b[1]}`).join(", ")}. Now HAVING keeps buckets with at least ${MIN_DISHES}: only ${and(afterBoth.map((b) => b[0]))}. ${cheapKitchen[0]} has ${cheapKitchen[1]} dishes on the menu, but WHERE dropped ${cheap[1]} before anything was counted.`,
      query: bothQuery,
      lines: [4],
      wire: "to-app",
      table: dishes,
      pick: [2, 3],
      test: [3],
      done: all,
      skip: whereSkip,
      result: { cols, rows: afterBoth },
      app: kitchens(afterBoth),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Move tests between WHERE and HAVING. A count or total can only go in HAVING; a test on single rows belongs in WHERE, where it also saves work.",
    queries: [
      "SELECT kitchen, MAX(price) AS top\nFROM dishes\nGROUP BY kitchen\nHAVING MAX(price) > 150;",
      "SELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id\nHAVING COUNT(*) > 1;",
      { sql: "SELECT kitchen, COUNT(*)\nFROM dishes\nWHERE COUNT(*) >= 2\nGROUP BY kitchen;", fails: true, because: "aggregate functions are not allowed in WHERE" },
    ],
  },
  quiz: [
    {
      q: "Which can test COUNT(*)?",
      options: ["HAVING", "WHERE", "Both"],
      answer: 0,
      why: "Counts only exist once rows are grouped, and WHERE runs before grouping. HAVING runs after.",
    },
    {
      q: "You want kitchens whose dishes average over ₹120, counting only veg dishes. Where does veg = true go?",
      options: ["WHERE", "HAVING"],
      answer: 0,
      why: "veg is a fact about single dishes, so WHERE drops the other rows before the averages are worked out. The average test goes in HAVING.",
    },
    {
      q: "In what order do they run?",
      options: ["WHERE, then GROUP BY, then HAVING", "GROUP BY, then WHERE, then HAVING", "HAVING, then WHERE, then GROUP BY"],
      answer: 0,
      why: "Rows are filtered, then grouped into buckets, then the buckets are filtered.",
    },
  ],
};
