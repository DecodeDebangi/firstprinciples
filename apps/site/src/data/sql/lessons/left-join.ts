/** Lesson 11: LEFT JOIN keeps every row of the left table, filling NULLs where nothing matches. */
import type { Cell, SqlLessonData } from "../types";
import { customers, orders, riders } from "../world";
import { ORDER_KEYS, and, choose, every, list, matches, scan } from "./build";

const SCREEN = "Customers";
const query = "SELECT customers.name, orders.id\nFROM customers\nLEFT JOIN orders\n  ON orders.customer_id = customers.id;";
const join = { table: orders, show: ORDER_KEYS, pick: [0], test: [1] };

const scanned = scan({
  table: customers, query, pick: [1], test: [0], cols: ["name", "id"], join,
  decide: (r) => {
    const m = matches(orders, "customer_id", r[0]);
    return m.length
      ? { pass: true, text: `${m.length} ${m.length === 1 ? "order has" : "orders have"} customer_id ${r[0]}`, verdict: `${m.length} ${m.length === 1 ? "row" : "rows"}`, outs: m.map((k) => [r[1], orders.rows[k][0]]), match: m }
      : { pass: true, text: `no order has customer_id ${r[0]}`, verdict: "kept, with NULL", outs: [[r[1], null]], match: [] };
  },
  title: (r, i, c) => `${r[1]}: ${c.match!.length} ${c.match!.length === 1 ? "order" : "orders"}`,
  say: (r, i, c, kept) => {
    const m = c.match!;
    let s = m.length > 1
      ? `${r[1]} matches ${m.length} orders, ${and(m.map((k) => orders.rows[k][0]))}, so ${r[1]} appears ${m.length === 2 ? "twice" : `${m.length} times`}: once per order.`
      : m.length === 1
        ? `${r[1]} matches one order, ${orders.rows[m[0]][0]}: one row.`
        : `No order has customer_id ${r[0]}. An inner join would drop ${r[1]}; LEFT JOIN keeps ${r[1]} once and fills the orders columns with NULL.`;
    if (i === customers.rows.length - 1) s += ` The result has ${kept} rows for ${customers.rows.length} customers.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const everyone = scanned.result;
const none = everyone.rows.filter((r) => r[1] === null);
const noneSkip = customers.rows.flatMap((r, i) => (none.some((n) => n[0] === r[1]) ? [] : [i]));
const withRider: Cell[][] = orders.rows.map((r) => [r[0], r[3] === null ? null : riders.rows[matches(riders, "id", r[3])[0]][1]]);
const unassigned = withRider.filter((r) => r[1] === null).map((r) => r[0]);

export const lesson: SqlLessonData = {
  slug: "left-join",
  title: "LEFT JOIN and the missing rows",
  brief: "An inner join drops rows with no partner. LEFT JOIN keeps every row of the first table and fills the gaps with NULL, which also finds who's missing.",
  steps: [
    {
      title: "Every customer",
      say: "The admin screen lists every customer with their orders, including people who haven't ordered yet. LEFT JOIN keeps every row of the left table, the one after FROM, whether or not anything matches it in the other table.",
      query,
      wire: "to-db",
      table: customers,
      pick: [1],
      test: [0],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: `${everyone.rows.length} rows`,
      say: `${everyone.rows.length} rows go back, and every customer is there at least once. ${and(none.map((r) => r[0]))} come with NULL where an order id would be, so the app shows "No orders yet".`,
      query,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      join,
      result: everyone,
      app: list(SCREEN, everyone, (r) => String(r[0]), (r) => (r[1] === null ? "No orders yet" : `Order ${r[1]}`)),
    },
    {
      title: "Who hasn't ordered?",
      say: `The NULLs answer a new question: customers with no orders are exactly the rows where orders.id IS NULL. ${and(none.map((r) => r[0]))}: the app can send them a first-order coupon.`,
      query: query.replace(";", "\nWHERE orders.id IS NULL;"),
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      skip: noneSkip,
      join,
      result: { cols: ["name", "id"], rows: none },
      app: list("First-order coupon", { cols: [], rows: none }, (r) => String(r[0]), () => "No orders yet"),
      ask: { q: "Which rows does WHERE orders.id IS NULL keep?", ...choose(["Customers with no orders", "Orders with no customer", "None"], "Customers with no orders") },
    },
    {
      title: "Orders without a rider",
      say: `Same idea the other way round: every order, with its rider if it has one. Orders ${and(unassigned)} have rider_id NULL, which matches no rider, so riders.name comes back NULL and the app shows "Finding a rider…".`,
      query: "SELECT orders.id, riders.name\nFROM orders\nLEFT JOIN riders\n  ON riders.id = orders.rider_id;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      pick: [0],
      test: [3],
      done: every(orders.rows.length),
      join: { table: riders, pick: [1], test: [0] },
      result: { cols: ["id", "name"], rows: withRider },
      app: list("Today's orders", { cols: [], rows: withRider }, (r) => `Order ${r[0]}`, (r) => (r[1] === null ? "Finding a rider…" : String(r[1]))),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres with all four tables. Compare JOIN with LEFT JOIN on the same query. RIGHT JOIN is LEFT JOIN with the tables swapped: it keeps every row of the second table.",
    queries: [
      "SELECT customers.name, orders.id\nFROM customers\nJOIN orders\n  ON orders.customer_id = customers.id;",
      "SELECT customers.name, orders.id\nFROM orders\nRIGHT JOIN customers\n  ON orders.customer_id = customers.id;",
      "SELECT riders.name, orders.id\nFROM riders\nLEFT JOIN orders\n  ON orders.rider_id = riders.id;",
    ],
  },
  quiz: [
    {
      q: "customers LEFT JOIN orders: a customer has 3 orders. How many rows does that customer get?",
      options: ["1", "3", "4"],
      answer: 1,
      why: "Each matching order makes its own row, so 3 rows. LEFT JOIN only changes what happens when there are none.",
    },
    {
      q: "And a customer with no orders?",
      options: ["Not in the result", "One row, with NULL in the orders columns"],
      answer: 1,
      why: "LEFT JOIN keeps every row of the left table; with no partner, the right side's columns are NULL.",
    },
    {
      q: "In a LEFT JOIN b, which table keeps every row?",
      options: ["a, the table before LEFT JOIN", "b, the table after it", "Both"],
      answer: 0,
      why: "The left table is the one written first. Keeping every row of both is a different join, FULL JOIN.",
    },
  ],
};
