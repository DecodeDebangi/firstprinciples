/** Lesson 53: a stored copy makes a read cheap and must be kept in sync; some "copies" are really different facts. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, dishes, orders } from "../world";
import { choose } from "./build";

const APP = "Admin";
const CNT = customers.cols.length;
const countFor = (rows: Cell[][], id: Cell) => rows.filter((o) => o[1] === id).length;
const live: Cell[][] = customers.rows.map((c) => [c[1], countFor(orders.rows, c[0])]);
const SLIM = [0, 1, CNT]; // id, name, order_count
const withCount = (counts: (id: Cell) => number): SqlTable => ({ ...customers, cols: [...customers.cols, "order_count"], rows: customers.rows.map((c) => [...c, counts(c[0])]) });
const o7: Cell[] = [7, 3, 5, null, 1, "2026-12-22 12:00:00+00"];
const o8: Cell[] = [8, 3, 1, null, 2, "2026-12-22 13:00:00+00"];
const orders7: SqlTable = { ...orders, rows: [...orders.rows, o7] };
const orders8 = [...orders.rows, o7, o8];
const MEERA = customers.rows.findIndex((c) => c[0] === 3);
const stored = withCount((id) => countFor(orders.rows, id));
const repaired = withCount((id) => countFor(orders7.rows, id));
const counted = withCount((id) => countFor(orders8, id));
const price = (id: Cell) => dishes.rows.find((d) => d[0] === id)![3] as number;
const PAID = orders.cols.length;
const NEWPRICE = 130;
const paid: SqlTable = { ...orders, cols: [...orders.cols, "price_paid"], rows: orders8.map((o) => [...o, price(o[2])]) };
const rajmaOrders = orders8.filter((o) => o[2] === 1).map((o) => o[0]);
const kitchenOf = (id: Cell) => dishes.rows.find((d) => d[0] === id)![2] as string;
const sales = new Map<string, number>();
for (const o of orders8) sales.set(kitchenOf(o[2]), (sales.get(kitchenOf(o[2])) ?? 0) + (o[4] as number) * price(o[2]));
const kitchenSales: SqlTable = { name: "kitchen_sales", cols: ["kitchen", "sales"], rows: [...sales.entries()].sort((a, b) => a[0].localeCompare(b[0])) };
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: APP, state, items: state === "list" ? [] : undefined, note });
const insert = (o: Cell[]) => `INSERT INTO orders\n  (id, customer_id, dish_id, qty, placed_at)\nVALUES (${o[0]}, ${o[1]}, ${o[2]}, ${o[4]},\n  '${o[5]}');`;

export const lesson: SqlLessonData = {
  slug: "when-to-denormalise",
  title: "When to denormalise",
  brief: "Sometimes the normalised answer is too slow to work out on every page view, so you store a copy of it. Every copy can go stale, so each one needs exactly one thing keeping it in sync. And some values that look like copies are really separate facts that must not follow the original.",
  steps: [
    {
      title: "Count it when asked",
      say: "Normalised, a customer's order count is stored nowhere: it's worked out by counting their orders each time it's asked for. With 6 orders that's nothing. On a profile page opened a million times a day, over years of orders, that count is redone every single time.",
      query: "SELECT c.name, COUNT(o.id) AS orders\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.id\nGROUP BY c.id, c.name\nORDER BY c.id;",
      wire: "to-app",
      table: customers,
      result: { cols: ["name", "orders"], rows: live },
      app: { title: "Profiles", state: "list", items: live.map((r) => ({ name: String(r[0]), sub: `${r[1]} orders` })) },
    },
    {
      title: "Store the count",
      say: "Denormalising: keep the answer in a column, order_count, so a profile reads one cell instead of counting. Fill it once from the real orders.",
      query: "ALTER TABLE customers ADD COLUMN\n  order_count integer NOT NULL DEFAULT 0;\nUPDATE customers AS c SET order_count = (\n  SELECT COUNT(*) FROM orders AS o\n  WHERE o.customer_id = c.id);",
      wire: "to-db",
      table: stored,
      show: SLIM,
      pick: [CNT],
      changed: stored.rows.flatMap((r, i): [number, number][] => (r[CNT] ? [[i, CNT]] : [])),
      app: admin("order_count filled in"),
    },
    {
      title: "A copy goes stale",
      say: "Meera places a first order. The insert goes into orders, and nothing tells customers. Meera's order_count still says 0. Two places now disagree about the same fact, and the profile shows the wrong one.",
      query: `${insert(o7)}\nSELECT order_count FROM customers\nWHERE id = 3;`,
      wire: "to-app",
      table: orders7,
      lit: [orders7.rows.length - 1],
      result: { cols: ["order_count"], rows: [[0]] },
      app: admin("Meera: 0 orders (really 1)"),
      ask: { q: "Meera now has one order. What does Meera's order_count say?", ...choose(["0", "1"], "0") },
    },
    {
      title: "Repair the copy",
      say: "First put Meera's count right by hand. That fixes today, but the next insert would break it again: nothing owns the copy yet.",
      query: "UPDATE customers\nSET order_count = 1\nWHERE id = 3;",
      wire: "to-db",
      table: repaired,
      show: SLIM,
      changed: [[MEERA, CNT]],
      app: admin("Meera: 1 order"),
    },
    {
      title: "One owner for the copy",
      say: "Give the copy an owner: a trigger, a function Postgres runs after every insert into orders, which adds 1 to that customer's count. No app code can forget it, because the app never does it.",
      query: "CREATE FUNCTION count_order()\nRETURNS trigger AS $$\nBEGIN\n  UPDATE customers\n  SET order_count =\n      order_count + 1\n  WHERE id = NEW.customer_id;\n  RETURN NEW;\nEND $$ LANGUAGE plpgsql;\nCREATE TRIGGER orders_counted\nAFTER INSERT ON orders\nFOR EACH ROW\nEXECUTE FUNCTION count_order();",
      wire: "to-db",
      table: repaired,
      show: SLIM,
      pick: [CNT],
      app: admin("Trigger added on orders"),
    },
    {
      title: "The next order counts itself",
      say: "Meera orders again. The insert only touches orders, yet Meera's count goes to 2: the trigger did it, inside the same transaction. Deleting orders would need a matching AFTER DELETE trigger, or the count would drift the other way.",
      query: insert(o8),
      wire: "to-db",
      table: counted,
      show: SLIM,
      changed: [[MEERA, CNT]],
      app: admin("Meera: 2 orders"),
    },
    {
      title: "A copy that's really a fact",
      say: `Orders find their price by joining to dishes. Store the price paid on each order, then raise Rajma chawal to ₹${NEWPRICE}. Orders ${rajmaOrders.join(", ")} keep ₹${price(1)}: that's what was charged. This isn't a copy to keep in sync. The price then and the price now are different facts, and the order must remember the first one.`,
      query: `ALTER TABLE orders\n  ADD COLUMN price_paid integer;\nUPDATE orders AS o\nSET price_paid = d.price\nFROM dishes AS d\nWHERE d.id = o.dish_id;\nUPDATE dishes SET price = ${NEWPRICE}\nWHERE id = 1;`,
      wire: "to-db",
      table: paid,
      show: [0, 2, 4, PAID],
      pick: [PAID],
      changed: paid.rows.map((_, i): [number, number] => [i, PAID]),
      app: admin(`Rajma chawal: now ₹${NEWPRICE}; old orders keep ₹${price(1)}`),
    },
    {
      title: "A report, worked out ahead",
      say: "Sales per kitchen means reading every order. A materialized view runs the query once and stores the rows, so reading the report is instant. Its answer is as old as the last REFRESH MATERIALIZED VIEW: fine for a nightly report, never for a wallet balance.",
      query: "CREATE MATERIALIZED VIEW kitchen_sales AS\nSELECT d.kitchen,\n       SUM(o.qty * o.price_paid) AS sales\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\nGROUP BY d.kitchen;",
      wire: "to-db",
      table: kitchenSales,
      app: { title: "Reports", state: "list", items: kitchenSales.rows.map((r) => ({ name: String(r[0]), sub: `₹${r[1]}` })) },
    },
    {
      title: "The rule",
      say: "Normalise first. Store a copy only when a read is measurably too slow, and give every copy one owner that keeps it true: a trigger, or a refresh on a schedule that the screen admits to ('updated nightly'). Values that must not change later, like the price paid, aren't copies at all: store them.",
      table: kitchenSales,
      app: admin("Each copy has one owner"),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Store a report as a materialized view, add an order and refresh it, and compare the stored answer with a live count.",
    queries: [
      "CREATE MATERIALIZED VIEW IF NOT EXISTS dish_counts AS\nSELECT dish_id, COUNT(*) AS orders\nFROM orders GROUP BY dish_id;\nSELECT * FROM dish_counts ORDER BY dish_id;",
      "INSERT INTO orders (id, customer_id, dish_id, qty, placed_at)\nVALUES (9, 6, 2, 1, now());\nCREATE MATERIALIZED VIEW IF NOT EXISTS dish_counts AS\nSELECT dish_id, COUNT(*) AS orders\nFROM orders GROUP BY dish_id;\nREFRESH MATERIALIZED VIEW dish_counts;\nSELECT * FROM dish_counts ORDER BY dish_id;",
      "SELECT c.name, COUNT(o.id) AS orders\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.id\nGROUP BY c.id, c.name\nORDER BY c.id;",
    ],
  },
  quiz: [
    {
      q: "You store order_count on customers. What can go wrong?",
      options: ["An order is added and nothing updates the count, so it shows the wrong number", "Counting gets slower", "Customers can't be deleted"],
      answer: 0,
      why: "A stored copy only stays right if something updates it on every change. Without an owner, like a trigger, it goes stale.",
    },
    {
      q: "Why store price_paid on each order, even though dishes has a price?",
      options: ["The price charged then is a different fact from the price now", "To make joins faster", "Because dishes can be deleted"],
      answer: 0,
      why: "When the dish's price changes, old orders must still show what was charged. That's history, not a copy to keep in sync.",
    },
    {
      q: "When is a materialized view's answer up to date?",
      options: ["As of its last REFRESH", "Always", "Never"],
      answer: 0,
      why: "It stores the query's rows when it's made or refreshed, and doesn't change on its own after that.",
    },
  ],
};
