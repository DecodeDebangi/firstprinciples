/** Lesson 49: one big sheet repeats facts, so its copies drift apart; split it so each fact lives in one place. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, dishes, orders } from "../world";
import { choose } from "./build";

const APP = "Admin";
const cust = (id: Cell) => customers.rows.find((r) => r[0] === id)!;
const dish = (id: Cell) => dishes.rows.find((r) => r[0] === id)!;
const cols = ["order_id", "customer", "area", "dish", "price"];
const WHO = [0, 1, 2, 3]; // the columns about who and where
const WHAT = [0, 3, 4]; // the columns about the dish
const AREA = 2;
const base: Cell[][] = orders.rows.map((o) => [o[0], cust(o[1])[1], cust(o[1])[2], dish(o[2])[1], dish(o[2])[3]]);
const sheet = (rows: Cell[][]): SqlTable => ({ name: "order_sheet", cols, rows });
const s0 = sheet(base);
const asha = base.flatMap((r, i) => (r[1] === "Asha" ? [i] : []));
const moved = base.map((r) => (r[0] === 3 ? r.map((v, j) => (j === AREA ? "HSR Layout" : v)) : r));
const s1 = sheet(moved);
const curry = moved.findIndex((r) => r[3] === "Chicken curry rice");
const s2 = sheet(moved.filter((_, i) => i !== curry));
const s3 = sheet([...s2.rows, [null, null, null, "Poha", 80]]);
const home = customers.rows.map((r) => (r[0] === 1 ? r.map((v, j) => (j === AREA ? "HSR Layout" : v)) : r));
const custMoved: SqlTable = { ...customers, rows: home };
const ashaOrders: Cell[][] = orders.rows.filter((o) => o[1] === 1).map((o) => [o[0], "Asha", "HSR Layout"]);
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: APP, state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "normalisation-in-plain-words",
  title: "Normalisation in plain words",
  brief: "Keeping everything in one big sheet means writing the same fact again and again. Copies drift apart, deleting a row can erase the only record of something, and some facts have nowhere to go. Normalising means splitting the data so each fact is written exactly once.",
  steps: [
    {
      title: "Everything on one sheet",
      say: "Say the app kept orders like a spreadsheet: one row per order, with the customer's name and area and the dish's name and price written into it. Build that sheet from the real tables to see it.",
      query: "CREATE TABLE order_sheet AS\nSELECT o.id AS order_id, c.name AS customer,\n       c.area, d.name AS dish, d.price\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id;",
      wire: "to-db",
      table: s0,
      show: WHO,
      app: admin("Order sheet: 6 rows"),
    },
    {
      title: "The same fact, written twice",
      say: `Asha has two orders, so Asha's area, ${cust(1)[2]}, is written twice. Each dish's price is copied the same way, once per order of it. Every copy is another place where the facts can disagree.`,
      table: s0,
      show: WHO,
      lit: asha,
      test: [AREA],
      app: admin(`Asha's area is written in orders ${asha.map((i) => base[i][0]).join(" and ")}`),
    },
    {
      title: "Asha moves",
      say: "Asha moves to HSR Layout. A support agent looking at order 3 fixes the area there. The UPDATE works, but it changes only that one copy.",
      query: "UPDATE order_sheet\nSET area = 'HSR Layout'\nWHERE order_id = 3;",
      wire: "to-db",
      table: s1,
      show: WHO,
      changed: [[moved.findIndex((r) => r[0] === 3), AREA]],
      app: admin("Order 3: area changed to HSR Layout"),
    },
    {
      title: "Now Asha lives in two places",
      say: "Ask the sheet where Asha lives and it gives two answers: order 1 still says Koramangala. Nothing in the data says which one is right. This is an update anomaly: one real change needed many edits, and one was missed.",
      query: "SELECT DISTINCT customer, area\nFROM order_sheet\nWHERE customer = 'Asha';",
      wire: "to-app",
      table: s1,
      show: WHO,
      lit: asha,
      test: [AREA],
      result: { cols: ["customer", "area"], rows: [["Asha", "Koramangala"], ["Asha", "HSR Layout"]] },
      app: { title: APP, state: "table", table: { cols: ["customer", "area"], rows: [["Asha", "Koramangala"], ["Asha", "HSR Layout"]] } },
      ask: { q: "How many rows come back for Asha?", ...choose(["1", "2", "0"], "2") },
    },
    {
      title: "Deleting erases a price",
      say: `Rohan cancels order 2, so its row is deleted. It was the only order of Chicken curry rice, so the dish's price went with it: ask for it now and nothing comes back. This is a delete anomaly: removing one fact took another one with it.`,
      query: "DELETE FROM order_sheet\nWHERE order_id = 2;\nSELECT price FROM order_sheet\nWHERE dish = 'Chicken curry rice';",
      wire: "to-app",
      table: s1,
      show: WHAT,
      before: true,
      gone: [curry],
      result: { cols: ["price"], rows: [] },
      app: admin("Chicken curry rice: price unknown"),
    },
    {
      title: "A dish with no orders",
      say: "The kitchen adds Poha at ₹80. Nobody has ordered it yet, so the only way onto the sheet is a row that's mostly blanks, pretending to be an order. This is an insert anomaly: a fact can't be stored until some other fact exists.",
      query: "INSERT INTO order_sheet\n  (dish, price)\nVALUES ('Poha', 80);",
      wire: "to-db",
      table: s3,
      show: WHAT,
      app: admin("Poha saved as an order with no customer"),
    },
    {
      title: "Split it: one fact, one place",
      say: "The real tables don't have these problems. A customer's area is a fact about the customer, so it lives in one row of customers. Asha moving is one cell.",
      query: "UPDATE customers\nSET area = 'HSR Layout'\nWHERE id = 1;",
      wire: "to-db",
      table: custMoved,
      changed: [[0, AREA]],
      app: admin("Asha: area changed to HSR Layout"),
    },
    {
      title: "Every order sees the change",
      say: "Orders don't store the area at all; they store Asha's id, and a join looks the area up when it's asked. Both of Asha's orders now say HSR Layout, because there was only one copy to change.",
      query: "SELECT o.id, c.name, c.area\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nWHERE c.id = 1\nORDER BY o.id;",
      wire: "to-app",
      table: custMoved,
      lit: [0],
      test: [AREA],
      result: { cols: ["id", "name", "area"], rows: ashaOrders },
      app: { title: APP, state: "table", table: { cols: ["id", "name", "area"], rows: ashaOrders } },
    },
    {
      title: "The rule",
      say: "Each table is about one kind of thing (customers, dishes, orders). Every column is a fact about that thing, found by its key. A cell holds one value, never a list. Textbooks call these the first three normal forms; in practice, ask of each column: whose fact is this?",
      table: custMoved,
      app: admin("Customers, dishes and orders: each fact once"),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Rebuild the sheet as a join instead of a copy, move Asha, and add a dish nobody has ordered.",
    queries: [
      "SELECT o.id, c.name, c.area, d.name AS dish, d.price\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id;",
      "UPDATE customers SET area = 'HSR Layout' WHERE id = 1;\nSELECT o.id, c.area\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nWHERE c.id = 1;",
      "INSERT INTO dishes (id, name, kitchen, price, veg)\nVALUES (6, 'Poha', 'Green Bowl', 80, true);\nSELECT * FROM dishes;",
    ],
  },
  quiz: [
    {
      q: "A sheet stores each customer's area on every one of their orders. What goes wrong when a customer moves?",
      options: ["Every copy has to be changed, and a missed one leaves two different areas", "Nothing, since UPDATE changes every row", "The customer's orders are deleted"],
      answer: 0,
      why: "The area is written once per order, so one real change needs many edits. Miss one and the data disagrees with itself.",
    },
    {
      q: "Where should a dish's price live in a normalised design?",
      options: ["In one row of the dishes table", "On every order of that dish", "In the customers table"],
      answer: 0,
      why: "The price is a fact about the dish, so it belongs in the dish's own row, written once.",
    },
    {
      q: "Deleting the only order of a dish also loses the dish's price. What is this called?",
      options: ["A delete anomaly", "A foreign key", "An index"],
      answer: 0,
      why: "Removing one fact (the order) took another fact (the price) with it, because both were stored in the same row.",
    },
  ],
};
