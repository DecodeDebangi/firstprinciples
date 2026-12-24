/** Lesson 36: a foreign key refuses rows that point nowhere, and ON DELETE says what happens when the target goes. */
import type { SqlLessonData, SqlTable } from "../types";
import { customers, orders, riders } from "../world";
import { and, choose, ORDER_KEYS } from "./build";

const ADMIN = "Support desk";
const C = 1;
const R = 3;
const name = (id: number) => customers.rows.find((r) => r[0] === id)![1] as string;
const ordersOf = (id: number) => orders.rows.filter((r) => r[C] === id).map((r) => r[0]);
const without = (t: SqlTable, id: number): SqlTable => ({ ...t, rows: t.rows.filter((r) => r[0] !== id) });
const at = (t: SqlTable, id: number) => t.rows.findIndex((r) => r[0] === id);

const BUSY = 1; // has orders
const FREE = customers.rows.find((r) => ordersOf(r[0] as number).length === 0)![0] as number;
const LEAVING = 4; // one order, no wallet
const RIDER = 1;
const c1 = without(customers, FREE);
const c2 = without(c1, LEAVING);
const lost = ordersOf(LEAVING);
const o1: SqlTable = { ...orders, rows: orders.rows.filter((r) => !lost.includes(r[0])) };
const theirRides = o1.rows.flatMap((r, i) => (r[R] === RIDER ? [i] : []));
const o2: SqlTable = { ...o1, rows: o1.rows.map((r) => (r[R] === RIDER ? [r[0], r[1], r[2], null, r[4], r[5]] : r)) };
const riderName = riders.rows.find((r) => r[0] === RIDER)![1] as string;
const refused = (note: string) => ({ title: ADMIN, state: "error" as const, note });

const cascade = "ALTER TABLE orders\n  DROP CONSTRAINT orders_customer_id_fkey,\n  ADD FOREIGN KEY (customer_id)\n    REFERENCES customers (id)\n    ON DELETE CASCADE;";
const leave = `DELETE FROM customers\nWHERE id = ${LEAVING};`;
const setNull = "ALTER TABLE orders\n  DROP CONSTRAINT orders_rider_id_fkey,\n  ADD FOREIGN KEY (rider_id)\n    REFERENCES riders (id)\n    ON DELETE SET NULL;";
const fire = `DELETE FROM riders\nWHERE id = ${RIDER};`;

