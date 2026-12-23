/** Lesson 12: with LEFT JOIN, a test in WHERE drops unmatched rows; the same test in ON keeps them. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { ORDER_KEYS, and, choose, every, list, matches, scan } from "./build";

const SCREEN = "Rajma chawal fans";
const DISH = 1;
const dishName = dishes.rows[matches(dishes, "id", DISH)[0]][1];
const cols = ["name", "id", "dish_id"];
const base = "SELECT customers.name, orders.id, orders.dish_id\nFROM customers\nLEFT JOIN orders\n  ON orders.customer_id = customers.id";
const join = { table: orders, show: ORDER_KEYS, pick: [0, 2], test: [1, 2] };
const all = every(customers.rows.length);

// The plain LEFT JOIN, then WHERE on its rows.
const joined: Cell[][] = customers.rows.flatMap((c) => {
  const m = matches(orders, "customer_id", c[0]);
  return m.length ? m.map((k) => [c[1], orders.rows[k][0], orders.rows[k][2]]) : [[c[1], null, null]];
});
const afterWhere = joined.filter((r) => r[2] === DISH);
const whereSkip = customers.rows.flatMap((c, i) => (afterWhere.some((r) => r[0] === c[1]) ? [] : [i]));

const onQuery = `${base}\n AND orders.dish_id = ${DISH};`;
const scanned = scan({
  table: customers, query: onQuery, pick: [1], test: [0], cols, join,
  decide: (c) => {
    const theirs = matches(orders, "customer_id", c[0]);
    const m = theirs.filter((k) => orders.rows[k][2] === DISH);
    return {
      pass: true,
      text: `customer_id = ${c[0]} AND dish_id = ${DISH}: ${m.length} ${m.length === 1 ? "match" : "matches"}`,
      verdict: m.length ? `${m.length} row` : "kept, with NULL",
      outs: m.length ? m.map((k) => [c[1], orders.rows[k][0], orders.rows[k][2]]) : [[c[1], null, null]],
      match: m,
    };
  },
  title: (c, i, k) => `${c[1]}: ${k.match!.length ? "a match" : "no match"}`,
  say: (c, i, k, kept) => {
    const theirs = matches(orders, "customer_id", c[0]);
    const m = k.match!;
    let s = m.length && theirs.length > m.length
      ? `${c[1]} has ${theirs.length} orders, but only order ${orders.rows[m[0]][0]} is ${dishName}, so only it passes ON.`
      : m.length
        ? `${c[1]}'s order ${orders.rows[m[0]][0]} is ${dishName}: it passes ON.`
        : theirs.length
          ? `${c[1]} has an order, but not of ${dishName}, so nothing passes ON. LEFT JOIN still keeps ${c[1]}, with NULLs.`
          : `${c[1]} has no orders at all: no match, kept with NULLs.`;
    if (i === customers.rows.length - 1) s += ` ${kept} rows: every customer, each with their ${dishName} order or NULL.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const fans = (rows: Cell[][]) => list(SCREEN, { cols, rows }, (r) => String(r[0]), (r) => (r[1] === null ? "Hasn't tried it" : `Order ${r[1]}`));
const firstLeftOut = customers.rows.find((c) => !afterWhere.some((r) => r[0] === c[1]) && matches(orders, "customer_id", c[0]).length === 0)!;

export const lesson: SqlLessonData = {
  slug: "on-vs-where",
  title: "Filtering in ON vs WHERE",
  brief: "With a LEFT JOIN, the same test can keep or drop the unmatched rows depending on where you write it.",
  steps: [
    {
      title: "Start from the LEFT JOIN",
      say: `The admin screen wants every customer, plus their ${dishName} orders (dish_id ${DISH}) if they have any. Start from last lesson's LEFT JOIN: ${joined.length} rows, every customer at least once.`,
      query: `${base};`,
      table: customers,
      pick: [1],
      test: [0],
      done: all,
      join,
      result: { cols, rows: joined },
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "Test in WHERE",
      say: `WHERE runs after the join, on its ${joined.length} rows. ${firstLeftOut[1]}'s row has dish_id NULL, and NULL = ${DISH} is unknown, so it's dropped, along with everyone who never ordered ${dishName}. Only ${afterWhere.length} rows are left: the LEFT JOIN's whole point is undone.`,
      query: `${base}\nWHERE orders.dish_id = ${DISH};`,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: all,
      skip: whereSkip,
      join,
      result: { cols, rows: afterWhere },
      app: fans(afterWhere),
      ask: { q: `${firstLeftOut[1]} has no orders. Is ${firstLeftOut[1]} in the result once WHERE orders.dish_id = ${DISH} is added?`, ...choose(["Yes", "No"], "No") },
    },
    {
      title: "Test in ON",
      say: `Move the test into ON and it becomes part of deciding which orders match each customer. LEFT JOIN still keeps every customer, whatever ON says.`,
      query: onQuery,
      wire: "to-db",
      table: customers,
      pick: [1],
      test: [0],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: "Every customer stays",
      say: `${scanned.result.rows.length} rows go back. The screen shows who has tried ${dishName} and who hasn't, which is what it asked for. Rule of thumb: with LEFT JOIN, a test on the right table goes in ON if you want to keep the rows that don't match.`,
      query: onQuery,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: all,
      join,
      result: scanned.result,
      app: fans(scanned.result.rows),
    },
    {
      title: "INNER JOIN doesn't care",
      say: `With a plain JOIN, rows without a match are dropped anyway, so the test gives the same ${afterWhere.length} rows in ON or in WHERE. The difference only shows with LEFT JOIN.`,
      query: `SELECT customers.name, orders.id, orders.dish_id\nFROM customers\nJOIN orders\n  ON orders.customer_id = customers.id\n AND orders.dish_id = ${DISH};`,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: all,
      skip: whereSkip,
      join,
      result: { cols, rows: afterWhere },
      app: fans(afterWhere),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres with all four tables. Move the dish test between ON and WHERE, with LEFT JOIN and then with JOIN, and watch which customers disappear.",
    queries: [
      `${base}\nWHERE orders.dish_id = ${DISH};`,
      onQuery,
      `${base}\nWHERE orders.dish_id = ${DISH}\n   OR orders.id IS NULL;`,
    ],
  },
  quiz: [
    {
      q: "customers LEFT JOIN orders ON … WHERE orders.dish_id = 1. Is a customer with no orders kept?",
      options: ["Yes, with NULLs", "No"],
      answer: 1,
      why: "WHERE runs after the join. That customer's dish_id is NULL, NULL = 1 is unknown, and WHERE drops unknown rows.",
    },
    {
      q: "The same, but with AND orders.dish_id = 1 inside ON instead. Is that customer kept?",
      options: ["Yes, with NULLs", "No"],
      answer: 0,
      why: "In ON the test only decides which orders match. LEFT JOIN keeps every customer, matched or not.",
    },
    {
      q: "With a plain (inner) JOIN, does moving a test from WHERE into ON change the result?",
      options: ["No", "Yes"],
      answer: 0,
      why: "An inner join drops rows without a match either way, so the same rows survive.",
    },
  ],
};
