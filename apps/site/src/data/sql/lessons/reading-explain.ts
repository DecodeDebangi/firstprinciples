/** Lesson 43: what EXPLAIN's numbers mean, where a cost comes from, and how to read a plan with several steps. */
import type { SqlLessonData, SqlStep } from "../types";
import { LOG_ROWS, logRows } from "../world";
import { choose, plan } from "./build";

const APP = "Reports";
const peek = logRows(3);
const n = (x: number) => x.toLocaleString("en-US");
/** Postgres's default cost settings, checked by this lesson's claims. */
const PAGE = 1;
const ROW = 0.01;
const CHECK = 0.0025;
const PAGES = 128;
const cost = PAGES * PAGE + LOG_ROWS * ROW + LOG_ROWS * CHECK;
const find = "SELECT *\nFROM order_log\nWHERE customer_id = 42;";
const seq = `Seq Scan on order_log  (cost=0.00..${cost.toFixed(2)} rows=40 width=24)`;

const join = "EXPLAIN\nSELECT c.name, count(*) AS orders\nFROM order_log AS o\nJOIN customers AS c ON c.id = o.customer_id\nGROUP BY c.name;";
/** The plan Postgres prints for `join` (verify checks every line). */
const joinPlan = [
  "HashAggregate  (cost=383.28..383.34 rows=6 width=13)",
  "  Group Key: c.name",
  "  ->  Hash Join  (cost=1.14..382.08 rows=240 width=5)",
  "        Hash Cond: (o.customer_id = c.id)",
  "        ->  Seq Scan on order_log o  (cost=0.00..328.00 rows=20000 width=4)",
  "        ->  Hash  (cost=1.06..1.06 rows=6 width=9)",
  "              ->  Seq Scan on customers c  (cost=0.00..1.06 rows=6 width=9)",
];
const at = (needle: string) => joinPlan.findIndex((l) => l.includes(needle));
const node = (title: string, say: string, hl: number[], extra: Partial<SqlStep> = {}): SqlStep => ({
  title, say, query: join, wire: "to-app", table: peek, total: LOG_ROWS, result: plan(joinPlan, hl), app: { title: APP, state: "waiting" }, ...extra,
});

