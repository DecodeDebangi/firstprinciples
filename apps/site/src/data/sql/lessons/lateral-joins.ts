/** Lesson 67: LATERAL lets a subquery in FROM use the row next to it: the latest order per customer, one row per plate. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { choose, list, matches, scan } from "./build";

const AT = 5;
const sub = (limit: number) => `  SELECT o.id, o.placed_at FROM orders AS o\n  WHERE o.customer_id = c.id\n  ORDER BY o.placed_at DESC LIMIT ${limit}\n) AS l`;
const plainSql = "SELECT c.name, l.id\nFROM customers AS c\nCROSS JOIN (\n  SELECT o.id FROM orders AS o\n  WHERE o.customer_id = c.id\n  ORDER BY o.placed_at DESC LIMIT 1\n) AS l;";
const crossSql = `SELECT c.name, l.id, l.placed_at\nFROM customers AS c\nCROSS JOIN LATERAL (\n${sub(1)};`;
const leftSql = `SELECT c.name, l.id, l.placed_at\nFROM customers AS c\nLEFT JOIN LATERAL (\n${sub(1)} ON true\nORDER BY c.id;`;
const twoSql = `SELECT c.name, l.id, l.placed_at\nFROM customers AS c\nCROSS JOIN LATERAL (\n${sub(2)}\nORDER BY c.id, l.placed_at DESC;`;
const platesSql = "SELECT o.id, d.name, p.plate\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\nCROSS JOIN LATERAL generate_series(1, o.qty)\n  AS p (plate)\nORDER BY o.id, p.plate;";

/** A customer's orders (rows of orders), newest first. */
const newest = (cid: Cell) => matches(orders, "customer_id", cid).sort((a, b) => (orders.rows[b][AT] as string).localeCompare(orders.rows[a][AT] as string));
const latest = (n: number) => customers.rows.flatMap((c) => newest(c[0]).slice(0, n).map((i) => [c[1], orders.rows[i][0], orders.rows[i][AT]]));
const left: Cell[][] = customers.rows.map((c) => { const i = newest(c[0])[0]; return i === undefined ? [c[1], null, null] : [c[1], orders.rows[i][0], orders.rows[i][AT]]; });
const day = (t: Cell) => String(t).slice(5, 16);
const name = (id: Cell) => dishes.rows.find((d) => d[0] === id)![1];
const plates: Cell[][] = orders.rows.flatMap((o) => Array.from({ length: o[4] as number }, (_, k) => [o[0], name(o[2]), k + 1]));

const walk = scan({
  table: customers,
  as: "c",
  query: crossSql,
  cols: ["name", "id", "placed_at"],
  join: { table: orders, as: "o", show: [0, 1, AT] },
  show: [0, 1],
  test: [0],
  decide: (c) => {
    const mine = newest(c[0]);
    if (!mine.length) return { pass: false, text: `customer ${c[0]}: the subquery returns no rows`, verdict: "no row to pair with" };
    const top = orders.rows[mine[0]];
    return { pass: true, text: `customer ${c[0]}: newest of ${mine.length} is order ${top[0]}`, out: [c[1], top[0], top[AT]], match: mine };
  },
  title: (c, _i, ch) => `${c[1]}: ${ch.pass ? "order " + (ch.out![1]) : "none"}`,
  say: (c, i, ch) => ch.pass
    ? `For ${c[1]} the subquery runs with c.id = ${c[0]}, finds ${newest(c[0]).length === 1 ? "one order" : `orders ${newest(c[0]).map((j) => orders.rows[j][0]).join(" and ")}`}, sorts newest first and keeps order ${ch.out![1]}.${i === 0 ? " LATERAL is what lets it see c: the subquery runs again for every customer." : ""}`
    : `${c[1]} has no orders, so the subquery returns nothing, and CROSS JOIN has nothing to pair ${c[1]} with: the row drops out.`,
  app: { title: "Last orders", state: "waiting" },
});

