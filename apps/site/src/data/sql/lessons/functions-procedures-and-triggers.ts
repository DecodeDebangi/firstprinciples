/** Lesson 66: your own functions, procedures that run several steps, and triggers that run on every change. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { dishes, orders, wallets } from "../world";
import { choose, rupees } from "./build";

const BAL = 2;
const price = (id: Cell) => dishes.rows.find((d) => d[0] === id)![3] as number;
const fee = (t: number) => (t < 150 ? 30 : t < 250 ? 20 : 0);
const fees: Cell[][] = orders.rows.map((o) => { const t = (o[4] as number) * price(o[2]); return [o[0], t, fee(t)]; });

const fnSql = "CREATE FUNCTION delivery_fee(total integer)\nRETURNS integer\nLANGUAGE sql IMMUTABLE\nRETURN CASE WHEN total < 150 THEN 30\n            WHEN total < 250 THEN 20\n            ELSE 0 END;";
const useSql = "SELECT o.id, o.qty * d.price AS total,\n  delivery_fee(o.qty * d.price) AS fee\nFROM orders AS o\nJOIN dishes AS d ON d.id = o.dish_id\nORDER BY o.id;";
const procSql = "CREATE PROCEDURE refund(w integer, amount integer)\nLANGUAGE plpgsql AS $$\nBEGIN\n  IF amount <= 0 THEN\n    RAISE EXCEPTION 'refund must be above 0';\n  END IF;\n  UPDATE wallets SET balance = balance + amount\n   WHERE id = w;\nEND $$;";
const logFnSql = "CREATE TABLE wallet_log (wallet_id integer,\n  old_balance integer, new_balance integer);\nCREATE FUNCTION log_balance() RETURNS trigger\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO wallet_log\n  VALUES (OLD.id, OLD.balance, NEW.balance);\n  RETURN NEW;\nEND $$;";
const trigSql = "CREATE TRIGGER wallet_changed\nAFTER UPDATE ON wallets\nFOR EACH ROW EXECUTE FUNCTION log_balance();\nCALL refund(3, 40);\nSELECT * FROM wallet_log;";

/** Wallets with `add` rupees added to wallet `id`. */
const topped = (t: SqlTable, id: number, add: number): SqlTable => ({ ...t, rows: t.rows.map((r) => (r[0] === id ? [r[0], r[1], (r[BAL] as number) + add] : r)) });
const W1 = 2;
const R1 = 50;
const after1 = topped(wallets, W1, R1);
const W2 = 3;
const R2 = 40;
const after2 = topped(after1, W2, R2);
const at = (id: number) => wallets.rows.findIndex((r) => r[0] === id);
const old2 = wallets.rows[at(W2)][BAL] as number;
const purse = (t: SqlTable) => ({ title: "Wallets", state: "list" as const, items: t.rows.map((r) => ({ name: `Wallet ${r[0]}`, sub: rupees(r[BAL]) })) });

