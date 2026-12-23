/** Lesson 14: EXISTS asks "is there any matching row?"; NOT EXISTS, and why NOT IN breaks on NULL. */
import type { Cell, SqlLessonData } from "../types";
import { customers, orders, riders } from "../world";
import { ORDER_KEYS, and, choose, every, list, matches, scan, where } from "./build";

const SCREEN = "Customers";
const existsQuery = "SELECT name\nFROM customers\nWHERE EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.customer_id = customers.id\n);";
const join = { table: orders, show: ORDER_KEYS, pick: [0], test: [1] };

const scanned = scan({
  table: customers, query: existsQuery, pick: [1], test: [0], cols: ["name"], join,
  decide: (r) => {
    const m = matches(orders, "customer_id", r[0]);
    return m.length
      ? { pass: true, text: `an order has customer_id ${r[0]}: true`, verdict: "exists: kept", match: m.slice(0, 1) }
      : { pass: false, text: `no order has customer_id ${r[0]}: false`, verdict: "none: left out", match: [] };
  },
  title: (r, i, c) => `${r[1]}: ${c.pass ? "yes" : "no"}`,
  say: (r, i, c, kept) => {
    const m = matches(orders, "customer_id", r[0]);
    let s = m.length > 1
      ? `${r[1]} has orders, so EXISTS is true at the first one it finds, order ${orders.rows[m[0]][0]}. It stops looking there: ${r[1]} is kept once, however many orders there are.`
      : m.length
        ? `${r[1]} has order ${orders.rows[m[0]][0]}: EXISTS is true, kept.`
        : `No order has customer_id ${r[0]}, so EXISTS is false and ${r[1]} is left out.`;
    if (i === customers.rows.length - 1) s += ` ${kept} customers, each listed once.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const ordered = scanned.result;
const repeat = customers.rows.filter((r) => matches(orders, "customer_id", r[0]).length > 1).map((r) => r[1]);
const never = where(customers, [1], (r) => matches(orders, "customer_id", r[0]).length === 0);
const riderIds = orders.rows.map((r) => r[3]);
const idle = riders.rows.filter((r) => !riderIds.includes(r[0]));
const idleName = idle[0][1];
const idleId = idle[0][0];
const notInList = riderIds.map((v) => (v === null ? "NULL" : v)).join(", ");
const idleResult = where(riders, [1], (r) => !riderIds.includes(r[0]));
const empty = { cols: ["name"], rows: [] as Cell[][] };

export const lesson: SqlLessonData = {
  slug: "exists-and-not-exists",
  title: "EXISTS and NOT EXISTS",
  brief: "Sometimes you don't want the matching rows, only whether there are any. EXISTS answers yes or no for each row, and NOT EXISTS is the safe way to find what's missing.",
  steps: [
    {
      title: "Has this customer ordered?",
      say: "The app wants each customer who has ordered at least once, listed once. A JOIN would list Asha twice, once per order. EXISTS asks a yes-or-no question for each customer: does the inner query find any row? SELECT 1 is a habit: EXISTS only cares whether a row comes back, not what's in it.",
      query: existsQuery,
      wire: "to-db",
      table: customers,
      pick: [1],
      test: [0],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: `${ordered.rows.length} customers`,
      say: `${ordered.rows.length} names go back, each once, though ${and(repeat)} have more than one order. That's the difference from a JOIN: EXISTS filters the customers, it doesn't pair them with orders.`,
      query: existsQuery,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      skip: scanned.skip,
      join,
      result: ordered,
      app: list("Have ordered", ordered, (r) => String(r[0]), () => "✓"),
    },
    {
      title: "NOT EXISTS",
      say: `NOT EXISTS flips it: customers for whom the inner query finds nothing. ${and(never.result.rows.map((r) => r[0]))}, the same people the LEFT JOIN … IS NULL trick found.`,
      query: existsQuery.replace("WHERE EXISTS", "WHERE NOT EXISTS"),
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      skip: never.skip,
      join,
      result: never.result,
      app: list("First-order coupon", never.result, (r) => String(r[0]), () => "No orders yet"),
    },
    {
      title: "The NOT IN trap",
      say: `The list from orders is ${notInList}. For ${idleName}, ${idleId} NOT IN that list means ${idleId} <> 1 AND ${idleId} <> 2 AND … ${idleId} <> NULL, and ${idleId} <> NULL is unknown. So the whole test is unknown and ${idleName} is dropped. Zero rows, and no error to warn you.`,
      query: "SELECT name\nFROM riders\nWHERE id NOT IN (\n  SELECT rider_id\n  FROM orders\n);",
      wire: "to-app",
      table: riders,
      pick: [1],
      test: [0],
      done: every(riders.rows.length),
      skip: every(riders.rows.length),
      join: { table: orders, show: ORDER_KEYS, pick: [3], test: [3] },
      result: empty,
      app: { title: "Idle riders", state: "list", items: [], note: "No riders found." },
      ask: { q: `${idleName} (rider ${idleId}) hasn't delivered anything. How many riders does this NOT IN query return?`, ...choose(["0", "1", "3"], "0") },
    },
    {
      title: "NOT EXISTS gets it right",
      say: `NOT EXISTS checks one order at a time, and an order with rider_id NULL simply doesn't match, so ${idleName} comes back. Prefer NOT EXISTS whenever the inner column can hold NULL.`,
      query: "SELECT name\nFROM riders\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.rider_id = riders.id\n);",
      wire: "to-app",
      table: riders,
      pick: [1],
      test: [0],
      done: every(riders.rows.length),
      skip: idleResult.skip,
      join: { table: orders, show: ORDER_KEYS, pick: [3], test: [3] },
      result: idleResult.result,
      app: list("Idle riders", idleResult.result, (r) => String(r[0]), () => "No deliveries yet"),
    },
  ],
  tryIt: {
    table: "riders",
    say: "Real Postgres with all four tables. See NOT IN fail quietly, then fix it two ways: NOT EXISTS, or leaving the NULLs out of the list.",
    queries: [
      "SELECT name\nFROM riders\nWHERE id NOT IN (\n  SELECT rider_id\n  FROM orders\n);",
      "SELECT name\nFROM riders\nWHERE id NOT IN (\n  SELECT rider_id\n  FROM orders\n  WHERE rider_id IS NOT NULL\n);",
      "SELECT name\nFROM riders\nWHERE EXISTS (\n  SELECT 1\n  FROM orders\n  WHERE orders.rider_id = riders.id\n);",
    ],
  },
  quiz: [
    {
      q: "Asha has 2 orders. How many times does WHERE EXISTS (her orders) list her?",
      options: ["Once", "Twice"],
      answer: 0,
      why: "EXISTS is a yes-or-no test on each customer row, so a customer is kept once or not at all.",
    },
    {
      q: "Why did id NOT IN (SELECT rider_id FROM orders) return no riders?",
      options: ["The list from orders contained NULL", "Every rider has deliveries", "NOT IN only works on text"],
      answer: 0,
      why: "x <> NULL is unknown, so with a NULL in the list, NOT IN is never true for any rider.",
    },
    {
      q: "What does SELECT 1 inside EXISTS mean?",
      options: ["Nothing special: EXISTS only checks whether any row comes back", "Send the number 1 to the app", "Check only the first order"],
      answer: 0,
      why: "EXISTS ignores what the inner query selects. SELECT 1 is just a short, common way to write it.",
    },
  ],
};
