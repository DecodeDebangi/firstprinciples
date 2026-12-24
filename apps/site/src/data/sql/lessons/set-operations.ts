/** Lesson 26: stacking two results with UNION (ALL), and keeping the overlap or the difference. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders, riders } from "../world";
import { and, choose, every, matches, ORDER_KEYS } from "./build";

const SCREEN = "Customer lists";
const RAJMA = 1;
const SPICE = dishes.rows.filter((d) => d[2] === "Spice Box").map((d) => d[0]);
const top = `SELECT customer_id\nFROM orders\nWHERE dish_id = ${RAJMA}`;
const bottom = `SELECT customer_id\nFROM orders\nWHERE dish_id IN (${SPICE.join(", ")})`;
const q = (op: string) => `${top}\n${op}\n${bottom};`;
const TOP = [0, 1, 2];
const BOTTOM = [4, 5, 6];

const rajmaRows = orders.rows.flatMap((o, i) => (o[2] === RAJMA ? [i] : []));
const spiceRows = orders.rows.flatMap((o, i) => (SPICE.includes(o[2]) ? [i] : []));
const a = rajmaRows.map((i) => orders.rows[i][1]);
const b = spiceRows.map((i) => orders.rows[i][1]);
const uniq = (xs: Cell[]) => [...new Set(xs)];
const col = (xs: Cell[]) => ({ cols: ["customer_id"], rows: xs.map((x) => [x]) });
const unionAll = [...a, ...b];
const union = uniq(unionAll);
const both = uniq(a).filter((x) => b.includes(x));
const onlyA = uniq(a).filter((x) => !b.includes(x));
const who = (ids: Cell[]) => and(ids.map((id) => `${id} (${customers.rows[matches(customers, "id", id)[0]][1]})`));
const dishName = dishes.rows[matches(dishes, "id", RAJMA)[0]][1];
const app = (ids: Cell[], title = SCREEN) => ({ title, state: "list" as const, items: ids.map((id) => ({ name: String(customers.rows[matches(customers, "id", id)[0]][1]), sub: `customer ${id}` })) });
const view = { table: orders, show: ORDER_KEYS, pick: [1], test: [2] };
const everyone: Cell[][] = [...customers.rows.map((c) => [c[1], "customer"]), ...riders.rows.map((r) => [r[1], "rider"])];

export const lesson: SqlLessonData = {
  slug: "set-operations",
  title: "UNION, INTERSECT and EXCEPT",
  brief: "Two queries with the same columns can be combined: stacked on top of each other, or compared to keep only what's in both, or only what's in one.",
  steps: [
    {
      title: "Two lists",
      say: `The marketing screen has two lists of customer ids: people who ordered ${dishName}, and people who ordered from Spice Box (dishes ${SPICE.join(" and ")}). UNION ALL puts one result under the other. Both halves must have the same number of columns, of matching types.`,
      query: q("UNION ALL"),
      wire: "to-db",
      lines: [3],
      ...view,
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "The top half",
      say: `The top query finds the ${dishName} orders and gives their customer_id: ${a.join(", ")}.`,
      query: q("UNION ALL"),
      lines: TOP,
      ...view,
      lit: rajmaRows,
      done: every(orders.rows.length),
      draft: true,
      result: col(a),
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "The bottom half",
      say: `The bottom query does the same for Spice Box: ${b.join(", ")}.`,
      query: q("UNION ALL"),
      lines: BOTTOM,
      ...view,
      lit: spiceRows,
      done: every(orders.rows.length),
      draft: true,
      result: col(b),
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "UNION ALL stacks",
      say: `UNION ALL keeps every row of both: ${unionAll.join(", ")}. Customer ${both[0]} is in both lists, so appears twice.`,
      query: q("UNION ALL"),
      wire: "to-app",
      lines: [3],
      ...view,
      done: every(orders.rows.length),
      result: col(unionAll),
      app: app(unionAll),
    },
    {
      title: "UNION drops repeats",
      say: `Plain UNION removes repeated rows, like DISTINCT: ${who(union)}. Use UNION ALL when repeats can't happen or should be kept: it skips the work of looking for them.`,
      query: q("UNION"),
      wire: "to-app",
      lines: [3],
      ...view,
      done: every(orders.rows.length),
      result: col(union),
      app: app(union, "Send a coupon"),
      ask: { q: "With plain UNION, how many rows come back?", ...choose([String(unionAll.length), String(union.length), String(both.length)], String(union.length)) },
    },
    {
      title: "INTERSECT: in both",
      say: `INTERSECT keeps only rows that appear in both halves: ${who(both)}, who ordered ${dishName} and from Spice Box.`,
      query: q("INTERSECT"),
      wire: "to-app",
      lines: [3],
      ...view,
      done: every(orders.rows.length),
      result: col(both),
      app: app(both, "Loves both"),
    },
    {
      title: "EXCEPT: in the first only",
      say: `EXCEPT keeps rows of the top half that aren't in the bottom half: ${who(onlyA)}, who ordered ${dishName} but never from Spice Box. Swap the halves and the answer changes; INTERSECT and UNION don't care about order.`,
      query: q("EXCEPT"),
      wire: "to-app",
      lines: [3],
      ...view,
      done: every(orders.rows.length),
      result: col(onlyA),
      app: app(onlyA, "Try Spice Box?"),
    },
    {
      title: "Different tables, same shape",
      say: `The halves can come from different tables, as long as the columns line up. Here every customer and rider in one list, with a label column made up on the spot: ${everyone.length} rows.`,
      query: "SELECT name, 'customer' AS kind\nFROM customers\nUNION ALL\nSELECT name, 'rider'\nFROM riders;",
      wire: "to-app",
      table: customers,
      pick: [1],
      done: every(customers.rows.length),
      join: { table: riders, pick: [1] },
      result: { cols: ["name", "kind"], rows: everyone },
      app: { title: "Everyone", state: "table", table: { cols: ["name", "kind"], rows: everyone } },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Swap the halves of EXCEPT, or stack names from two tables. Halves with a different number of columns are an error.",
    queries: [
      `${bottom}\nEXCEPT\n${top};`,
      "SELECT name FROM customers\nUNION\nSELECT name FROM riders\nORDER BY name;",
      { sql: "SELECT id, name FROM customers\nUNION\nSELECT name FROM riders;", fails: true, because: "same number of columns" },
    ],
  },
  quiz: [
    {
      q: "Top half gives 1, 2; bottom gives 2, 5. What does UNION ALL return?",
      options: ["1, 2, 2, 5", "1, 2, 5", "2"],
      answer: 0,
      why: "UNION ALL keeps every row of both halves, repeats included.",
    },
    {
      q: "Same halves. What does EXCEPT return?",
      options: ["1", "5", "1 and 5"],
      answer: 0,
      why: "EXCEPT keeps rows of the first half that aren't in the second: only 1.",
    },
    {
      q: "What must the two halves have in common?",
      options: ["The same number of columns, of matching types", "The same table", "The same number of rows"],
      answer: 0,
      why: "The rows are stacked column by column, so the columns have to line up.",
    },
  ],
};
