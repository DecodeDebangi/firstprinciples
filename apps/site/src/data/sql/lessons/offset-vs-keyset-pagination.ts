/** Lesson 46: OFFSET pages slip when rows arrive and get slower the deeper you go; keyset pages start after the last row seen. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { LOG_ROWS, logRows, orders } from "../world";
import { and, choose, EXPLAIN_RUN, plan } from "./build";

const APP = "Order history";
const T = 5;
const SHOW = [0, 1, T];
const PAGE = 3;
const newest = (t: SqlTable) => [...t.rows].sort((a, b) => String(b[T]).localeCompare(String(a[T])));
const page = (t: SqlTable, skip: number): Cell[][] => newest(t).slice(skip, skip + PAGE).map((r) => [r[0], r[T]]);
const NEW: Cell[] = [7, 3, 2, null, 1, "2026-12-22 08:00:00+00"];
const more: SqlTable = { ...orders, rows: [...orders.rows, NEW] };
const p1 = page(orders, 0);
const p2 = page(orders, PAGE);
const p2late = page(more, PAGE);
const repeat = p2late.filter((r) => p1.some((q) => q[0] === r[0])).map((r) => r[0]);
const lastSeen = p1[p1.length - 1][1] as string;
const keyset: Cell[][] = newest(more).filter((r) => String(r[T]) < lastSeen).slice(0, PAGE).map((r) => [r[0], r[T]]);
const rowsOf = (t: SqlTable, ps: Cell[][]) => ps.map((p) => t.rows.findIndex((r) => r[0] === p[0]));
const screen = (rows: Cell[][], note: string) => ({ title: APP, state: "list" as const, items: rows.map((r) => ({ name: `Order ${r[0]}`, sub: String(r[1]) })), note });
const offsetQ = (skip: number) => `SELECT id, placed_at\nFROM orders\nORDER BY placed_at DESC\nLIMIT ${PAGE} OFFSET ${skip};`;
const keysetQ = `SELECT id, placed_at\nFROM orders\nWHERE placed_at < '${lastSeen}'\nORDER BY placed_at DESC\nLIMIT ${PAGE};`;
const DEEP = LOG_ROWS - 10;
const peek = logRows(3);
const n = (x: number) => x.toLocaleString("en-US");

export const lesson: SqlLessonData = {
  slug: "offset-vs-keyset-pagination",
  title: "Offset vs keyset pagination",
  brief: "LIMIT with OFFSET pages through results by skipping rows, so pages slip when new rows arrive and deep pages are slow. Keyset pagination asks for the rows after the last one shown instead.",
  steps: [
    {
      title: "Page 1",
      say: `Order history shows ${PAGE} orders a page, newest first. Page 1 is LIMIT ${PAGE}: orders ${and(p1.map((r) => r[0]))}.`,
      query: offsetQ(0),
      wire: "to-app",
      table: orders,
      show: SHOW,
      test: [T],
      lit: rowsOf(orders, p1),
      result: { cols: ["id", "placed_at"], rows: p1 },
      app: screen(p1, "Page 1"),
    },
    {
      title: "A new order arrives",
      say: `While someone reads page 1, order ${NEW[0]} comes in. It's the newest, so it goes to the top of the list.`,
      query: `INSERT INTO orders\nVALUES (7, 3, 2, NULL, 1,\n        '${NEW[5]}');`,
      wire: "to-db",
      table: more,
      show: SHOW,
      lit: [more.rows.length - 1],
      app: screen(p1, "Page 1"),
    },
    {
      title: "Page 2 repeats an order",
      say: `They tap Next: OFFSET ${PAGE} skips the ${PAGE} newest. But with order ${NEW[0]} on top, everything moved down one, so page 2 starts with order ${and(repeat)}, already shown on page 1. (Before the new order, page 2 would have been ${and(p2.map((r) => r[0]))}.) A deleted row does the opposite and one is skipped.`,
      query: offsetQ(PAGE),
      wire: "to-app",
      table: more,
      show: SHOW,
      test: [T],
      lit: rowsOf(more, p2late),
      result: { cols: ["id", "placed_at"], rows: p2late },
      app: screen(p2late, `Page 2 · order ${repeat.join(", ")} again`),
      ask: { q: `Page 1 showed orders ${and(p1.map((r) => r[0]))}. A newer order arrives, then OFFSET ${PAGE} fetches page 2. What's its first order?`, ...choose(p2.map((r) => String(r[0])).concat(String(repeat[0])).filter((v, i, a) => a.indexOf(v) === i), String(p2late[0][0])) },
    },
    {
      title: "Keyset: start after the last row",
      say: `Instead, remember the last row shown: page 1 ended at ${lastSeen}. Page 2 is the newest orders older than that. New orders on top don't matter, because the page is anchored to a value, not a count.`,
      query: keysetQ,
      wire: "to-app",
      table: more,
      show: SHOW,
      test: [T],
      lit: rowsOf(more, keyset),
      lines: [2],
      result: { cols: ["id", "placed_at"], rows: keyset },
      app: screen(keyset, "Page 2"),
    },
    {
      title: "Deep pages with OFFSET",
      say: `The other problem is speed. On the year of orders, a page near the end is OFFSET ${n(DEEP)}. Postgres can't jump to row ${n(DEEP + 1)}: it walks the index through ${n(DEEP + 5)} rows and throws away all but 5.`,
      query: `${EXPLAIN_RUN}SELECT *\nFROM order_log\nORDER BY id\nLIMIT 5 OFFSET ${DEEP};`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      result: plan([
        "Limit (actual rows=5.00 loops=1)",
        `  ->  Index Scan using order_log_pkey on order_log (actual rows=${DEEP + 5}.00 loops=1)`,
        "        Index Searches: 1",
      ], [1]),
      app: { title: APP, state: "list", items: [], note: `Page ${n(DEEP / 5 + 1)}` },
    },
    {
      title: "Deep pages with a key",
      say: `The keyset version: rows after id ${n(DEEP)}. The index jumps straight there (Index Cond) and reads exactly 5. Page 1 and page 4,000 cost the same.`,
      query: `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE id > ${DEEP}\nORDER BY id\nLIMIT 5;`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      result: plan([
        "Limit (actual rows=5.00 loops=1)",
        "  ->  Index Scan using order_log_pkey on order_log (actual rows=5.00 loops=1)",
        `        Index Cond: (id > ${DEEP})`,
        "        Index Searches: 1",
      ], [1, 2]),
      app: { title: APP, state: "list", items: [], note: `Page ${n(DEEP / 5 + 1)}` },
      ask: { q: `How many rows does Postgres read for the keyset page after id ${n(DEEP)}?`, ...choose(["5", n(DEEP + 5)], "5") },
    },
    {
      title: "The catch",
      say: "Keyset pages can go next and previous, but can't jump to page 37. And the sort key must be unique: two orders at the same time could fall between pages, so sort by (placed_at, id) and compare both: WHERE (placed_at, id) < (last time, last id). Feeds and infinite scroll suit keysets; numbered pages over small results are fine with OFFSET.",
      table: more,
      show: SHOW,
      app: screen(keyset, "Page 2"),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Page through orders with a two-column key, so ties can't slip between pages.",
    queries: [
      "SELECT id, placed_at\nFROM orders\nWHERE (placed_at, id) < ('2026-12-21 18:45:00+00', 4)\nORDER BY placed_at DESC, id DESC\nLIMIT 3;",
      `${EXPLAIN_RUN}SELECT *\nFROM order_log\nORDER BY id\nLIMIT 5 OFFSET 10000;`,
    ],
  },
  quiz: [
    {
      q: "Page 1 used LIMIT 10. Two new rows arrive at the top before page 2 (OFFSET 10) is fetched. What happens?",
      options: ["Two rows from page 1 appear again", "Two rows are skipped", "Nothing changes"],
      answer: 0,
      why: "Everything moved down two places, so skipping 10 lands two rows earlier than before.",
    },
    {
      q: "Why is OFFSET 100000 slow even with an index?",
      options: ["Postgres still reads the 100,000 rows it skips", "OFFSET disables indexes", "Large numbers are slow to compare"],
      answer: 0,
      why: "The index gives rows in order, but there's no way to jump to the 100,001st without walking past the rest.",
    },
    {
      q: "What does a keyset page remember from the page before?",
      options: ["The sort key of its last row", "The page number", "How many rows were shown"],
      answer: 0,
      why: "The next page is the rows after that value, which stays right when rows are added or removed.",
    },
  ],
};
