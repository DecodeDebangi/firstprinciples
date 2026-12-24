/** Lesson 58: what a transaction sees while others commit (isolation levels), deadlocks, and SAVEPOINT. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { orders, riders, wallets } from "../world";
import { choose, ORDER_KEYS } from "./build";

const BAL = 2;
const start = wallets.rows[0][BAL] as number; // Asha's wallet, id 1
const withBalance = (b: number): SqlTable => ({ ...wallets, rows: wallets.rows.map((r) => (r[0] === 1 ? [r[0], r[1], b] : r)) });
const TOPUP = 100;
const PAY = 120;
const w1 = withBalance(start + TOPUP);
const w2 = withBalance(start + 2 * TOPUP);
const w3 = withBalance(start + 2 * TOPUP - PAY);
const read = "SELECT balance FROM wallets\nWHERE id = 1;";
const topUp = `UPDATE wallets\nSET balance = balance + ${TOPUP}\nWHERE id = 1;`;
const who = (name: string, note: string, state: "list" | "waiting" | "error" = "list", balance?: number) =>
  balance === undefined
    ? { title: name, state, items: state === "list" ? [] : undefined, note }
    : { title: name, state: "table" as const, table: { cols: ["balance"], rows: [[balance] as Cell[]] }, note };
const ONE_CONN = "This page has one connection to the database, so this step is described rather than run.";

export const lesson: SqlLessonData = {
  slug: "isolation-levels-and-deadlocks",
  title: "Isolation levels and deadlocks",
  brief: "While one transaction runs, others keep committing. The isolation level decides what it sees of their changes: the newest data at every statement, or one frozen picture for the whole transaction. Locks taken in opposite orders can wait on each other forever, a deadlock. And a savepoint lets a transaction undo part of itself.",
  steps: [
    {
      title: "The default: read committed",
      say: "Every transaction has an isolation level. Postgres's default is read committed: each statement sees everything committed before that statement started, even halfway through a transaction.",
      query: "SHOW transaction_isolation;",
      wire: "to-app",
      table: wallets,
      result: { cols: ["transaction_isolation"], rows: [["read committed"]] },
      app: who("Database", "read committed"),
    },
    {
      title: "A statement reads",
      say: `A monthly statement for Asha starts a transaction and reads the balance: ₹${start}.`,
      query: `BEGIN;\n${read}`,
      wire: "to-app",
      table: wallets,
      lit: [0],
      test: [BAL],
      result: { cols: ["balance"], rows: [[start]] },
      app: who("Statement", "Reading Asha's wallet", "list", start),
    },
    {
      title: "A top-up commits",
      say: `Meanwhile Asha tops up ₹${TOPUP} on the app. That change is its own transaction, and it commits at once.`,
      query: topUp,
      wire: "to-db",
      table: w1,
      changed: [[0, BAL]],
      app: who("Asha's app", `Added ₹${TOPUP}`),
    },
    {
      title: "Same transaction, new answer",
      say: `The statement reads the balance again, still inside its transaction, and gets ₹${start + TOPUP}. In read committed, two reads in one transaction can disagree, because each statement sees the latest commits. Usually that's what you want; for a report whose numbers must add up, it isn't.`,
      query: `${read}\nCOMMIT;`,
      wire: "to-app",
      table: w1,
      lit: [0],
      test: [BAL],
      result: { cols: ["balance"], rows: [[start + TOPUP]] },
      app: who("Statement", "The balance changed mid-report", "list", start + TOPUP),
    },
    {
      title: "Repeatable read: a frozen picture",
      say: `Run the statement as REPEATABLE READ instead. Its first query takes a snapshot of the database, ₹${start + TOPUP} for Asha, and every read in the transaction uses that snapshot.`,
      query: `BEGIN ISOLATION LEVEL REPEATABLE READ;\n${read}`,
      wire: "to-app",
      table: w1,
      lit: [0],
      test: [BAL],
      result: { cols: ["balance"], rows: [[start + TOPUP]] },
      app: who("Statement", "Snapshot taken", "list", start + TOPUP),
    },
    {
      title: "Another top-up commits",
      say: `Asha tops up another ₹${TOPUP}. It commits: the wallet now really holds ₹${start + 2 * TOPUP}.`,
      query: topUp,
      wire: "to-db",
      table: w2,
      changed: [[0, BAL]],
      app: who("Asha's app", `Added ₹${TOPUP}`),
    },
    {
      title: "The snapshot doesn't move",
      say: `Inside the statement's transaction, reading again still gives ₹${start + TOPUP}: it keeps seeing its snapshot, so its totals agree with each other. If it tried to change that row now, Postgres would refuse with "could not serialize access due to concurrent update", and the app would retry. ${ONE_CONN}`,
      table: w2,
      lit: [0],
      test: [BAL],
      app: who("Statement", "Still the snapshot", "list", start + TOPUP),
      ask: { q: `The top-up has committed. What does the repeatable-read statement see?`, ...choose([`₹${start + TOPUP}`, `₹${start + 2 * TOPUP}`], `₹${start + TOPUP}`) },
    },
    {
      title: "After COMMIT, the new value",
      say: `Once the statement commits, its snapshot is gone, and the next read sees ₹${start + 2 * TOPUP}.`,
      query: `COMMIT;\n${read}`,
      wire: "to-app",
      table: w2,
      lit: [0],
      test: [BAL],
      result: { cols: ["balance"], rows: [[start + 2 * TOPUP]] },
      app: who("Statement", "Done", "list", start + 2 * TOPUP),
    },
    {
      title: "Serializable",
      say: `SERIALIZABLE goes further: the result must be one that running the transactions one at a time could have given. Say the rule is "at least one rider stays on lunch duty". Two managers each check that two riders are on duty, then each sends a different rider home. Neither changed a row the other changed, yet together they broke the rule. Serializable notices and fails one of them, which retries. ${ONE_CONN}`,
      table: riders,
      app: who("Manager B", "could not serialize access due to read/write dependencies among transactions", "error"),
    },
    {
      title: "A deadlock",
      say: `Two jobs each update orders 1 and 2, in opposite orders. Job A locks order 1, job B locks order 2; now A waits for 2 and B waits for 1, forever. Postgres checks for such a cycle after a second (deadlock_timeout) and cancels one job with "deadlock detected". ${ONE_CONN}`,
      table: orders,
      show: ORDER_KEYS,
      lit: [0, 1],
      app: who("Job B", "deadlock detected", "error"),
    },
    {
      title: "Lock in one order",
      say: "The fix is boring: every job locks the rows it needs in the same order, say by id, before changing them. Whoever gets order 1 first goes first, and the other simply waits its turn. A wait, not a cycle.",
      query: "BEGIN;\nSELECT id FROM orders\nWHERE id IN (1, 2)\nORDER BY id\nFOR UPDATE;\nCOMMIT;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      lit: [0, 1],
      result: { cols: ["id"], rows: [[1], [2]] },
      app: who("Job A", "Locked orders 1 and 2, in id order"),
    },
    {
      title: "Pay, then mark a savepoint",
      say: `A transaction pays for an order (−₹${PAY}) and then tries to give Kabir a ₹50 gift wallet. Before the risky part, SAVEPOINT marks a point to come back to.`,
      query: `BEGIN;\nUPDATE wallets\nSET balance = balance - ${PAY}\nWHERE id = 1;\nSAVEPOINT before_gift;`,
      wire: "to-db",
      table: w3,
      changed: [[0, BAL]],
      app: who("Checkout", `Paid ₹${PAY}`),
    },
    {
      title: "The gift fails",
      say: "The gift wallet's insert fails: id 2 is taken. After an error, Postgres refuses every further statement in the transaction, and normally the only way out is ROLLBACK, which would undo the payment too.",
      query: "INSERT INTO wallets VALUES (2, 4, 50);",
      wire: "to-app",
      table: w3,
      error: 'duplicate key value violates unique constraint "wallets_pkey"',
      app: who("Checkout", "Gift failed", "error"),
    },
    {
      title: "Roll back to the savepoint",
      say: `ROLLBACK TO SAVEPOINT undoes only what came after the savepoint, here the failed insert, and the transaction can go on. The payment survives the COMMIT: Asha's wallet holds ₹${start + 2 * TOPUP - PAY}.`,
      query: "ROLLBACK TO SAVEPOINT before_gift;\nCOMMIT;",
      wire: "to-db",
      table: w3,
      lit: [0],
      app: who("Checkout", `Paid ₹${PAY}; gift skipped`),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres. Check the isolation level, lock rows in id order, and lock without waiting.",
    queries: [
      "SHOW transaction_isolation;",
      "SELECT id, balance FROM wallets\nWHERE id IN (1, 3)\nORDER BY id\nFOR UPDATE;",
      "SELECT id FROM orders\nWHERE rider_id IS NULL\nORDER BY id\nFOR UPDATE SKIP LOCKED;",
    ],
  },
  quiz: [
    {
      q: "In read committed, a transaction reads a row twice while another transaction commits a change to it in between. What happens?",
      options: ["The second read sees the new value", "Both reads see the old value", "The second read fails"],
      answer: 0,
      why: "Each statement in read committed sees everything committed before that statement started.",
    },
    {
      q: "What does repeatable read give a transaction?",
      options: ["One snapshot of the database, used by every read in it", "The newest data at every statement", "A lock on every table"],
      answer: 0,
      why: "The snapshot is taken at the first query, so all its reads agree, whatever others commit meanwhile.",
    },
    {
      q: "Two jobs lock the same two rows in opposite orders and wait on each other. What prevents it?",
      options: ["Every job locking rows in the same order, e.g. by id", "Using more indexes", "Making the transactions longer"],
      answer: 0,
      why: "With one shared order, the second job just waits for the first; there's no cycle to deadlock on.",
    },
  ],
};
