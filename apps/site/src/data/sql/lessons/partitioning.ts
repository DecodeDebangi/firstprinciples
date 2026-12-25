/** Lesson 70: partitioning: one big table stored as several by date, so queries and clean-ups touch only the part they need. */
import type { Cell, SqlLessonData } from "../types";
import { LOG_ROWS, logRows, pgTime } from "../world";
import { choose, plan } from "./build";

const SHOWN = 4;
const log = logRows(SHOWN);
const big = { table: log, total: LOG_ROWS };
const START = Date.UTC(2026, 0, 1);
const STEP = 13 * 60000;
const APR = Date.UTC(2026, 3, 1);
const JUN = Date.UTC(2026, 5, 1);
const when = (g: number) => START + g * STEP;
const count = (lo: number, hi: number) => Array.from({ length: LOG_ROWS }, (_, i) => when(i + 1)).filter((t) => t >= lo && t < hi).length;
const parts: Cell[][] = [["log_later", count(JUN, Infinity)], ["log_q1", count(START, APR)], ["log_q2", count(APR, JUN)]];
const last = pgTime(when(LOG_ROWS));

const createSql = "CREATE TABLE log_parts (LIKE order_log)\n  PARTITION BY RANGE (placed_at);\nCREATE TABLE log_q1 PARTITION OF log_parts\n  FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');\nCREATE TABLE log_q2 PARTITION OF log_parts\n  FOR VALUES FROM ('2026-04-01') TO ('2026-06-01');\nCREATE TABLE log_later PARTITION OF log_parts\n  DEFAULT;";
const fillSql = "INSERT INTO log_parts SELECT * FROM order_log;\nSELECT tableoid::regclass::text AS part,\n       count(*) AS orders\nFROM log_parts\nGROUP BY 1\nORDER BY 1;";
const pruneSql = "EXPLAIN (COSTS OFF)\nSELECT count(*) FROM log_parts\nWHERE placed_at >= '2026-02-01'\n  AND placed_at < '2026-03-01';";
const allSql = "EXPLAIN (COSTS OFF)\nSELECT count(*) FROM log_parts\nWHERE customer_id = 7;";
const keySql = "ALTER TABLE log_parts ADD PRIMARY KEY (id);";
const dropSql = "ALTER TABLE log_parts DETACH PARTITION log_q1;\nDROP TABLE log_q1;\nSELECT count(*) AS orders FROM log_parts;";
const partList = (rows: Cell[][]) => ({ title: "Order history", state: "list" as const, items: rows.map((r) => ({ name: String(r[0]), sub: `${r[1]} orders` })) });

