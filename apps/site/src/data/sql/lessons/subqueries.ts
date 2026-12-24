/** Lesson 22: a query inside a query, giving one value, a list, or a whole table. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { and, choose, every, list, matches, rupees, scan, where } from "./build";

const MENU = "Today's menu";
const query = "SELECT name, price\nFROM dishes\nWHERE price > (\n  SELECT AVG(price)\n  FROM dishes\n);";
const prices = dishes.rows.map((r) => r[3] as number);
const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
const chips = ["Above average"];

const scanned = scan({
  table: dishes, query, pick: [1, 3], test: [3], cols: ["name", "price"],
  decide: (r) => {
    const pass = (r[3] as number) > avg;
    return { pass, text: `${r[3]} > ${avg} is ${pass}` };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.pass ? "kept" : "left out"}`,
  say: (r, i, c, kept) => {
    const p = r[3] as number;
    let s = p === avg
      ? `${r[1]} costs exactly ${rupees(p)}, the average itself. ${p} > ${avg} is false: being average isn't above average.`
      : c.pass
        ? `${r[1]}, ${rupees(p)}: above ${avg}, kept.`
        : `${r[1]}, ${rupees(p)}: not above ${avg}, left out.`;
    if (i === dishes.rows.length - 1) s += ` ${kept} ${kept === 1 ? "dish beats" : "dishes beat"} the average.`;
    return s;
  },
  app: { title: MENU, state: "waiting", chips },
});

const DISH = 1;
const dishName = dishes.rows[matches(dishes, "id", DISH)[0]][1];
const buyerIds = [...new Set(orders.rows.filter((o) => o[2] === DISH).map((o) => o[1]))];
const buyers = where(customers, [1], (r) => buyerIds.includes(r[0]));
const perKitchen = [...new Set(dishes.rows.map((d) => d[2]))].map((k) => [k, dishes.rows.filter((d) => d[2] === k).length] as Cell[]);
const busy = perKitchen.filter((k) => (k[1] as number) >= 2);

export const lesson: SqlLessonData = {
  slug: "subqueries",
  title: "Subqueries",
  brief: "Some questions need an answer to another question first. A subquery is a query in brackets inside another one; it can stand for one value, a list, or a whole table.",
  steps: [
    {
      title: "Above average",
      say: "The menu wants dishes that cost more than average. That's two questions: what is the average, and which dishes beat it? The second needs the first's answer, so the first goes inside, in brackets: a subquery.",
      query,
      wire: "to-db",
      table: dishes,
      pick: [1, 3],
      test: [3],
      app: { title: MENU, state: "waiting", chips },
    },
    {
      title: "The inner query first",
      say: `The subquery doesn't depend on the outer one, so Postgres works it out once: AVG(price) is ${prices.reduce((a, b) => a + b, 0)} / ${prices.length} = ${avg}. The outer query then reads as WHERE price > ${avg}.`,
      query,
      lines: [3, 4],
      table: dishes,
      pick: [3],
      done: every(dishes.rows.length),
      draft: true,
      result: { cols: ["avg"], rows: [[avg]] },
      app: { title: MENU, state: "waiting", chips },
    },
    ...scanned.steps.map((s) => ({ ...s, lines: [2] })),
    {
      title: `${scanned.result.rows.length} above average`,
      say: `${and(scanned.result.rows.map((r) => r[0]))} goes back. A subquery that gives one value can go anywhere a single value can: in WHERE, in SELECT, in a calculation.`,
      query,
      wire: "to-app",
      table: dishes,
      pick: [1, 3],
      test: [3],
      done: every(dishes.rows.length),
      skip: scanned.skip,
      result: scanned.result,
      app: list(MENU, scanned.result, (r) => String(r[0]), (r) => rupees(r[1]), { chips }),
      ask: { q: `The average is ${rupees(avg)}. Is a dish costing exactly ${rupees(avg)} kept by price > the average?`, ...choose(["Yes", "No"], "No") },
    },
    {
      title: "A list for IN",
      say: `A subquery can also give a list. The inner query lists the customer_id of every ${dishName} order; IN keeps the customers whose id is in that list: ${and(buyers.result.rows.map((r) => r[0]))}.`,
      query: `SELECT name\nFROM customers\nWHERE id IN (\n  SELECT customer_id\n  FROM orders\n  WHERE dish_id = ${DISH}\n);`,
      wire: "to-app",
      table: customers,
      pick: [1],
      test: [0],
      done: every(customers.rows.length),
      skip: buyers.skip,
      result: buyers.result,
      app: list(`${dishName} fans`, buyers.result, (r) => String(r[0]), () => "has ordered it"),
    },
    {
      title: "A table in FROM",
      say: `Or a whole table. In FROM, a subquery is a table that exists only while this query runs, and it needs a name (AS k). Its column dishes can then be tested by WHERE, which a plain GROUP BY query would need HAVING for: ${and(busy.map((k) => k[0]))}.`,
      query: "SELECT kitchen, dishes\nFROM (\n  SELECT kitchen, COUNT(*) AS dishes\n  FROM dishes\n  GROUP BY kitchen\n) AS k\nWHERE dishes >= 2;",
      wire: "to-app",
      table: dishes,
      pick: [2],
      done: every(dishes.rows.length),
      result: { cols: ["kitchen", "dishes"], rows: busy },
      app: { title: "Kitchens", state: "list", items: busy.map((k) => ({ name: String(k[0]), sub: `${k[1]} dishes` })) },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Put a subquery in WHERE, in SELECT (one value per row), or in FROM. A subquery in WHERE with = must give exactly one value: one that gives several rows is an error.",
    queries: [
      "SELECT name, price,\n       price - (SELECT AVG(price) FROM dishes) AS above\nFROM dishes;",
      "SELECT name\nFROM dishes\nWHERE price = (SELECT MIN(price) FROM dishes);",
      "SELECT name\nFROM riders\nWHERE id IN (SELECT rider_id FROM orders);",
      { sql: "SELECT name\nFROM dishes\nWHERE price = (SELECT price FROM dishes);", fails: true, because: "more than one row" },
    ],
  },
  quiz: [
    {
      q: "In WHERE price > (SELECT AVG(price) FROM dishes), how many times does the subquery need to run?",
      options: ["Once", "Once per dish"],
      answer: 0,
      why: "It doesn't refer to the outer row, so its answer is the same for every dish and is worked out once.",
    },
    {
      q: "A subquery in FROM must have…",
      options: ["A name, given with AS", "An ORDER BY", "Exactly one row"],
      answer: 0,
      why: "The outer query reads it like a table, so it needs a name to refer to it by.",
    },
    {
      q: "WHERE id IN (subquery): what must the subquery return?",
      options: ["One column, any number of rows", "Exactly one row", "Every column of a table"],
      answer: 0,
      why: "IN checks the value against a list, so the subquery gives one column of values.",
    },
  ],
};
