/** Lesson 62: the three ways Postgres runs a join (nested loop, hash, merge) and how the planner picks by cost. */
import type { SqlLessonData } from "../types";
import { customers, dishes, LOG_ROWS, orders } from "../world";
import { EXPLAIN_RUN, choose, plan } from "./build";

const n = (x: number) => x.toLocaleString("en-US");
const PER_CUSTOMER = LOG_ROWS / 500;
const HASH_COST = "426.11";
const MERGE_COST = "2057.90";
const JOIN_LOG_DISHES = "SELECT l.id, d.name\nFROM order_log AS l\nJOIN dishes AS d ON d.id = l.dish_id;";
const shown = (title: string, note: string) => ({ title, state: "list" as const, items: [], note });

export const lesson: SqlLessonData = {
  slug: "how-joins-are-run",
  title: "How joins are run",
  brief: "A JOIN says what to match, not how. Postgres has three ways to do it: a nested loop (for each row on one side, look through the other), a hash join (put one side in a lookup table, then stream the other past it) and a merge join (walk two sorted lists side by side). The planner estimates the cost of each and picks the cheapest.",
  steps: [
    {
      title: "Nested loop",
      say: `Meera's orders in the big log. The plan is a nested loop: for each row from the outer side (here 1 customer row), run the inner side once (a scan of the log, keeping Meera's ${PER_CUSTOMER} orders). Simple, and ideal when the outer side has only a row or two. With 1,000 outer rows it would scan the log 1,000 times.`,
      query: `${EXPLAIN_RUN}SELECT c.name, l.id\nFROM customers AS c\nJOIN order_log AS l ON l.customer_id = c.id\nWHERE c.id = 3;`,
      wire: "to-app",
      table: customers,
      lit: [2],
      result: plan([
        `Nested Loop (actual rows=${PER_CUSTOMER}.00 loops=1)`,
        "  ->  Seq Scan on customers c (actual rows=1.00 loops=1)",
        "        Filter: (id = 3)",
        "        Rows Removed by Filter: 5",
        `  ->  Seq Scan on order_log l (actual rows=${PER_CUSTOMER}.00 loops=1)`,
        "        Filter: (customer_id = 3)",
        `        Rows Removed by Filter: ${LOG_ROWS - PER_CUSTOMER}`,
      ], [0]),
      app: shown("Plan", "Nested loop: 1 outer row, so the log is read once"),
    },
    {
      title: "Hash join",
      say: `Orders with their dish names. Postgres reads the smaller side, dishes, into a hash table in memory (the Hash node: ${dishes.rows.length} rows, one bucket array), then streams the ${orders.rows.length} orders past it, looking each dish_id up in one step. Each side is read once, so it suits big, unsorted inputs joined on =.`,
      query: `${EXPLAIN_RUN}SELECT o.id, d.name\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id;`,
      wire: "to-app",
      table: dishes,
      result: plan([
        `Hash Join (actual rows=${orders.rows.length}.00 loops=1)`,
        "  Hash Cond: (o.dish_id = d.id)",
        `  ->  Seq Scan on orders o (actual rows=${orders.rows.length}.00 loops=1)`,
        `  ->  Hash (actual rows=${dishes.rows.length}.00 loops=1)`,
        "        Buckets: 1024  Batches: 1  Memory Usage: 5kB",
        `        ->  Seq Scan on dishes d (actual rows=${dishes.rows.length}.00 loops=1)`,
      ], [3]),
      app: shown("Plan", "Hash join: dishes in a lookup table, orders streamed past"),
    },
    {
      title: "Merge join",
      say: "Orders matched to the log by id. The log's primary-key index already gives its rows in id order, and sorting 6 orders is cheap. With both sides sorted, Postgres walks them together like merging two sorted lists: never going back, each side read once. It stops early, too: only 7 log rows were read.",
      query: `${EXPLAIN_RUN}SELECT o.id, l.placed_at\nFROM orders AS o\nJOIN order_log AS l ON l.id = o.id;`,
      wire: "to-app",
      table: orders,
      result: plan([
        `Merge Join (actual rows=${orders.rows.length}.00 loops=1)`,
        "  Merge Cond: (l.id = o.id)",
        "  ->  Index Scan using order_log_pkey on order_log l (actual rows=7.00 loops=1)",
        "        Index Searches: 1",
        `  ->  Sort (actual rows=${orders.rows.length}.00 loops=1)`,
        "        Sort Key: o.id",
        "        Sort Method: quicksort  Memory: 25kB",
        `        ->  Seq Scan on orders o (actual rows=${orders.rows.length}.00 loops=1)`,
      ], [0]),
      app: shown("Plan", "Merge join: two sorted lists walked together"),
      ask: { q: "Why is a merge join cheap here?", ...choose(["The index already gives the log in id order", "Merge joins are always cheapest", "The log is small"], "The index already gives the log in id order") },
    },
    {
      title: "The planner prices each one",
      say: `For all ${n(LOG_ROWS)} log rows with their dish names, plain EXPLAIN shows the planner's estimate. A hash join costs ${HASH_COST} (in the planner's units: reading a page in order is 1): read the log once, look each row up in a 5-row hash table.`,
      query: `EXPLAIN\n${JOIN_LOG_DISHES}`,
      wire: "to-app",
      table: dishes,
      result: plan([
        `Hash Join  (cost=1.11..${HASH_COST} rows=${LOG_ROWS} width=19)`,
        "  Hash Cond: (l.dish_id = d.id)",
        `  ->  Seq Scan on order_log l  (cost=0.00..328.00 rows=${LOG_ROWS} width=8)`,
        "  ->  Hash  (cost=1.05..1.05 rows=5 width=19)",
        "        ->  Seq Scan on dishes d  (cost=0.00..1.05 rows=5 width=19)",
      ], [0]),
      app: shown("Planner", `Hash join: ${HASH_COST}`),
    },
    {
      title: "Forbid it, and see the runner-up",
      say: `Switch hash joins and nested loops off for one query, and the planner falls back to a merge join: ${MERGE_COST}, almost five times the cost, because ${n(LOG_ROWS)} log rows must first be sorted by dish_id. That comparison is what the planner makes on every join; these switches exist for experiments, not for real apps.`,
      query: `SET enable_hashjoin = off;\nSET enable_nestloop = off;\nEXPLAIN\n${JOIN_LOG_DISHES}\nRESET enable_hashjoin;\nRESET enable_nestloop;`,
      wire: "to-app",
      table: dishes,
      result: plan([
        `Merge Join  (cost=1757.88..${MERGE_COST} rows=${LOG_ROWS} width=19)`,
        "  Merge Cond: (l.dish_id = d.id)",
        `  ->  Sort  (cost=1756.77..1806.77 rows=${LOG_ROWS} width=8)`,
        "        Sort Key: l.dish_id",
        `        ->  Seq Scan on order_log l  (cost=0.00..328.00 rows=${LOG_ROWS} width=8)`,
        "  ->  Sort  (cost=1.11..1.12 rows=5 width=19)",
        "        Sort Key: d.id",
        "        ->  Seq Scan on dishes d  (cost=0.00..1.05 rows=5 width=19)",
      ], [2]),
      app: shown("Planner", `Merge join: ${MERGE_COST}, so hash wins`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Read the plans of your own joins and see which method the planner picks.",
    queries: [
      "EXPLAIN SELECT c.name, o.id\nFROM customers AS c\nJOIN orders AS o ON o.customer_id = c.id;",
      "EXPLAIN SELECT l.id, c.name\nFROM order_log AS l\nJOIN customers AS c ON c.id = l.customer_id\nWHERE l.id < 10;",
      "EXPLAIN SELECT a.id\nFROM order_log AS a\nJOIN order_log AS b ON b.customer_id = a.customer_id\nWHERE a.id = 1;",
    ],
  },
  quiz: [
    {
      q: "When is a nested loop a good choice?",
      options: ["When the outer side has very few rows", "When both sides are huge", "Never"],
      answer: 0,
      why: "A nested loop runs the inner side once per outer row, which is cheap only when there are few outer rows (or the inner side has an index).",
    },
    {
      q: "What does a hash join build first?",
      options: ["A hash table of the smaller side, in memory", "A sorted copy of both sides", "An index on disk"],
      answer: 0,
      why: "It loads one side into a lookup table, then streams the other side past it, one lookup per row.",
    },
    {
      q: "What does a merge join need?",
      options: ["Both sides sorted on the join key", "A hash table", "An outer side of one row"],
      answer: 0,
      why: "It walks two sorted inputs side by side; the inputs come sorted from an index or from a Sort step.",
    },
  ],
};