export const lesson: SqlLessonData = {
  slug: "partitioning",
  title: "Partitioning",
  brief: "A table that grows forever gets slow to search and slow to clean. Partitioning stores it as several smaller tables, split by a column such as the date. Queries still use the one name, Postgres skips the parts a query can't need, and old data goes with one DROP instead of a huge DELETE.",
  steps: [
    {
      title: "One table, made of parts",
      say: `order_log has ${LOG_ROWS.toLocaleString("en-IN")} orders from January to ${last.slice(0, 10)}. log_parts has the same columns, split by placed_at: log_q1 holds January to March, log_q2 April and May, and the DEFAULT part takes anything later. The parent holds no rows itself; each row lives in exactly one part.`,
      query: createSql,
      wire: "to-db",
      ...big,
      app: { title: "Order history", state: "empty", note: "3 parts made" },
    },
    {
      title: "Rows go to their part",
      say: `Insert into log_parts and Postgres puts each row into the part its placed_at falls in. tableoid says which table a row really lives in: ${parts[1][1]} rows in log_q1, ${parts[2][1]} in log_q2 and ${parts[0][1]} in log_later.`,
      query: fillSql,
      wire: "to-app",
      ...big,
      result: { cols: ["part", "orders"], rows: parts },
      app: partList(parts),
      ask: { q: "An order placed on 2026-04-10. Which part does it go to?", ...choose(["log_q2", "log_q1", "log_later"], "log_q2") },
    },
    {
      title: "Only the part that can match",
      say: "February's orders can only be in log_q1, and the planner knows each part's range, so the plan scans log_q1 alone. That's partition pruning: the other parts, and their rows, aren't read at all.",
      query: pruneSql,
      wire: "to-app",
      ...big,
      result: plan([
        "Aggregate",
        "  ->  Seq Scan on log_q1 log_parts",
        "        Filter: ((placed_at >= '2026-02-01 00:00:00+00'::timestamp with time zone) AND (placed_at < '2026-03-01 00:00:00+00'::timestamp with time zone))",
      ], [1]),
      app: { title: "February", state: "waiting" },
    },
    {
      title: "Without the date, every part",
      say: "A query that doesn't filter on placed_at can't skip anything: Append reads all three parts, one after another. Partition by the column your big queries filter on, or partitioning buys nothing.",
      query: allSql,
      wire: "to-app",
      ...big,
      result: plan([
        "Aggregate",
        "  ->  Append",
        "        ->  Seq Scan on log_q1 log_parts_1",
        "              Filter: (customer_id = 7)",
        "        ->  Seq Scan on log_q2 log_parts_2",
        "              Filter: (customer_id = 7)",
        "        ->  Seq Scan on log_later log_parts_3",
        "              Filter: (customer_id = 7)",
      ], [1]),
      app: { title: "Customer 7", state: "waiting" },
      ask: { q: "WHERE customer_id = 7, on a table partitioned by date. How many parts are scanned?", ...choose(["All 3", "1", "None"], "All 3") },
    },
    {
      title: "Keys must include the split column",
      say: "Each part checks its own unique keys, and none can see the others. So a primary key on id alone can't be promised, and Postgres refuses it: a primary key or unique key on a partitioned table must include placed_at, such as (id, placed_at).",
      query: keySql,
      wire: "to-app",
      ...big,
      error: "PRIMARY KEY constraint on partitioned table must include all partitioning columns",
      app: { title: "Order history", state: "error", note: "Key not added." },
    },
    {
      title: "Old data, gone in one step",
      say: `To drop January to March, DELETE would find and remove ${parts[1][1]} rows one by one and leave dead rows for VACUUM. Instead, detach log_q1 and drop it: the whole file goes at once. ${parts[2][1] as number + (parts[0][1] as number)} orders are left.`,
      query: dropSql,
      wire: "to-app",
      ...big,
      result: { cols: ["orders"], rows: [[(parts[2][1] as number) + (parts[0][1] as number)]] },
      app: partList([["log_q2", parts[2][1]], ["log_later", parts[0][1]]]),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Split order_log by dish instead, and see which parts a query reads.",
    queries: [
      "CREATE TABLE by_dish (LIKE order_log) PARTITION BY LIST (dish_id);\nCREATE TABLE by_dish_veg PARTITION OF by_dish FOR VALUES IN (1, 3, 5);\nCREATE TABLE by_dish_other PARTITION OF by_dish DEFAULT;\nINSERT INTO by_dish SELECT * FROM order_log;\nSELECT tableoid::regclass::text, count(*) FROM by_dish GROUP BY 1;",
      "CREATE TABLE by_month (LIKE order_log) PARTITION BY RANGE (placed_at);\nCREATE TABLE by_month_jan PARTITION OF by_month\n  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');\nCREATE TABLE by_month_rest PARTITION OF by_month DEFAULT;\nINSERT INTO by_month SELECT * FROM order_log;\nEXPLAIN SELECT * FROM by_month WHERE placed_at < '2026-01-15';",
      { sql: "CREATE TABLE p (id integer) PARTITION BY RANGE (id);\nINSERT INTO p VALUES (1);", fails: true, because: "no partition of relation" },
    ],
  },
  quiz: [
    {
      q: "What is partition pruning?",
      options: ["Skipping parts whose range can't match the WHERE", "Deleting old parts", "Merging small parts"],
      answer: 0,
      why: "The planner compares the query's filter on the split column with each part's range and leaves out parts that can't hold matches.",
    },
    {
      q: "Why drop a partition instead of DELETE-ing its rows?",
      options: ["It removes the whole file at once, with no dead rows left", "DELETE can't remove old rows", "DROP keeps a backup"],
      answer: 0,
      why: "DELETE marks every row dead one by one and leaves VACUUM work; dropping a part frees its file in one step.",
    },
    {
      q: "A table is partitioned by placed_at. Which primary key can it have?",
      options: ["(id, placed_at)", "(id) alone", "None at all"],
      answer: 0,
      why: "Each part enforces its own unique key, so the key must include the split column to be unique across all of them.",
    },
  ],
};
