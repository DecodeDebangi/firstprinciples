/** Lesson 41: an index on two columns is sorted by the first, then the second, and only helps queries that start from the left. */
import type { Cell, SqlLessonData } from "../types";
import { LOG_ROWS, logRows, orders } from "../world";
import { choose, EXPLAIN_RUN, every, plan } from "./build";

const APP = "Order history";
const C = 1;
const T = 5;
const SHOW = [0, C, T];
const entries: Cell[][] = orders.rows.map((r) => [r[C], r[T], r[0]])
  .sort((a, b) => (a[0] as number) - (b[0] as number) || String(a[1]).localeCompare(String(b[1])));
const index = { name: "orders_customer_time_idx", on: ["customer_id", "placed_at"], entries };

const WHO = 1;
const SINCE = "2026-12-21 12:00:00+00";
const both = every(entries.length).filter((k) => entries[k][0] === WHO && String(entries[k][1]) >= SINCE);
const theirs = every(entries.length).filter((k) => entries[k][0] === WHO);
const DAY = "2026-12-22 00:00:00+00";
const late = every(entries.length).filter((k) => String(entries[k][1]) >= DAY);
const rowsOf = (ks: number[]) => ks.map((k) => [entries[k][2]]);
const tableRows = (ks: number[]) => ks.map((k) => orders.rows.findIndex((r) => r[0] === entries[k][2]));

const peek = logRows(3);
const n = (x: number) => x.toLocaleString("en-US");

