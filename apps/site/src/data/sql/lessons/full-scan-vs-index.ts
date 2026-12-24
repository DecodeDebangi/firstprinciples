/** Lesson 39: without an index Postgres reads every row; an index is a sorted list it can search instead. */
import type { Cell, SqlLessonData } from "../types";
import { customers, LOG_ROWS, logRow, logRows, orders } from "../world";
import { and, choose, EXPLAIN_RUN, every, plan } from "./build";

const HISTORY = "Order history";
const C = 1;
const T = 5;
const SHOW = [0, C, T];
const WHO = 2;
const who = customers.rows.find((r) => r[0] === WHO)![1] as string;
const theirs = every(orders.rows.length).filter((i) => orders.rows[i][C] === WHO);
const small = `SELECT id, placed_at\nFROM orders\nWHERE customer_id = ${WHO};`;
const found: Cell[][] = theirs.map((i) => [orders.rows[i][0], orders.rows[i][T]]);

/** The index on orders (customer_id): every row's key with its id, sorted. */
const entries: Cell[][] = orders.rows.map((r) => [r[C], r[0]]).sort((a, b) => (a[0] as number) - (b[0] as number) || (a[1] as number) - (b[1] as number));
const index = { name: "orders_customer_idx", on: ["customer_id"], entries };
const first = entries.findIndex((e) => e[0] === WHO);
const hits = every(entries.length).filter((k) => entries[k][0] === WHO);
const mid = Math.floor((entries.length - 1) / 2);
const stop = hits[hits.length - 1] + 1;

const BIG = 42;
const bigCount = Array.from({ length: LOG_ROWS }, (_, i) => logRow(i + 1)).filter((r) => r[C] === BIG).length;
const peek = logRows(3);
const bigQuery = `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE customer_id = ${BIG};`;
const wideQuery = `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE customer_id < 400;`;
const wide = Array.from({ length: LOG_ROWS }, (_, i) => logRow(i + 1)).filter((r) => (r[C] as number) < 400).length;
const historyApp = (state: "waiting" | "list") => ({
  title: HISTORY, state,
  items: state === "list" ? Array.from({ length: LOG_ROWS }, (_, i) => logRow(i + 1)).filter((r) => r[C] === BIG).slice(0, 3).map((r) => ({ name: `Order ${r[0]}`, sub: String(r[4]) })) : undefined,
  note: state === "list" ? `Customer ${BIG}: ${bigCount} orders` : undefined,
});