export const lesson: SqlLessonData = {
  slug: "reading-explain",
  title: "Reading EXPLAIN",
  brief: "EXPLAIN shows the plan Postgres picked: a tree of steps, each with an estimated cost and row count. Read it from the most indented line outwards, and compare estimates with what really happened.",
  steps: [
    {
      title: "EXPLAIN only plans",
      say: "Plain EXPLAIN doesn't run the query; it shows the plan and the planner's guesses. cost=0.00..378.00 is the cost before the first row and the cost to finish, in made-up units. rows=40 is how many rows it expects, width=24 the bytes per row.",
      query: `EXPLAIN\n${find}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1],
      result: plan([seq, "  Filter: (customer_id = 42)"], [0]),
      app: { title: APP, state: "waiting" },
    },
    {
      title: `Where ${cost} comes from`,
      say: `The units are set so reading one page in order costs ${PAGE}. Handling a row costs ${ROW}, checking a condition ${CHECK}. So: ${PAGES} pages × ${PAGE} + ${n(LOG_ROWS)} rows × ${ROW} + ${n(LOG_ROWS)} checks × ${CHECK} = ${PAGES} + ${LOG_ROWS * ROW} + ${LOG_ROWS * CHECK} = ${cost}. The planner works out a cost like this for each way it could run the query and keeps the cheapest.`,
      query: `EXPLAIN\n${find}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1],
      result: plan([seq, "  Filter: (customer_id = 42)"], [0]),
      app: { title: APP, state: "waiting" },
      ask: { q: `A seq scan costs 1 per page plus 0.01 per row plus 0.0025 per check. With ${PAGES} pages and ${n(LOG_ROWS)} rows, what's the cost?`, ...choose([String(PAGES), String(cost), String(LOG_ROWS)], String(cost)) },
    },
    {
      title: "Guess vs what happened",
      say: "With ANALYZE, Postgres runs the query and prints the actual rows next to the estimate. Estimated 40, actual 40: the statistics are fresh. When the two are far apart, the planner chose with bad information, and that's the first thing to look for in a slow query.",
      query: `EXPLAIN (ANALYZE, TIMING OFF,\n         BUFFERS OFF, SUMMARY OFF)\n${find}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1],
      result: plan([`${seq} (actual rows=40.00 loops=1)`, "  Filter: (customer_id = 42)", `  Rows Removed by Filter: ${LOG_ROWS - 40}`], [0]),
      app: { title: APP, state: "waiting" },
    },
    node("A plan with several steps", "Orders per customer, joined to names. Now the plan is a tree: each -> is a step, and a step's input is the steps indented under it. Postgres starts from the most indented lines.", []),
    node("1. The deepest step", "The most indented line runs first: Seq Scan on customers reads the 6 customers. (Its cost is tiny: one page, six rows.)", [at("Seq Scan on customers")]),
    node("2. Build a hash table", "Hash puts those 6 customers into a hash table keyed by id. Postgres hashes the smaller side of a join, so lookups into it are cheap.", [at("->  Hash  (")]),
    node("3. Read the orders", `The other input of the join: Seq Scan reads all ${n(LOG_ROWS)} orders. No WHERE, so every row is needed; an index wouldn't help here.`, [at("Seq Scan on order_log")]),
    node("4. Join", "Hash Join looks each order's customer_id up in the hash table. Only orders of the 6 customers we have names for match: the planner expects 240 rows (6 customers × 40 orders), which is exactly right.", [at("Hash Join"), at("Hash Cond")]),
    node("5. Group, at the top", "Last, the top line: HashAggregate groups the 240 rows by name, 6 groups. The top line's total cost, 383.34, is the cost of the whole query.", [0, at("Group Key: c.name")], { app: { title: APP, state: "list", items: [], note: "Orders per customer: 6 rows" } }),
    node("Reading any plan", "So: start at the most indented steps, follow each into the step above it, and check rows= at each step against what you expect. A slow query usually shows one step doing far more work than it should.", [], { ask: { q: "Which line of a plan runs first?", ...choose(["The top line", "The most indented line"], "The most indented line") } }),
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Run EXPLAIN ANALYZE with all its numbers, timings included: they change on every run, but the plan shouldn't.",
    queries: [
      "EXPLAIN ANALYZE\nSELECT c.name, count(*) AS orders\nFROM order_log AS o\nJOIN customers AS c ON c.id = o.customer_id\nGROUP BY c.name;",
      "EXPLAIN\nSELECT *\nFROM order_log\nORDER BY placed_at\nLIMIT 10;",
      "SHOW seq_page_cost;",
    ],
  },
  claims: [
    { what: "a page read in order costs 1", sql: "SELECT current_setting('seq_page_cost');", expect: [[String(PAGE)]] },
    { what: "handling a row costs 0.01", sql: "SELECT current_setting('cpu_tuple_cost');", expect: [[String(ROW)]] },
    { what: "checking a condition costs 0.0025", sql: "SELECT current_setting('cpu_operator_cost');", expect: [[String(CHECK)]] },
    { what: "order_log fills 128 pages", sql: "SELECT pg_relation_size('order_log') / 8192;", expect: [[PAGES]] },
  ],
  quiz: [
    {
      q: "What does plain EXPLAIN (without ANALYZE) do?",
      options: ["Shows the plan and its estimates without running the query", "Runs the query and times it", "Makes the query faster"],
      answer: 0,
      why: "EXPLAIN alone only plans. Add ANALYZE to run the query and see what really happened.",
    },
    {
      q: "In which order do the steps of a plan run?",
      options: ["From the most indented lines outwards", "Top to bottom", "Bottom line only"],
      answer: 0,
      why: "Each step feeds the one it's indented under, so the deepest lines produce rows first.",
    },
    {
      q: "A step estimates rows=10 but actually returns 50,000. What does that suggest?",
      options: ["The planner chose with bad information, often stale statistics", "The query is fine", "The index is too big"],
      answer: 0,
      why: "Plans are chosen from estimates; when they're far off, the chosen plan may be a poor one. ANALYZE refreshes the statistics.",
    },
  ],
};
