/** Lesson 38: BEGIN ... COMMIT makes several changes count as one: all of them happen, or none do. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, dishes, orders, wallets } from "../world";
import { choose, ORDER_KEYS } from "./build";

const PAY = "Checkout";
const B = 2;
const WHO = 1;
const who = customers.rows.find((r) => r[0] === WHO)![1] as string;
const DISH = 1;
const QTY = 2;
const cost = (dishes.rows.find((r) => r[0] === DISH)![3] as number) * QTY;
const WRONG = 9; // a dish id that doesn't exist
const AT = "2026-12-23 07:00:00+00";
const w = wallets.rows.findIndex((r) => r[1] === WHO);
const start = wallets.rows[w][B] as number;
const paid: SqlTable = { ...wallets, rows: wallets.rows.map((r, i) => (i === w ? [r[0], r[1], start - cost] : r)) };
const placed: Cell[] = [7, WHO, DISH, null, QTY, AT];
const withOrder: SqlTable = { ...orders, rows: [...orders.rows, placed] };

const take = `UPDATE wallets\nSET balance = balance - ${cost}\nWHERE customer_id = ${WHO};`;
const giveBack = `UPDATE wallets\nSET balance = balance + ${cost}\nWHERE customer_id = ${WHO};`;
const order = (dish: number) => `INSERT INTO orders\nVALUES (7, ${WHO}, ${dish}, NULL, ${QTY},\n        '${AT}');`;
const fkError = 'insert or update on table "orders" violates foreign key constraint "orders_dish_id_fkey"';
const both = `BEGIN;\n${take}\n${order(DISH)}\nCOMMIT;`;

const screen = (balance: number, note: string, state: "list" | "error" | "waiting" = "list") => ({
  title: PAY, state, note, items: state === "list" ? [{ name: "Wallet", sub: `₹${balance}` }] : undefined,
});

export const lesson: SqlLessonData = {
  slug: "transactions",
  title: "Transactions",
  brief: "A transaction groups changes so they count as one: BEGIN starts it, COMMIT saves everything, ROLLBACK undoes everything. If any part fails, nothing is half done.",
  steps: [
    {
      title: "One payment, two changes",
      say: `${who} orders ${QTY} plates of Rajma chawal, ₹${cost}, paid from the wallet. That's two changes: take ₹${cost} from the wallet, and add the order. They must both happen, or neither.`,
      table: wallets,
      lit: [w],
      app: screen(start, `Pay ₹${cost} from wallet`),
    },
    {
      title: "First change: take the money",
      say: `Without a transaction, each statement is saved the moment it runs. The wallet drops from ₹${start} to ₹${start - cost}.`,
      query: take,
      wire: "to-app",
      table: paid,
      changed: [[w, B]],
      app: screen(start - cost, "Paying…"),
    },
    {
      title: "Second change fails",
      say: `A bug in the app sends dish ${WRONG}, which doesn't exist. The foreign key refuses the order.`,
      query: order(WRONG),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [2],
      error: fkError,
      app: screen(start - cost, "Couldn't place the order.", "error"),
    },
    {
      title: "Paid for nothing",
      say: `The first change was already saved. ${who} has lost ₹${cost} and has no order; someone has to notice and put it back by hand.`,
      table: paid,
      lit: [w],
      app: screen(start - cost, "No order placed"),
      ask: { q: `The UPDATE ran, then the INSERT failed. What is ${who}'s balance now?`, ...choose([`₹${start}`, `₹${start - cost}`], `₹${start - cost}`) },
    },
    {
      title: "Fixing it by hand",
      say: `A second UPDATE puts the ₹${cost} back. It works this time, but only because someone noticed.`,
      query: giveBack,
      wire: "to-app",
      table: wallets,
      changed: [[w, B]],
      app: screen(start, "Refunded"),
    },
    {
      title: "BEGIN",
      say: "Now the same payment inside a transaction. BEGIN starts it. The UPDATE runs, and this connection sees ₹" + (start - cost) + ", but nothing is saved for anyone else until COMMIT.",
      query: `BEGIN;\n${take}`,
      wire: "to-app",
      table: paid,
      changed: [[w, B]],
      lines: [0],
      app: screen(start - cost, "Paying…"),
    },
    {
      title: "The same bug",
      say: `Dish ${WRONG} again, and the same error. But this time the failure is inside the transaction.`,
      query: order(WRONG),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [2],
      error: fkError,
      app: screen(start - cost, "Couldn't place the order.", "error"),
    },
    {
      title: "The transaction is broken",
      say: "After an error, Postgres refuses everything else in the transaction, even a SELECT, until it is ended. Half a payment can't carry on by accident.",
      query: "SELECT balance\nFROM wallets;",
      wire: "to-app",
      table: paid,
      error: "current transaction is aborted, commands ignored until end of transaction block",
      app: screen(start - cost, "Couldn't place the order.", "error"),
    },
    {
      title: "ROLLBACK",
      say: `ROLLBACK ends it and undoes every change since BEGIN. The wallet is back to ₹${start}, and nobody had to notice anything.`,
      query: "ROLLBACK;",
      wire: "to-app",
      table: wallets,
      changed: [[w, B]],
      app: screen(start, "Nothing was charged"),
      ask: { q: `Inside the transaction the wallet showed ₹${start - cost}. What is it after ROLLBACK?`, ...choose([`₹${start - cost}`, `₹${start}`], `₹${start}`) },
    },
    {
      title: "Fixed, then COMMIT",
      say: `With the bug fixed, both changes succeed, and COMMIT saves them together: order 7 is added…`,
      query: both,
      wire: "to-app",
      table: withOrder,
      show: ORDER_KEYS,
      lit: [withOrder.rows.length - 1],
      lines: [0, 7],
      app: screen(start - cost, "Order 7 placed"),
    },
    {
      title: "…and the wallet paid",
      say: `…and the wallet is ₹${start - cost}. Every app that reads them sees both changes at once, or, before COMMIT, neither.`,
      query: both,
      wire: "to-app",
      table: paid,
      changed: [[w, B]],
      lines: [0, 7],
      app: screen(start - cost, "Order 7 placed"),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres. Make a change inside BEGIN, look at it, then ROLLBACK and look again.",
    queries: [
      "BEGIN;\nUPDATE wallets SET balance = 0;\nSELECT * FROM wallets;",
      "ROLLBACK;\nSELECT * FROM wallets;",
      "BEGIN;\nUPDATE wallets SET balance = balance + 100 WHERE customer_id = 2;\nCOMMIT;\nSELECT * FROM wallets;",
    ],
  },
  quiz: [
    {
      q: "Inside a transaction, one statement fails. What happens to the changes before it?",
      options: ["They're undone when you ROLLBACK", "They're saved anyway", "They're saved when the next statement runs"],
      answer: 0,
      why: "After an error the transaction can only be rolled back, which undoes everything since BEGIN.",
    },
    {
      q: "When do other connections see changes made inside a transaction?",
      options: ["After COMMIT", "As soon as each statement runs", "Never"],
      answer: 0,
      why: "Until COMMIT the changes are only visible to the connection making them.",
    },
    {
      q: "Without BEGIN, when is an UPDATE saved?",
      options: ["As soon as it finishes", "When the next COMMIT runs", "When the app closes"],
      answer: 0,
      why: "Outside a transaction each statement is its own transaction, saved when it succeeds.",
    },
  ],
};
