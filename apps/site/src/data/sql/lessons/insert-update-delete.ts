/** Lesson 34: the three statements that change rows: INSERT adds, UPDATE changes, DELETE removes. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { dishes } from "../world";
import { and, choose, every, list, rupees, scan } from "./build";

const ADMIN = "Menu admin";
const K = 2;
const P = 3;
const NEW: Cell[] = [6, "Veg pulao", "Green Bowl", 130, true];
const KITCHEN = "Spice Box";
const RAISE = 10;

const added: SqlTable = { ...dishes, rows: [...dishes.rows, NEW] };
const hit = every(added.rows.length).filter((i) => added.rows[i][K] === KITCHEN);
const raised: SqlTable = { ...dishes, rows: added.rows.map((r, i) => (hit.includes(i) ? [r[0], r[1], r[2], (r[P] as number) + RAISE, r[4]] : r)) };
const gone = raised.rows.findIndex((r) => r[0] === NEW[0]);
const trimmed: SqlTable = { ...dishes, rows: raised.rows.filter((_, i) => i !== gone) };

const menu = (t: SqlTable) => list(ADMIN, { cols: [], rows: t.rows }, (r) => String(r[1]), (r) => `${r[2]} · ${rupees(r[P])}`);
const insert = `INSERT INTO dishes (id, name, kitchen, price, veg)\nVALUES (${NEW[0]}, '${NEW[1]}', '${NEW[2]}', ${NEW[P]}, ${NEW[4]});`;
const update = `UPDATE dishes\nSET price = price + ${RAISE}\nWHERE kitchen = '${KITCHEN}'\nRETURNING id, name, price;`;
const del = `DELETE FROM dishes\nWHERE id = ${NEW[0]}\nRETURNING id, name;`;

const scanned = scan({
  table: added, query: update, before: true, pick: [P], test: [K], cols: ["id", "name", "price"],
  decide: (r, i) => {
    const pass = r[K] === KITCHEN;
    return {
      pass,
      text: `kitchen = '${r[K]}'`,
      verdict: pass ? `${r[P]} → ${(r[P] as number) + RAISE}` : "unchanged",
      out: [r[0], r[1], (r[P] as number) + RAISE],
      changed: hit.filter((j) => j <= i).map((j): [number, number] => [j, P]),
    };
  },
  title: (r, i, c) => (c.pass ? `${r[1]}: ${r[P]} → ${(r[P] as number) + RAISE}` : `${r[1]}: not ${KITCHEN}`),
  say: (r, i, c) => (c.pass
    ? `${r[1]} is from ${KITCHEN}, so WHERE is true: its price becomes ${r[P]} + ${RAISE} = ${(r[P] as number) + RAISE}. RETURNING hands the new row back.`
    : `${r[1]} is from ${r[K]}: WHERE is false, so UPDATE leaves the row alone.`),
  app: { title: ADMIN, state: "waiting" },
});

export const lesson: SqlLessonData = {
  slug: "insert-update-delete",
  title: "INSERT, UPDATE, DELETE",
  brief: "INSERT adds rows, UPDATE changes the rows its WHERE picks, DELETE removes them. UPDATE and DELETE read the table the same way SELECT does, so the WHERE decides everything.",
  steps: [
    {
      title: "INSERT adds a row",
      say: `Green Bowl adds ${NEW[1]} to the menu. INSERT names the columns, then VALUES gives one value per column, in the same order.`,
      query: insert,
      wire: "to-db",
      table: dishes,
      before: true,
      app: { title: ADMIN, state: "waiting" },
    },
    {
      title: "The new row",
      say: `There are ${added.rows.length} dishes now. Postgres replies INSERT 0 1: one row added. With nothing asked back, no rows come back.`,
      query: insert,
      wire: "to-app",
      table: added,
      lit: [added.rows.length - 1],
      app: menu(added),
    },
    {
      title: "UPDATE reads every row",
      say: `${KITCHEN} raises its prices by ₹${RAISE}. UPDATE walks the table like a SELECT: WHERE picks the rows and SET says what to change. RETURNING asks for the changed rows back.`,
      query: update,
      wire: "to-db",
      table: added,
      before: true,
      pick: [P],
      test: [K],
      app: { title: ADMIN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: `${hit.length} prices changed`,
      say: `${and(hit.map((i) => raised.rows[i][1]))} cost ₹${RAISE} more; the other rows weren't touched. The phone gets the RETURNING rows, so it doesn't have to ask again.`,
      query: update,
      wire: "to-app",
      table: raised,
      changed: hit.map((i): [number, number] => [i, P]),
      result: scanned.result,
      app: menu(raised),
    },
    {
      title: "DELETE removes rows",
      say: `The pulao didn't sell. DELETE FROM dishes WHERE id = ${NEW[0]} removes just that row; RETURNING shows what was removed.`,
      query: del,
      wire: "to-db",
      table: raised,
      before: true,
      test: [0],
      gone: [gone],
      app: { title: ADMIN, state: "waiting" },
      ask: { q: `How many rows will DELETE FROM dishes WHERE id = ${NEW[0]} remove?`, ...choose(["0", "1", String(raised.rows.length)], "1") },
    },
    {
      title: "Gone",
      say: `Back to ${trimmed.rows.length} dishes. There is no undo: the row is gone unless you put it back with another INSERT.`,
      query: del,
      wire: "to-app",
      table: trimmed,
      result: { cols: ["id", "name"], rows: [[NEW[0], NEW[1]]] },
      app: menu(trimmed),
    },
    {
      title: "Forget the WHERE",
      say: `Without WHERE, UPDATE changes every row: all ${trimmed.rows.length} prices become 0. Run SELECT with the same WHERE first to see which rows you'll hit, or wrap it in a transaction (the last lesson of this chapter) so you can take it back.`,
      query: "UPDATE dishes\nSET price = 0;",
      wire: "to-db",
      table: trimmed,
      before: true,
      changed: every(trimmed.rows.length).map((i): [number, number] => [i, P]),
      app: { title: ADMIN, state: "waiting" },
      ask: { q: "What does UPDATE dishes SET price = 0; change?", ...choose(["Nothing: it needs a WHERE", "Every row", "The first row"], "Every row") },
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres, in your browser: changes last until you press Reset. RETURNING * shows the rows a change touched.",
    queries: [
      "INSERT INTO customers (id, name, area, referred_by)\nVALUES (7, 'Nisha', 'HSR Layout', 6)\nRETURNING *;",
      "UPDATE orders\nSET rider_id = 3\nWHERE rider_id IS NULL\nRETURNING id, rider_id;",
      "DELETE FROM customers\nWHERE area = 'Koramangala' AND id NOT IN (SELECT customer_id FROM orders)\nRETURNING name;",
      { sql: "DELETE FROM dishes\nWHERE id = 1;", fails: true, because: "violates foreign key constraint" },
    ],
  },
  quiz: [
    {
      q: "What does UPDATE dishes SET price = price + 10 WHERE kitchen = 'Spice Box' change?",
      options: ["The price of every Spice Box dish", "Every dish's price", "One Spice Box dish"],
      answer: 0,
      why: "WHERE picks the rows; SET changes them. Every row where WHERE is true is changed.",
    },
    {
      q: "What does RETURNING do on an INSERT, UPDATE or DELETE?",
      options: ["Sends back the rows it changed", "Undoes the change", "Checks the change first"],
      answer: 0,
      why: "RETURNING turns the changed rows into a result, like a SELECT of them.",
    },
    {
      q: "What does DELETE FROM dishes; with no WHERE delete?",
      options: ["Every row", "Nothing", "The table itself"],
      answer: 0,
      why: "Without WHERE every row matches. The table stays, empty; DROP TABLE is what removes a table.",
    },
  ],
};