export const lesson: SqlLessonData = {
  slug: "full-scan-vs-index",
  title: "Full scan vs index",
  brief: "With nothing else to go on, Postgres reads every row to find the few you asked for: a full scan. An index is a sorted list of one column's values, each pointing at its row, so Postgres can search it instead.",
  steps: [
    {
      title: "Read everything, keep two",
      say: `${who}'s order history asks for customer ${WHO}'s orders. Postgres has no way to know where they are, so it reads all ${orders.rows.length} rows and keeps the ${theirs.length} that match. This is a sequential scan: every row, in order.`,
      query: small,
      wire: "to-app",
      table: orders,
      show: SHOW,
      test: [C],
      done: every(orders.rows.length),
      skip: every(orders.rows.length).filter((i) => !theirs.includes(i)),
      result: { cols: ["id", "placed_at"], rows: found },
      app: { title: HISTORY, state: "list", items: found.map((r) => ({ name: `Order ${r[0]}`, sub: String(r[1]) })) },
    },
    {
      title: `A year: ${LOG_ROWS.toLocaleString("en-US")} orders`,
      say: `${LOG_ROWS.toLocaleString("en-US")} rows is a different story. order_log is a year of orders (made by a formula, so it's the same for everyone). Customer ${BIG} has ${bigCount} of them, scattered through the table.`,
      table: peek,
      total: LOG_ROWS,
      test: [C],
      app: historyApp("waiting"),
    },
    {
      title: "Ask Postgres how it ran",
      say: `EXPLAIN ANALYZE runs a query and reports how. (The options switch off numbers that change on every run, such as times.) Seq Scan: it read all ${LOG_ROWS.toLocaleString("en-US")} rows to keep ${bigCount}, throwing away ${(LOG_ROWS - bigCount).toLocaleString("en-US")}.`,
      query: bigQuery,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [C],
      lines: [0, 1],
      result: plan([
        `Seq Scan on order_log (actual rows=${bigCount}.00 loops=1)`,
        `  Filter: (customer_id = ${BIG})`,
        `  Rows Removed by Filter: ${LOG_ROWS - bigCount}`,
      ], [0, 2]),
      app: historyApp("list"),
    },
    {
      title: "An index: one column, sorted",
      say: `Back to the small table. CREATE INDEX builds a separate, sorted list of customer_id, and each entry points at its row. The table itself doesn't change.`,
      query: "CREATE INDEX orders_customer_idx\nON orders (customer_id);",
      wire: "to-db",
      table: orders,
      show: SHOW,
      pick: [C],
      index,
      app: { title: HISTORY, state: "waiting" },
    },
    {
      title: "Jump to the middle",
      say: `Sorted means searchable. Postgres looks at the middle entry first: it's ${entries[mid][0]}. ${entries[mid][0] === WHO ? `That's a ${WHO}, but there might be more ${WHO}s before it, so it looks left.` : `It wants ${WHO}, so it looks on the side where ${WHO} must be.`}`,
      query: small,
      wire: "to-db",
      table: orders,
      show: SHOW,
      test: [C],
      index: { ...index, read: [mid] },
      app: { title: HISTORY, state: "waiting" },
      ask: { q: `The index is sorted: ${entries.map((e) => e[0]).join(", ")}. Where should a search for ${WHO} start looking?`, ...choose(["At the first entry", "At the middle entry"], "At the middle entry") },
    },
    {
      title: `The ${WHO}s start here`,
      say: `Entry ${first} is ${entries[first - 1]?.[0]}, smaller than ${WHO}, so the ${WHO}s start right after it. Then Postgres reads forward: ${and(hits.map((k) => `row ${entries[k][1]}`))}, and stops at ${entries[stop]?.[0]}, the first value past ${WHO}. ${new Set([mid, first - 1, ...hits, stop]).size} entries looked at, out of ${entries.length}.`,
      query: small,
      wire: "to-app",
      table: orders,
      show: SHOW,
      test: [C],
      lit: theirs,
      index: { ...index, read: [mid, first - 1, stop], hit: hits },
      result: { cols: ["id", "placed_at"], rows: found },
      app: { title: HISTORY, state: "list", items: found.map((r) => ({ name: `Order ${r[0]}`, sub: String(r[1]) })) },
    },
    {
      title: "Index the year",
      say: `On ${LOG_ROWS.toLocaleString("en-US")} rows the search pays off: halving ${LOG_ROWS.toLocaleString("en-US")} entries again and again reaches one in about 15 steps (2¹⁵ is 32,768), instead of reading every row.`,
      query: "CREATE INDEX order_log_customer_idx\nON order_log (customer_id);",
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      pick: [C],
      app: historyApp("waiting"),
    },
    {
      title: "The same query, with the index",
      say: `Now the plan has two parts. Read the indented one first: Bitmap Index Scan found the ${bigCount} entries for customer ${BIG} in the index. Bitmap Heap Scan then fetched just those rows from the table (Heap Blocks: ${bigCount} pages). Nothing was read only to be thrown away.`,
      query: bigQuery,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [C],
      lines: [0, 1],
      result: plan([
        `Bitmap Heap Scan on order_log (actual rows=${bigCount}.00 loops=1)`,
        `  Recheck Cond: (customer_id = ${BIG})`,
        `  Heap Blocks: exact=${bigCount}`,
        `  ->  Bitmap Index Scan on order_log_customer_idx (actual rows=${bigCount}.00 loops=1)`,
        `        Index Cond: (customer_id = ${BIG})`,
        "        Index Searches: 1",
      ], [3, 0]),
      app: historyApp("list"),
      ask: { q: `Before the index, Postgres threw away ${(LOG_ROWS - bigCount).toLocaleString("en-US")} rows. How many now?`, ...choose(["0", `${(LOG_ROWS - bigCount).toLocaleString("en-US")}`, "40"], "0") },
    },
    {
      title: "When reading everything is cheaper",
      say: `customer_id < 400 matches ${wide.toLocaleString("en-US")} of the ${LOG_ROWS.toLocaleString("en-US")} rows. Fetching that many one by one through the index costs more than one straight read, so Postgres ignores the index and scans. It estimates both ways and picks the cheaper.`,
      query: wideQuery,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [C],
      lines: [4],
      result: plan([
        `Seq Scan on order_log (actual rows=${wide}.00 loops=1)`,
        "  Filter: (customer_id < 400)",
        `  Rows Removed by Filter: ${LOG_ROWS - wide}`,
      ], [0]),
      app: { title: "Report", state: "list", items: [], note: `${wide.toLocaleString("en-US")} orders` },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres, with order_log loaded. Look up by id (the primary key is already an index), or add your own index and compare plans.",
    queries: [
      `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE id = 4242;`,
      `CREATE INDEX IF NOT EXISTS order_log_dish_idx\n  ON order_log (dish_id);\n${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE dish_id = 3;`,
      "EXPLAIN ANALYZE\nSELECT count(*)\nFROM order_log\nWHERE qty = 3;",
    ],
  },
  claims: [
    { what: "order_log fills 128 pages", sql: "SELECT pg_relation_size('order_log') / 8192;", expect: [[128]] },
  ],
  quiz: [
    {
      q: "With no index on customer_id, how does Postgres find customer 42's orders?",
      options: ["It reads every row and keeps the matches", "It jumps straight to them", "It reads rows until it finds the first match"],
      answer: 0,
      why: "Without an index the matching rows could be anywhere, so a sequential scan reads them all.",
    },
    {
      q: "What does CREATE INDEX ON orders (customer_id) build?",
      options: ["A sorted list of customer_id values, each pointing at its row", "A sorted copy of the whole table", "A faster kind of table"],
      answer: 0,
      why: "An index is a separate structure: the column's values in order, with a pointer to each row.",
    },
    {
      q: "A query matches 80% of a big table. Why might Postgres skip the index?",
      options: ["Reading the whole table once is cheaper than fetching most rows one by one", "Indexes only work on small tables", "The index is out of date"],
      answer: 0,
      why: "The planner estimates the cost of each way and picks the cheaper; for most of the table, a scan wins.",
    },
  ],
};
