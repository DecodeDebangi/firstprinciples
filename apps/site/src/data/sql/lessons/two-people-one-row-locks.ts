/** Lesson 47: two people change the same row; the lost update, and two fixes: a conditional UPDATE and a row lock. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { orders, riders } from "../world";
import { choose, ORDER_KEYS } from "./build";

const R = 3;
const rider = (id: Cell) => riders.rows.find((r) => r[0] === id)![1] as string;
const A_RIDER = 1;
const B_RIDER = 2;
const FIRST = 4; // waiting for a rider
const SECOND = 6; // also waiting
const at = (t: SqlTable, id: number) => t.rows.findIndex((r) => r[0] === id);
const setRider = (t: SqlTable, id: number, rid: number): SqlTable => ({ ...t, rows: t.rows.map((r) => (r[0] === id ? [r[0], r[1], r[2], rid, r[4], r[5]] : r)) });
const aSet = setRider(orders, FIRST, A_RIDER);
const bSet = setRider(aSet, FIRST, B_RIDER);
const aSafe = setRider(bSet, SECOND, A_RIDER);
const read = (id: number) => `SELECT rider_id\nFROM orders\nWHERE id = ${id};`;
const assign = (id: number, rid: number) => `UPDATE orders\nSET rider_id = ${rid}\nWHERE id = ${id};`;
const safe = (id: number, rid: number) => `UPDATE orders\nSET rider_id = ${rid}\nWHERE id = ${id} AND rider_id IS NULL\nRETURNING id;`;
const phone = (who: "A" | "B", note: string, state: "list" | "waiting" | "error" = "list") => ({ title: `Dispatcher ${who}`, state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "two-people-one-row-locks",
  title: "Two people, one row: locks",
  brief: "When two people read a row and then both write it, the second write silently undoes the first: a lost update. Make the write check the row hasn't changed, or lock the row while you decide.",
  steps: [
    {
      title: "Two dispatchers, one order",
      say: `Order ${FIRST} is waiting for a rider (rider_id is NULL). Two dispatchers, A and B, both have it on screen, each about to assign a rider.`,
      table: orders,
      show: ORDER_KEYS,
      lit: [at(orders, FIRST)],
      test: [R],
      app: phone("A", `Order ${FIRST}: no rider yet`),
    },
    {
      title: "A checks",
      say: `A's app reads order ${FIRST}: no rider. A picks ${rider(A_RIDER)}.`,
      query: read(FIRST),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      lit: [at(orders, FIRST)],
      result: { cols: ["rider_id"], rows: [[null]] },
      app: phone("A", `Order ${FIRST}: no rider yet. Assign ${rider(A_RIDER)}?`),
    },
    {
      title: "B checks too",
      say: `A moment later, before A has saved, B's app runs the same read and gets the same answer: no rider. B picks ${rider(B_RIDER)}.`,
      query: read(FIRST),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      lit: [at(orders, FIRST)],
      result: { cols: ["rider_id"], rows: [[null]] },
      app: phone("B", `Order ${FIRST}: no rider yet. Assign ${rider(B_RIDER)}?`),
    },
    {
      title: `A assigns ${rider(A_RIDER)}`,
      say: `A saves. ${rider(A_RIDER)} gets a message and sets off for the kitchen.`,
      query: assign(FIRST, A_RIDER),
      wire: "to-app",
      table: aSet,
      show: ORDER_KEYS,
      changed: [[at(aSet, FIRST), R]],
      app: phone("A", `${rider(A_RIDER)} assigned to order ${FIRST}`),
    },
    {
      title: `B assigns ${rider(B_RIDER)}`,
      say: `B saves too. B's UPDATE has no idea A got there first: it overwrites ${rider(A_RIDER)} with ${rider(B_RIDER)}. Nothing failed, no error, and ${rider(A_RIDER)} is riding to a kitchen for an order that isn't theirs any more. That's a lost update.`,
      query: assign(FIRST, B_RIDER),
      wire: "to-app",
      table: bSet,
      show: ORDER_KEYS,
      changed: [[at(bSet, FIRST), R]],
      app: phone("B", `${rider(B_RIDER)} assigned to order ${FIRST}`),
      ask: { q: `A set order ${FIRST}'s rider to ${A_RIDER}, then B set it to ${B_RIDER}. What does the database hold?`, ...choose([`rider ${A_RIDER}`, `rider ${B_RIDER}`, "an error"], `rider ${B_RIDER}`) },
    },
    {
      title: "Fix 1: check in the UPDATE",
      say: `Put the check inside the write: set the rider only WHERE the order still has none. Checking and writing happen in one statement, so nothing can sneak in between. Order ${SECOND} is also waiting; A goes first and RETURNING shows the row was changed.`,
      query: safe(SECOND, A_RIDER),
      wire: "to-app",
      table: aSafe,
      show: ORDER_KEYS,
      changed: [[at(aSafe, SECOND), R]],
      lines: [2],
      result: { cols: ["id"], rows: [[SECOND]] },
      app: phone("A", `${rider(A_RIDER)} assigned to order ${SECOND}`),
    },
    {
      title: "B's UPDATE changes nothing",
      say: `B's identical UPDATE finds rider_id isn't NULL any more, so WHERE matches no row: 0 rows changed, nothing returned. B's app sees that and says the order was taken, instead of overwriting it.`,
      query: safe(SECOND, B_RIDER),
      wire: "to-app",
      table: aSafe,
      show: ORDER_KEYS,
      lit: [at(aSafe, SECOND)],
      lines: [2],
      result: { cols: ["id"], rows: [] },
      app: phone("B", `Order ${SECOND} was just taken by another dispatcher.`, "error"),
    },
    {
      title: "Fix 2: lock the row",
      say: `When the decision needs more than one statement, lock the row first. SELECT ... FOR UPDATE inside a transaction locks order ${SECOND} until COMMIT. If B runs the same SELECT ... FOR UPDATE now, B's query waits, then sees A's saved rider when A commits. Readers that don't ask for a lock aren't held up.`,
      query: `BEGIN;\nSELECT rider_id\nFROM orders\nWHERE id = ${SECOND}\nFOR UPDATE;`,
      wire: "to-app",
      table: aSafe,
      show: ORDER_KEYS,
      lit: [at(aSafe, SECOND)],
      lines: [4],
      result: { cols: ["rider_id"], rows: [[A_RIDER]] },
      app: phone("A", `Order ${SECOND} locked while you decide`),
    },
    {
      title: "Keep locks short",
      say: "COMMIT releases the lock. Hold row locks for as little as possible: never while waiting for a person to click. For a quick check-and-set, Fix 1 is simpler and holds no lock at all.",
      query: "COMMIT;",
      wire: "to-db",
      table: aSafe,
      show: ORDER_KEYS,
      app: phone("B", `Order ${SECOND} has a rider`),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres, one connection, so nothing here waits. Try the check-and-set pattern on another order.",
    queries: [
      "UPDATE orders\nSET rider_id = 3\nWHERE id = 4 AND rider_id IS NULL\nRETURNING id, rider_id;",
      "UPDATE wallets\nSET balance = balance - 100\nWHERE customer_id = 2 AND balance >= 100\nRETURNING balance;",
      "BEGIN;\nSELECT * FROM orders WHERE id = 6 FOR UPDATE;\nCOMMIT;",
    ],
  },
  quiz: [
    {
      q: "Two people read a row, then both update it. Without any check, what happens to the first update?",
      options: ["The second overwrites it, with no error", "Postgres rejects the second", "The two are merged"],
      answer: 0,
      why: "Each UPDATE just sets the new value; nothing tells the second writer the row changed since they read it.",
    },
    {
      q: "Why does UPDATE ... WHERE id = 6 AND rider_id IS NULL prevent the lost update?",
      options: ["The check and the change happen in one statement, so the second finds no row to change", "It locks the whole table", "It runs faster"],
      answer: 0,
      why: "Once the first writer sets a rider, the second UPDATE's WHERE matches nothing, and the app can see 0 rows changed.",
    },
    {
      q: "What does SELECT ... FOR UPDATE do to another transaction that runs the same SELECT ... FOR UPDATE?",
      options: ["It waits until the first commits or rolls back", "It fails at once", "It reads the old value"],
      answer: 0,
      why: "The row is locked; the second waits, then continues with the row as the first left it.",
    },
  ],
};