export const lesson: SqlLessonData = {
  slug: "functions-procedures-and-triggers",
  title: "Functions, procedures and triggers",
  brief: "Postgres can keep code as well as data. A function turns a rule every app repeats into one name. A procedure runs several steps, and can refuse bad input. A trigger runs on its own every time a row changes.",
  steps: [
    {
      title: "Save a rule as a function",
      say: "Every app that shows a bill works out the delivery fee: ₹30 under ₹150, ₹20 under ₹250, free after that. CREATE FUNCTION saves that rule in the database under one name. IMMUTABLE promises the same total always gives the same fee, so Postgres may reuse the answer.",
      query: fnSql,
      wire: "to-db",
      table: orders,
      app: { title: "Bills", state: "empty", note: "delivery_fee saved" },
    },
    {
      title: "Call it like a built-in",
      say: `Now delivery_fee works like round() or upper(). Order 4 comes to ${rupees(fees[3][1])}, so it delivers free; order 3, ${rupees(fees[2][1])}, pays ₹30. Change the rule once and every query that calls it follows.`,
      query: useSql,
      wire: "to-app",
      table: orders,
      show: [0, 2, 4],
      pick: [4],
      result: { cols: ["id", "total", "fee"], rows: fees },
      app: { title: "Bills", state: "list", items: fees.map((r) => ({ name: `Order ${r[0]}: ${rupees(r[1])}`, sub: r[2] ? `Delivery ${rupees(r[2])}` : "Free delivery" })) },
      ask: { q: `Order 4 is 3 × ₹90. What does delivery_fee return for it?`, ...choose(["₹0", "₹20", "₹30"], "₹0") },
    },
    {
      title: "A procedure runs steps",
      say: "A refund has a rule (the amount must be above 0) and a change (add it to the wallet). A procedure holds both. It's written in PL/pgSQL, Postgres's own language with IF and variables. RAISE EXCEPTION stops it with an error, and undoes anything it did.",
      query: procSql,
      wire: "to-db",
      table: wallets,
      app: { title: "Support", state: "empty", note: "refund saved" },
    },
    {
      title: "CALL it",
      say: `CALL runs a procedure. Wallet ${W1} gets ₹${R1} back: ${rupees(wallets.rows[at(W1)][BAL])} becomes ${rupees(after1.rows[at(W1)][BAL])}. The support app sends one line, and the rule travels with it.`,
      query: `CALL refund(${W1}, ${R1});`,
      wire: "to-app",
      table: after1,
      changed: [[at(W1), BAL]],
      app: purse(after1),
    },
    {
      title: "Bad input is refused",
      say: "A refund of -50 would take money away. The IF catches it and RAISE EXCEPTION stops the procedure, so no app can skip the check, however it was written.",
      query: `CALL refund(${W1}, -${R1});`,
      wire: "to-app",
      table: after1,
      error: "refund must be above 0",
      app: { title: "Support", state: "error", note: "Refund must be above 0." },
      ask: { q: `CALL refund(${W1}, -${R1}): what happens to wallet ${W1}?`, ...choose(["Nothing: the call fails", `It drops by ₹${R1}`, "It becomes 0"], "Nothing: the call fails") },
    },
    {
      title: "A trigger's function",
      say: "Support wants a record of every balance change. A trigger function runs once per changed row and sees the row as it was (OLD) and as it is now (NEW). This one copies both balances into wallet_log.",
      query: logFnSql,
      wire: "to-db",
      table: after1,
      app: { title: "Support", state: "empty", note: "log_balance saved" },
    },
    {
      title: "Every change, logged",
      say: `CREATE TRIGGER attaches the function to wallets, after each UPDATE. Now a refund of ₹${R2} to wallet ${W2} also writes a log row, ${rupees(old2)} → ${rupees(old2 + R2)}, without the refund knowing about it.`,
      query: trigSql,
      wire: "to-app",
      table: after2,
      changed: [[at(W2), BAL]],
      lines: [0, 1, 2],
      result: { cols: ["wallet_id", "old_balance", "new_balance"], rows: [[W2, old2, old2 + R2]] },
      app: { title: "Balance changes", state: "list", items: [{ name: `Wallet ${W2}`, sub: `${rupees(old2)} → ${rupees(old2 + R2)}` }] },
    },
    {
      title: "When code belongs in the database",
      say: "Logic in the database applies to every app and script that touches the data, which is why audit logs and money rules often live there. The cost: it's harder to test and deploy than app code, and a trigger is easy to forget about when a write is mysteriously slow. Keep them small.",
      table: after2,
      app: purse(after2),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres. Write a function or procedure of your own and call it.",
    queries: [
      "CREATE OR REPLACE FUNCTION half(x integer)\nRETURNS integer LANGUAGE sql\nRETURN x / 2;\nSELECT name, price, half(price) FROM dishes;",
      "CREATE OR REPLACE PROCEDURE top_up(w integer, amt integer)\nLANGUAGE sql\nBEGIN ATOMIC\n  UPDATE wallets SET balance = balance + amt WHERE id = w;\nEND;\nCALL top_up(1, 100);\nSELECT * FROM wallets;",
      "DO $$\nBEGIN\n  RAISE NOTICE 'wallets: %', (SELECT count(*) FROM wallets);\nEND $$;\nSELECT count(*) FROM wallets;",
      { sql: "DO $$ BEGIN RAISE EXCEPTION 'stopped on purpose'; END $$;", fails: true, because: "stopped on purpose" },
    ],
  },
  quiz: [
    {
      q: "What does a trigger do?",
      options: ["Runs a function by itself when rows change", "Runs a query on a timer", "Speeds up a query like an index"],
      answer: 0,
      why: "A trigger is attached to a table and fires on INSERT, UPDATE or DELETE, before or after the change.",
    },
    {
      q: "A procedure hits RAISE EXCEPTION half-way. What happens to the changes it already made?",
      options: ["They're undone", "They stay", "Only the last one is undone"],
      answer: 0,
      why: "The error fails the whole statement, and a failed statement changes nothing.",
    },
    {
      q: "In a row trigger on UPDATE, what are OLD and NEW?",
      options: ["The row before and after the change", "The first and last rows of the table", "Two versions of the trigger"],
      answer: 0,
      why: "OLD holds the row as it was, NEW as it will be (or is, in an AFTER trigger).",
    },
  ],
};
