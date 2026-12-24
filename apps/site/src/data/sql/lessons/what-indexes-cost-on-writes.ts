/** Lesson 42: every index is another copy to keep up to date, and it takes space. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { LOG_ROWS, logRows, orders } from "../world";
import { choose } from "./build";

const APP = "Kitchen app";
const C = 1;
const T = 5;
const SHOW = [0, C, T];
const sortEntries = (t: SqlTable): Cell[][] => t.rows.map((r) => [r[C], r[0]]).sort((a, b) => (a[0] as number) - (b[0] as number) || (a[1] as number) - (b[1] as number));
const NEW: Cell[] = [7, 2, 3, 1, 1, "2026-12-23 07:10:00+00"];
const added: SqlTable = { ...orders, rows: [...orders.rows, NEW] };
const MOVED = 5;
const moved: SqlTable = { ...added, rows: added.rows.map((r) => (r[0] === NEW[0] ? [r[0], MOVED, r[2], r[3], r[4], r[5]] : r)) };
const name = "orders_customer_idx";
const before = { name, on: ["customer_id"], entries: sortEntries(orders) };
const after = { name, on: ["customer_id"], entries: sortEntries(added) };
const after2 = { name, on: ["customer_id"], entries: sortEntries(moved) };
const at = (ix: { entries: Cell[][] }) => ix.entries.findIndex((e) => e[1] === NEW[0]);

const sizes = "SELECT relname, pg_relation_size(oid) / 8192\n         AS pages\nFROM pg_class\nWHERE relname LIKE 'order_log%'\nORDER BY relname;";
const make = "CREATE INDEX order_log_customer_idx\n  ON order_log (customer_id);\nCREATE INDEX order_log_customer_time_idx\n  ON order_log (customer_id, placed_at);";
const grow = "INSERT INTO order_log\nSELECT g, (g * 37) % 500 + 1, g % 5 + 1, g % 3 + 1,\n  timestamptz '2026-01-01 00:00:00+00'\n    + g * interval '13 minutes'\nFROM generate_series(20001, 40000) AS g;";
const pages1: Cell[][] = [["order_log", 128], ["order_log_customer_idx", 20], ["order_log_customer_time_idx", 79], ["order_log_pkey", 57]];
const pages2: Cell[][] = [["order_log", 255], ["order_log_customer_idx", 37], ["order_log_customer_time_idx", 178], ["order_log_pkey", 112]];
const sum = (rows: Cell[][]) => rows.slice(1).reduce((a, r) => a + (r[1] as number), 0);
const peek = logRows(3);
const n = (x: number) => x.toLocaleString("en-US");
const sizeApp = (rows: Cell[][]) => ({ title: "Storage", state: "list" as const, items: rows.map((r) => ({ name: String(r[0]), sub: `${r[1]} pages` })) });

export const lesson: SqlLessonData = {
  slug: "what-indexes-cost-on-writes",
  title: "What indexes cost on writes",
  brief: "An index makes reads faster, but it's a second sorted copy of a column that every INSERT, UPDATE and DELETE has to keep in step. More indexes means more work on every write, and more space.",
  steps: [
    {
      title: "An index to keep up",
      say: "orders has its primary key index (on id) and now one on customer_id. Each is a sorted list that has to stay exactly in step with the table.",
      query: `CREATE INDEX ${name}\nON orders (customer_id);`,
      wire: "to-db",
      table: orders,
      show: SHOW,
      pick: [C],
      index: before,
      app: { title: APP, state: "waiting" },
    },
    {
      title: "One INSERT, three writes",
      say: `A new order for customer ${NEW[1]}. The row goes at the end of the table, but its index entry must go in its sorted place, after the other ${NEW[1]}s. With the primary key's index too, one INSERT is three writes. Every extra index adds one more.`,
      query: `INSERT INTO orders\nVALUES (7, 2, 3, 1, 1,\n        '2026-12-23 07:10:00+00');`,
      wire: "to-app",
      table: added,
      show: SHOW,
      lit: [added.rows.length - 1],
      index: { ...after, fresh: at(after) },
      app: { title: APP, state: "list", items: [{ name: "Order 7", sub: "placed" }] },
      ask: { q: "orders has two indexes (id and customer_id). How many places does one INSERT write to?", ...choose(["1", "2", "3"], "3") },
    },
    {
      title: "An UPDATE moves the entry",
      say: `Changing an indexed column moves its entry: customer ${MOVED}'s entries are at the end, so order 7's entry leaves the ${NEW[1]}s and goes there. Changing a column no index covers (like qty) doesn't touch this index at all.`,
      query: `UPDATE orders\nSET customer_id = ${MOVED}\nWHERE id = 7;`,
      wire: "to-app",
      table: moved,
      show: SHOW,
      changed: [[moved.rows.length - 1, C]],
      index: { ...after2, fresh: at(after2) },
      app: { title: APP, state: "list", items: [{ name: "Order 7", sub: `now customer ${MOVED}` }] },
    },
    {
      title: "Indexes take space",
      say: `On the year of orders, add two indexes and measure each in pages. The table is 128 pages; its three indexes come to ${sum(pages1)}, more than the table itself.`,
      query: `${make}\n${sizes}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      result: { cols: ["relname", "pages"], rows: pages1 },
      app: sizeApp(pages1),
    },
    {
      title: `${n(LOG_ROWS)} more orders`,
      say: `Another ${n(LOG_ROWS)} orders arrive. Each INSERT adds a row to the table and an entry to all three indexes: ${n(4 * LOG_ROWS)} writes for ${n(LOG_ROWS)} rows.`,
      query: grow,
      wire: "to-db",
      table: peek,
      total: 2 * LOG_ROWS,
      app: { title: APP, state: "waiting" },
    },
    {
      title: "Everything grew",
      say: `The table doubled to ${pages2[0][1]} pages, and the indexes grew with it, to ${sum(pages2)} pages. The two-column index is the biggest: wider entries, and new times landing inside every customer's stretch split its pages.`,
      query: sizes,
      wire: "to-app",
      table: peek,
      total: 2 * LOG_ROWS,
      result: { cols: ["relname", "pages"], rows: pages2 },
      app: sizeApp(pages2),
    },
    {
      title: "Worth it?",
      say: "Index the columns your queries search, join and sort on, and no more: each one slows every write and takes space. Drop an index no query uses. For a big one-off load, insert first and create the indexes after: one sort beats millions of single inserts.",
      table: peek,
      total: 2 * LOG_ROWS,
      app: sizeApp(pages2),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Measure the indexes, then see which ones queries have used since the page loaded.",
    queries: [
      "SELECT relname, pg_size_pretty(pg_relation_size(oid)) AS size\nFROM pg_class\nWHERE relname LIKE 'order_log%';",
      "SELECT indexrelname, idx_scan\nFROM pg_stat_user_indexes;",
      "CREATE INDEX IF NOT EXISTS order_log_qty_idx ON order_log (qty);\nSELECT pg_relation_size('order_log_qty_idx') / 8192 AS pages;",
    ],
  },
  quiz: [
    {
      q: "A table has 4 indexes. How many places does one INSERT write to?",
      options: ["5: the table and each index", "1: the table", "4"],
      answer: 0,
      why: "The row goes into the table, and each index needs its new entry in sorted place.",
    },
    {
      q: "Which UPDATE has to change the index on customer_id?",
      options: ["SET customer_id = 5", "SET qty = 3", "Both"],
      answer: 0,
      why: "Only a change to the indexed column moves its entry; other columns don't touch that index.",
    },
    {
      q: "Loading a million rows into a new table: when should you create its indexes?",
      options: ["After the load", "Before the load", "It makes no difference"],
      answer: 0,
      why: "Building an index once from all the rows is far cheaper than updating it a million times.",
    },
  ],
};