export const lesson: SqlLessonData = {
  slug: "foreign-keys-and-on-delete",
  title: "Foreign keys and ON DELETE",
  brief: "A foreign key makes a column point at a real row in another table. Postgres refuses an order for a dish that doesn't exist, and refuses to delete a customer who still has orders, unless ON DELETE says what to do instead.",
  steps: [
    {
      title: "Keys that point",
      say: "Each order's customer_id, dish_id and rider_id is the id of a row in another table. orders was made with REFERENCES on those columns: a foreign key, a rule that the row pointed at must exist.",
      table: orders,
      show: ORDER_KEYS,
      test: [1, 2, 3],
      app: { title: ADMIN, state: "empty" },
    },
    {
      title: "An order for no dish",
      say: "There is no dish 9, so the order would point at nothing. The foreign key on dish_id refuses it.",
      query: "INSERT INTO orders\nVALUES (7, 2, 9, NULL, 1,\n        '2026-12-23 07:00:00+00');",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [2],
      error: 'insert or update on table "orders" violates foreign key constraint "orders_dish_id_fkey"',
      app: refused("That dish isn't on the menu."),
      ask: { q: "dishes has ids 1 to 5. What happens to an order with dish_id 9?", ...choose(["It's added, pointing at nothing", "It's refused with an error", "dish_id is set to NULL"], "It's refused with an error") },
    },
    {
      title: "Deleting what others point at",
      say: `The rule works from the other side too. Orders ${and(ordersOf(BUSY))} belong to ${name(BUSY)}, so deleting customer ${BUSY} would leave them pointing at no one. By default (NO ACTION), the DELETE is refused.`,
      query: `DELETE FROM customers\nWHERE id = ${BUSY};`,
      wire: "to-app",
      table: customers,
      lit: [at(customers, BUSY)],
      error: 'update or delete on table "customers" violates foreign key constraint "orders_customer_id_fkey" on table "orders"',
      app: refused(`${name(BUSY)} still has orders.`),
    },
    {
      title: `Nothing points at ${name(FREE)}`,
      say: `${name(FREE)} has no orders and no wallet, so nothing points at customer ${FREE}: the DELETE goes through.`,
      query: `DELETE FROM customers\nWHERE id = ${FREE}\nRETURNING name;`,
      wire: "to-db",
      table: customers,
      before: true,
      gone: [at(customers, FREE)],
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: "Deleted",
      say: `${c1.rows.length} customers left. RETURNING shows who was removed.`,
      query: `DELETE FROM customers\nWHERE id = ${FREE}\nRETURNING name;`,
      wire: "to-app",
      table: c1,
      result: { cols: ["name"], rows: [[name(FREE)]] },
      app: { title: ADMIN, state: "list", items: c1.rows.map((r) => ({ name: String(r[1]), sub: String(r[2]) })) },
    },
    {
      title: "ON DELETE CASCADE",
      say: "Sometimes the rows pointing at a deleted row should go with it. Swap the customer_id rule for one with ON DELETE CASCADE: deleting a customer now deletes their orders too.",
      query: cascade,
      wire: "to-db",
      table: orders,
      show: ORDER_KEYS,
      test: [C],
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: `${name(LEAVING)} leaves`,
      say: `${name(LEAVING)} closes the account. Customer ${LEAVING} is deleted, and nothing refuses it now.`,
      query: leave,
      wire: "to-db",
      table: c1,
      before: true,
      gone: [at(c1, LEAVING)],
      app: { title: ADMIN, state: "waiting" },
      ask: { q: `With ON DELETE CASCADE, what happens to order ${lost[0]} when customer ${LEAVING} is deleted?`, ...choose(["It's deleted too", "Its customer_id becomes NULL", "The DELETE is refused"], "It's deleted too") },
    },
    {
      title: "The cascade",
      say: `In the same statement, Postgres follows the key: order ${and(lost)} pointed at customer ${LEAVING}, so it is deleted as well. One DELETE removed rows from two tables.`,
      query: leave,
      wire: "to-db",
      table: orders,
      show: ORDER_KEYS,
      test: [C],
      before: true,
      gone: lost.map((id) => at(orders, id as number)),
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: "ON DELETE SET NULL",
      say: "For riders, a deleted rider's old orders should stay, just with no rider. ON DELETE SET NULL does that, so rider_id must allow NULL, which it does.",
      query: setNull,
      wire: "to-db",
      table: o1,
      show: ORDER_KEYS,
      test: [R],
      lit: theirRides,
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: `${riderName} leaves`,
      say: `${riderName} stops riding. Deleting rider ${RIDER} keeps orders ${and(theirRides.map((i) => o1.rows[i][0]))} and sets their rider_id to NULL. CASCADE, SET NULL or refusing (the default): pick per key, by what the rows mean.`,
      query: fire,
      wire: "to-app",
      table: o2,
      show: ORDER_KEYS,
      test: [R],
      changed: theirRides.map((i): [number, number] => [i, R]),
      app: { title: ADMIN, state: "list", items: o2.rows.map((r) => ({ name: `Order ${r[0]}`, sub: r[R] === null ? "no rider" : `rider ${r[R]}` })) },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Point a key at a row that isn't there, or delete a row that others point at.",
    queries: [
      "SELECT conname, pg_get_constraintdef(oid) AS rule\nFROM pg_constraint\nWHERE conrelid = 'orders'::regclass\n  AND contype = 'f';",
      { sql: "UPDATE orders\nSET rider_id = 7\nWHERE id = 2;", fails: true, because: "orders_rider_id_fkey" },
      { sql: "DELETE FROM dishes\nWHERE id = 2;", fails: true, because: "violates foreign key constraint" },
      "DELETE FROM riders\nWHERE id = 3\nRETURNING *;",
    ],
  },
  quiz: [
    {
      q: "orders.dish_id REFERENCES dishes (id). Which change does Postgres refuse?",
      options: ["Deleting a dish that orders point at", "Deleting an order", "Adding a dish"],
      answer: 0,
      why: "Deleting the dish would leave orders pointing at nothing; by default the DELETE is refused.",
    },
    {
      q: "What does ON DELETE CASCADE do?",
      options: ["Deletes the rows pointing at a deleted row", "Sets their key to NULL", "Refuses the delete"],
      answer: 0,
      why: "The delete flows on to every row that pointed at the deleted one.",
    },
    {
      q: "Why might a rider's key use ON DELETE SET NULL rather than CASCADE?",
      options: ["Past orders should stay even when the rider leaves", "SET NULL is faster", "CASCADE doesn't work on riders"],
      answer: 0,
      why: "CASCADE would delete the orders themselves; SET NULL keeps them and only forgets the rider.",
    },
  ],
};