export const lesson: SqlLessonData = {
  slug: "composite-indexes",
  title: "Composite indexes",
  brief: "An index can cover several columns. It's sorted by the first column, then by the second inside each first value, like a phone book sorted by surname and then first name. So it helps queries that pin down the columns from the left.",
  steps: [
    {
      title: "Sorted by two columns",
      say: "This index is on (customer_id, placed_at): all of customer 1's entries come first, in time order, then customer 2's in time order, and so on. Times are sorted only within each customer.",
      query: `CREATE INDEX ${index.name}\nON orders (customer_id, placed_at);`,
      wire: "to-db",
      table: orders,
      show: SHOW,
      pick: [C, T],
      index,
      app: { title: APP, state: "waiting" },
    },
    {
      title: "Both columns: one stretch",
      say: `Customer ${WHO} since noon on the 21st. Postgres jumps to customer ${WHO}'s entries, and since those are in time order, to the first one at or after noon. The matches sit together in one stretch: ${both.length === 1 ? "here, one entry" : `${both.length} entries`}.`,
      query: `SELECT id\nFROM orders\nWHERE customer_id = ${WHO}\n  AND placed_at >= '${SINCE}';`,
      wire: "to-app",
      table: orders,
      show: SHOW,
      test: [C, T],
      lit: tableRows(both),
      index: { ...index, read: theirs, hit: both },
      result: { cols: ["id"], rows: rowsOf(both) },
      app: { title: APP, state: "list", items: both.map((k) => ({ name: `Order ${entries[k][2]}`, sub: String(entries[k][1]) })) },
    },
    {
      title: "Time alone: scattered",
      say: `Now every order since the 22nd, for anyone. Those entries are spread through the index, one inside each customer's stretch, so there's no single place to jump to. Like finding everyone called Rohan in a phone book sorted by surname: you'd read it all.`,
      query: `SELECT id\nFROM orders\nWHERE placed_at >= '${DAY}';`,
      wire: "to-app",
      table: orders,
      show: SHOW,
      test: [T],
      lit: tableRows(late),
      index: { ...index, read: every(entries.length), hit: late },
      result: { cols: ["id"], rows: rowsOf(late) },
      app: { title: "Kitchen report", state: "list", items: late.map((k) => ({ name: `Order ${entries[k][2]}`, sub: String(entries[k][1]) })) },
      ask: { q: "Can an index on (customer_id, placed_at) jump straight to every order since a given time, for all customers?", ...choose(["Yes", "No, those entries are scattered"], "No, those entries are scattered") },
    },
    {
      title: "The same index on the year",
      say: `Build the same index on order_log, all ${n(LOG_ROWS)} orders, and ask the planner.`,
      query: "CREATE INDEX order_log_customer_time_idx\nON order_log (customer_id, placed_at);",
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      pick: [1, 4],
      app: { title: APP, state: "waiting" },
    },
    {
      title: "Customer and date: used",
      say: "Index Cond has both conditions: the index found customer 42's orders since April in one stretch, 20 rows, and only those were fetched.",
      query: `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE customer_id = 42\n  AND placed_at >= '2026-04-01';`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1, 4],
      result: plan([
        "Bitmap Heap Scan on order_log (actual rows=20.00 loops=1)",
        "  Recheck Cond: ((customer_id = 42) AND (placed_at >= '2026-04-01 00:00:00+00'::timestamp with time zone))",
        "  Heap Blocks: exact=20",
        "  ->  Bitmap Index Scan on order_log_customer_time_idx (actual rows=20.00 loops=1)",
        "        Index Cond: ((customer_id = 42) AND (placed_at >= '2026-04-01 00:00:00+00'::timestamp with time zone))",
        "        Index Searches: 1",
      ], [3, 4]),
      app: { title: APP, state: "list", items: [], note: "Customer 42 since April: 20 orders" },
    },
    {
      title: "Date alone: a full scan",
      say: "One day's orders, any customer: the index can't help, so it's a Seq Scan again, throwing away 19,890 rows to keep 110. A query by date alone needs an index that starts with placed_at.",
      query: `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE placed_at >= '2026-06-01'\n  AND placed_at < '2026-06-02';`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [4],
      result: plan([
        "Seq Scan on order_log (actual rows=110.00 loops=1)",
        "  Filter: ((placed_at >= '2026-06-01 00:00:00+00'::timestamp with time zone) AND (placed_at < '2026-06-02 00:00:00+00'::timestamp with time zone))",
        "  Rows Removed by Filter: 19890",
      ], [0, 2]),
      app: { title: "Kitchen report", state: "list", items: [], note: "1 June: 110 orders" },
    },
    {
      title: "Already in order",
      say: "One more use. Customer 42's three latest orders: the entries are already sorted by time inside customer 42, so Postgres reads them backwards and stops after three. There's no Sort line in the plan, because nothing needed sorting.",
      query: `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE customer_id = 42\nORDER BY placed_at DESC\nLIMIT 3;`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1, 4],
      result: plan([
        "Limit (actual rows=3.00 loops=1)",
        "  ->  Index Scan Backward using order_log_customer_time_idx on order_log (actual rows=3.00 loops=1)",
        "        Index Cond: (customer_id = 42)",
        "        Index Searches: 1",
      ], [1]),
      app: { title: APP, state: "list", items: [], note: "Latest 3 orders" },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Try the column order the other way round, and see which queries it helps.",
    queries: [
      `CREATE INDEX IF NOT EXISTS order_log_time_customer_idx\n  ON order_log (placed_at, customer_id);\n${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE placed_at >= '2026-06-01'\n  AND placed_at < '2026-06-02';`,
      `CREATE INDEX IF NOT EXISTS order_log_customer_time_idx\n  ON order_log (customer_id, placed_at);\n${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE customer_id = 42;`,
    ],
  },
  quiz: [
    {
      q: "An index on (customer_id, placed_at). Which query can it speed up?",
      options: ["WHERE customer_id = 42", "WHERE placed_at > '2026-06-01'", "Neither"],
      answer: 0,
      why: "The index is sorted by customer_id first, so a condition on it finds one stretch; placed_at alone is scattered.",
    },
    {
      q: "Why does an index on (customer_id, placed_at) help ORDER BY placed_at for one customer?",
      options: ["Inside one customer, its entries are already in time order", "It sorts the table", "ORDER BY always uses indexes"],
      answer: 0,
      why: "Reading that customer's stretch of the index gives the rows in placed_at order, so no sort step is needed.",
    },
    {
      q: "Queries filter by date alone. What index helps them?",
      options: ["One that starts with placed_at", "(customer_id, placed_at)", "One on customer_id"],
      answer: 0,
      why: "An index helps conditions on its leading columns, so put the column you filter by first.",
    },
  ],
};
