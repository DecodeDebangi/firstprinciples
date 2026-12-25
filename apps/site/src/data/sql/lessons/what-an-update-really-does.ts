/** Lesson 60: an UPDATE writes a new version of the row and marks the old one ended; nothing is changed in place. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { wallets } from "../world";
import { choose } from "./build";

const BAL = 2;
const withBalance = (rows: Cell[][], id: number, b: number) => rows.map((r) => (r[0] === id ? [r[0], r[1], b] : r));
const w1: SqlTable = { ...wallets, rows: withBalance(wallets.rows, 1, 500) };
const w2: SqlTable = { ...wallets, rows: withBalance(w1.rows, 1, 450) };
const w3: SqlTable = { ...w2, rows: w2.rows.filter((r) => r[0] !== 3) };
const slot = (n: number) => `(0,${n})`;
const PAGE = "SELECT lp, t_ctid, t_xmax <> 0 AS ended\nFROM heap_page_items(\n  get_raw_page('wallets', 0));";
const PAGE_COLS = ["lp", "t_ctid", "ended"];
const page0: Cell[][] = [[1, slot(1), false], [2, slot(2), false], [3, slot(3), false]];
const page1: Cell[][] = [[1, slot(4), true], [2, slot(2), false], [3, slot(3), false], [4, slot(4), false]];
const page2: Cell[][] = [[1, slot(4), true], [2, slot(2), false], [3, slot(3), false], [4, slot(5), true], [5, slot(5), false]];
const page3: Cell[][] = page2.map((r) => (r[0] === 3 ? [3, slot(3), true] : r));
const WITH_CTID = "SELECT ctid, *\nFROM wallets\nORDER BY id;";
const ctids = (t: SqlTable, where: Record<number, number>) => t.rows.map((r) => [slot(where[r[0] as number] ?? (r[0] as number)), ...r]);
const showPage = (rows: Cell[][], note: string) => ({ title: "Page 0 of wallets", state: "table" as const, table: { cols: PAGE_COLS, rows }, note });

export const lesson: SqlLessonData = {
  slug: "what-an-update-really-does",
  title: "What an UPDATE really does",
  brief: "Postgres never changes a row where it lies. An UPDATE writes a whole new version of the row and marks the old one as ended; a DELETE only marks. Old versions stay on the page, so a transaction that started earlier can still read them. This is how readers and writers avoid waiting for each other.",
  steps: [
    {
      title: "Every row has an address",
      say: "Every row has a hidden column, ctid: where it lies on disk, as (page, slot). The three wallets sit in slots 1, 2 and 3 of page 0, the table's first 8 kB page.",
      query: WITH_CTID,
      wire: "to-app",
      table: wallets,
      result: { cols: ["ctid", ...wallets.cols], rows: ctids(wallets, {}) },
      app: { title: "Wallets", state: "table", table: { cols: ["ctid", ...wallets.cols], rows: ctids(wallets, {}) } },
    },
    {
      title: "Looking at the page itself",
      say: "pageinspect reads the raw page. Each slot (lp) holds one row version; t_ctid points at the newest version of that row, which for now is itself; ended says whether a transaction has marked it as over (its xmax is set). All three are live.",
      query: PAGE,
      wire: "to-app",
      table: wallets,
      result: { cols: PAGE_COLS, rows: page0 },
      app: showPage(page0, "3 versions, all live"),
    },
    {
      title: "An UPDATE writes a new version",
      say: "Asha's balance becomes ₹500. Ask for the ctids again: Asha's row now lives in slot 4. Postgres didn't overwrite slot 1; it wrote a complete new copy of the row in the next free slot.",
      query: `UPDATE wallets SET balance = 500\nWHERE id = 1;\n${WITH_CTID}`,
      wire: "to-app",
      table: w1,
      changed: [[0, BAL]],
      result: { cols: ["ctid", ...wallets.cols], rows: ctids(w1, { 1: 4 }) },
      app: { title: "Wallets", state: "table", table: { cols: ["ctid", ...wallets.cols], rows: ctids(w1, { 1: 4 }) } },
      ask: { q: "Where is Asha's row after the UPDATE?", ...choose(["(0,1), changed in place", "(0,4), a new slot"], "(0,4), a new slot") },
    },
    {
      title: "The old version is still there",
      say: "The page now holds 4 versions. Slot 1, the ₹400 version, is ended, and its t_ctid points at slot 4, its replacement. A query that started before the UPDATE committed still reads slot 1; every later one follows to slot 4. Readers never wait for writers.",
      query: PAGE,
      wire: "to-app",
      table: w1,
      lit: [0],
      result: { cols: PAGE_COLS, rows: page1 },
      app: showPage(page1, "Slot 1 ended, replaced by slot 4"),
    },
    {
      title: "Which version a query sees",
      say: "Every version records the transaction that wrote it (xmin) and the one that ended it (xmax). A query takes a snapshot of which transactions had committed when it started, and sees exactly the versions written before that and not yet ended by then. That's MVCC, multi-version concurrency control: the repeatable-read lesson's snapshot is built on it.",
      table: w1,
      lit: [0],
      app: showPage(page1, "Each query sees the versions its snapshot allows"),
    },
    {
      title: "Another update, another version",
      say: "Change it again to ₹450: slot 5. Slot 4 is now ended too, pointing at slot 5. One live row, two dead versions behind it, and every UPDATE adds one more.",
      query: `UPDATE wallets SET balance = 450\nWHERE id = 1;\n${PAGE}`,
      wire: "to-app",
      table: w2,
      changed: [[0, BAL]],
      result: { cols: PAGE_COLS, rows: page2 },
      app: showPage(page2, "Slots 1 and 4 ended; slot 5 is live"),
    },
    {
      title: "DELETE only marks",
      say: "Delete wallet 3. The row disappears from every new query, but on the page slot 3 is still there, simply marked ended. Nothing has been removed yet: cleaning up versions nobody can see any more is VACUUM's job, the next lesson.",
      query: `DELETE FROM wallets\nWHERE id = 3;\n${PAGE}`,
      wire: "to-app",
      table: w3,
      result: { cols: PAGE_COLS, rows: page3 },
      app: showPage(page3, "Wallet 3 deleted: slot 3 marked ended"),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres, with pageinspect. Update a row and watch a new slot appear, and see which transaction wrote each version.",
    queries: [
      "SELECT ctid, xmin, xmax, * FROM wallets;",
      "UPDATE wallets SET balance = balance WHERE id = 2;\nSELECT lp, t_ctid, t_xmax <> 0 AS ended\nFROM heap_page_items(get_raw_page('wallets', 0));",
      "SELECT ctid, * FROM riders;",
    ],
  },
  quiz: [
    {
      q: "What does an UPDATE do to the row's old version?",
      options: ["Leaves it on the page, marked as ended", "Overwrites it in place", "Deletes it at once"],
      answer: 0,
      why: "Postgres writes a new version and marks the old one ended, so earlier transactions can still read it.",
    },
    {
      q: "Why can a SELECT run while another transaction is updating the same row?",
      options: ["The SELECT reads the version its snapshot allows; the writer works on a new version", "The SELECT waits", "The UPDATE waits"],
      answer: 0,
      why: "With several versions on the page, readers and writers don't need to wait for each other.",
    },
    {
      q: "After a DELETE, what happens to the row on the page?",
      options: ["It stays, marked as ended, until VACUUM cleans it up", "It's erased immediately", "It moves to another table"],
      answer: 0,
      why: "DELETE only marks the version ended; the space is reclaimed later by VACUUM.",
    },
  ],
};