export const lesson: SqlLessonData = {
  slug: "lateral-joins",
  title: "LATERAL joins",
  brief: "A subquery in FROM normally runs once, on its own. Put LATERAL in front and it runs once per row of the table before it, and can use that row's columns. That's the neat way to get \"the latest order for each customer\", or to turn one row into several.",
  steps: [
    {
      title: "A subquery can't see the row",
      say: "The screen wants each customer's latest order. A subquery that sorts their orders and keeps one looks right, but Postgres refuses: a subquery in FROM is planned on its own, before any customer is read, so c.id means nothing inside it.",
      query: plainSql,
      wire: "to-app",
      table: customers,
      as: "c",
      show: [0, 1],
      error: 'invalid reference to FROM-clause entry for table "c"',
      app: { title: "Last orders", state: "error", note: "Couldn't load." },
    },
    ...walk.steps.map((s, k) => (k === 1 ? { ...s, ask: { q: "Rohan has orders 2 and 6. Which one does the subquery keep?", ...choose(["Order 6, the newest", "Order 2, the first", "Both"], "Order 6, the newest") } } : s)),
    {
      title: "CROSS JOIN LATERAL, done",
      say: `${walk.result.rows.length} customers have a latest order. Meera and Dev, with none, are missing: CROSS JOIN LATERAL works like an inner join and drops a row whose subquery comes back empty.`,
      query: crossSql,
      wire: "to-app",
      table: customers,
      as: "c",
      show: [0, 1],
      result: walk.result,
      app: list("Last orders", walk.result, (r) => String(r[0]), (r) => `Order ${r[1]} · ${day(r[2])}`),
    },
    {
      title: "LEFT JOIN LATERAL keeps everyone",
      say: "LEFT JOIN LATERAL keeps the customer with NULLs when the subquery finds nothing, as LEFT JOIN does. It needs an ON, and ON true is enough: the subquery already did the matching.",
      query: leftSql,
      wire: "to-app",
      table: customers,
      as: "c",
      show: [0, 1],
      lines: [2, 6],
      result: { cols: ["name", "id", "placed_at"], rows: left },
      app: { title: "Last orders", state: "list", items: left.map((r) => ({ name: String(r[0]), sub: r[1] === null ? "No orders yet" : `Order ${r[1]} · ${day(r[2])}` })) },
    },
    {
      title: "The latest two",
      say: "Change LIMIT 1 to LIMIT 2 and each customer brings up to two rows. This is the top-N-per-group query again, without a window function: on a big table, with an index on (customer_id, placed_at), each subquery reads just two index entries.",
      query: twoSql,
      wire: "to-app",
      table: customers,
      as: "c",
      show: [0, 1],
      lines: [5],
      result: { cols: ["name", "id", "placed_at"], rows: latest(2) },
      app: list("Recent orders", { cols: [], rows: latest(2) }, (r) => String(r[0]), (r) => `Order ${r[1]} · ${day(r[2])}`),
      ask: { q: "Asha has 2 orders and Kabir has 1. How many rows do they bring with LIMIT 2?", ...choose(["3", "4", "2"], "3") },
    },
    {
      title: "One row becomes several",
      say: `The kitchen prints one sticker per plate. generate_series(1, o.qty) makes the numbers 1 to qty for each order, and LATERAL lets it read o.qty. A function in FROM may always use the tables before it, so LATERAL is optional here, but it says what's going on. ${orders.rows.length} orders become ${plates.length} stickers.`,
      query: platesSql,
      wire: "to-app",
      table: orders,
      as: "o",
      show: [0, 2, 4],
      pick: [4],
      result: { cols: ["id", "name", "plate"], rows: plates },
      app: { title: "Stickers", state: "list", items: plates.map((r) => ({ name: `Order ${r[0]} · plate ${r[2]}`, sub: String(r[1]) })) },
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Get each dish's latest order, or each customer's biggest one.",
    queries: [
      "SELECT d.name, l.id, l.placed_at\nFROM dishes AS d\nLEFT JOIN LATERAL (\n  SELECT o.id, o.placed_at FROM orders AS o\n  WHERE o.dish_id = d.id\n  ORDER BY o.placed_at DESC LIMIT 1\n) AS l ON true;",
      "SELECT c.name, b.id, b.qty\nFROM customers AS c\nCROSS JOIN LATERAL (\n  SELECT id, qty FROM orders\n  WHERE customer_id = c.id\n  ORDER BY qty DESC LIMIT 1\n) AS b;",
      "SELECT d.name, s.size\nFROM dishes AS d\nCROSS JOIN LATERAL unnest(ARRAY['half', 'full']) AS s (size);",
    ],
  },
  quiz: [
    {
      q: "What does LATERAL let a subquery in FROM do?",
      options: ["Use columns of the tables before it", "Run only once", "Skip the join condition"],
      answer: 0,
      why: "With LATERAL the subquery runs once per row on its left and can read that row; without it, it can't refer to them.",
    },
    {
      q: "A customer's LATERAL subquery returns no rows. What does CROSS JOIN LATERAL do with the customer?",
      options: ["Drops them", "Keeps them with NULLs", "Raises an error"],
      answer: 0,
      why: "CROSS JOIN pairs a row with every subquery row, and there are none. LEFT JOIN LATERAL ... ON true keeps them.",
    },
    {
      q: "Which question is LATERAL with ORDER BY and LIMIT a natural fit for?",
      options: ["The latest 3 orders of each customer", "The total of all orders", "Customers with no orders"],
      answer: 0,
      why: "The subquery runs per customer, so its ORDER BY ... LIMIT 3 picks the top 3 of each one.",
    },
  ],
};
