/** Lesson 63: the planner estimates row counts from statistics ANALYZE gathers; columns that depend on each other fool it. */
import type { SqlLessonData } from "../types";
import { LOG_CUSTOMERS, LOG_ROWS, logRows } from "../world";
import { choose, plan } from "./build";

const n = (x: number) => x.toLocaleString("en-US");
const peek = logRows(3);
const DISHES = 5;
const PER_CUSTOMER = LOG_ROWS / LOG_CUSTOMERS;
const GUESS = PER_CUSTOMER / DISHES;
const BOTH = "SELECT *\nFROM order_log\nWHERE customer_id = 38\n  AND dish_id = 2;";
const ANALYZE_ROWS = "EXPLAIN (ANALYZE, TIMING OFF,\n         BUFFERS OFF, SUMMARY OFF)\n";
const FILTER = "  Filter: ((customer_id = 38) AND (dish_id = 2))";
const shown = (note: string) => ({ title: "Planner", state: "list" as const, items: [], note });

export const lesson: SqlLessonData = {
  slug: "statistics-and-estimates",
  title: "Statistics and estimates",
  brief: "Before running a query, the planner guesses how many rows each step will produce, and picks a plan from those guesses. The guesses come from statistics that ANALYZE collects: how many distinct values a column has, and which are most common. When two columns depend on each other, the guess can be far off, and Postgres can be taught the link.",
  steps: [
    {
      title: "A guess before reading anything",
      say: `Plain EXPLAIN plans without running. For orders of dish 2 it expects rows=${n(LOG_ROWS / DISHES)}, a fifth of the log, before reading a single row. Where does that number come from?`,
      query: "EXPLAIN\nSELECT * FROM order_log\nWHERE dish_id = 2;",
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [2],
      result: plan([`Seq Scan on order_log  (cost=0.00..378.00 rows=${LOG_ROWS / DISHES} width=24)`, "  Filter: (dish_id = 2)"], [0]),
      app: shown(`Expects ${n(LOG_ROWS / DISHES)} rows`),
    },
    {
      title: "What ANALYZE wrote down",
      say: `ANALYZE (which the seed ran, and autovacuum repeats) samples each column and stores a summary in pg_stats: ${DISHES} distinct dish_ids, each about 0.2 of the rows; 3 qty values, each about a third. 0.2 × ${n(LOG_ROWS)} = ${n(LOG_ROWS / DISHES)}: that's the estimate.`,
      query: "SELECT attname, n_distinct,\n  most_common_vals::text AS values,\n  most_common_freqs::text AS freqs\nFROM pg_stats\nWHERE tablename = 'order_log'\n  AND attname IN ('dish_id', 'qty')\nORDER BY attname;",
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [2, 3],
      result: { cols: ["attname", "n_distinct", "values", "freqs"], rows: [["dish_id", DISHES, "{1,2,3,4,5}", "{0.2,0.2,0.2,0.2,0.2}"], ["qty", 3, "{2,3,1}", "{0.33335,0.33335,0.3333}"]] },
      app: { title: "pg_stats", state: "table", table: { cols: ["column", "distinct"], rows: [["dish_id", DISHES], ["qty", 3]] } },
    },
    {
      title: "Two conditions, one wrong guess",
      say: `Customer 38's orders of dish 2. The planner knows customer 38 has about ${PER_CUSTOMER} orders, and that a fifth of orders are dish 2, so it multiplies: ${PER_CUSTOMER} × 0.2 = ${GUESS}. EXPLAIN ANALYZE shows both the guess and the truth: ${PER_CUSTOMER} rows. Every one of customer 38's orders is dish 2.`,
      query: `${ANALYZE_ROWS}${BOTH}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1, 2],
      result: plan([`Seq Scan on order_log  (cost=0.00..428.00 rows=${GUESS} width=24) (actual rows=${PER_CUSTOMER}.00 loops=1)`, FILTER, `  Rows Removed by Filter: ${LOG_ROWS - PER_CUSTOMER}`], [0]),
      app: shown(`Guessed ${GUESS}, really ${PER_CUSTOMER}`),
      ask: { q: `The planner expects ${PER_CUSTOMER} orders for customer 38, and 1 in 5 orders are dish 2. What does it guess for both?`, ...choose([String(GUESS), String(PER_CUSTOMER), "4,000"], String(GUESS)) },
    },
    {
      title: "Why the guess was wrong",
      say: "Multiplying assumes the two columns are independent. Here they aren't: in this log, a customer always orders the same dish, so knowing the customer tells you the dish. Real data is full of such links (city and postcode, brand and model). A guess that's 5 times too low can lead the planner to a plan that suits 8 rows and is slow for 40, or for 40,000.",
      table: peek,
      total: LOG_ROWS,
      test: [1, 2],
      app: shown("The columns move together"),
    },
    {
      title: "Teach it the link",
      say: `CREATE STATISTICS asks ANALYZE to also measure how much one column depends on another. After ANALYZE, the planner knows dish_id adds nothing once customer_id is known, and its estimate becomes ${PER_CUSTOMER}, exactly right.`,
      query: `CREATE STATISTICS log_customer_dish\n  (dependencies)\n  ON customer_id, dish_id FROM order_log;\nANALYZE order_log;\nEXPLAIN\n${BOTH}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [1, 2],
      result: plan([`Seq Scan on order_log  (cost=0.00..428.00 rows=${PER_CUSTOMER} width=24)`, FILTER], [0]),
      app: shown(`Now expects ${PER_CUSTOMER}`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Look at the statistics, compare guesses with the truth, and refresh them with ANALYZE.",
    queries: [
      "SELECT attname, n_distinct, null_frac\nFROM pg_stats\nWHERE tablename = 'orders';",
      "EXPLAIN ANALYZE\nSELECT * FROM order_log WHERE qty = 1 AND dish_id = 1;",
      "ANALYZE orders;\nSELECT relname, reltuples\nFROM pg_class\nWHERE relname IN ('orders', 'order_log');",
    ],
  },
  quiz: [
    {
      q: "Where does the planner's row estimate come from?",
      options: ["Statistics ANALYZE collected about each column", "Running the query first", "The number of indexes"],
      answer: 0,
      why: "ANALYZE samples the table and records counts and common values; the planner works from those, not from the data itself.",
    },
    {
      q: "Why did the planner guess 8 rows when there were 40?",
      options: ["It assumed customer and dish were independent, but they move together", "The statistics were deleted", "It can't count past 10"],
      answer: 0,
      why: "With two conditions it multiplies their fractions, which is only right when the columns are unrelated.",
    },
    {
      q: "What does CREATE STATISTICS … (dependencies) do?",
      options: ["Makes ANALYZE measure how one column depends on another", "Creates an index", "Runs the query faster immediately, without ANALYZE"],
      answer: 0,
      why: "It's an instruction to ANALYZE; the planner uses the new numbers after the next ANALYZE.",
    },
  ],
};
