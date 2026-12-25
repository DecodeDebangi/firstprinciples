/** Lesson 61: VACUUM frees dead versions for reuse; it doesn't shrink the file. Bloat, autovacuum and VACUUM FULL. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { LOG_ROWS, logRows, wallets } from "../world";
import { choose } from "./build";

const BAL = 2;
const withBalance = (b: number): SqlTable => ({ ...wallets, rows: wallets.rows.map((r) => (r[0] === 1 ? [r[0], r[1], b] : r)) });
const w1 = withBalance(500);
const w2 = withBalance(450);
const slot = (n: number) => `(0,${n})`;
const PAGE = "SELECT lp, t_ctid, t_xmax <> 0 AS ended\nFROM heap_page_items(\n  get_raw_page('wallets', 0));";
const PAGE_COLS = ["lp", "t_ctid", "ended"];
const dead: Cell[][] = [[1, slot(4), true], [2, slot(2), false], [3, slot(3), false], [4, slot(5), true], [5, slot(5), false]];
const cleaned: Cell[][] = [[1, null, null], [2, slot(2), false], [3, slot(3), false], [4, null, null], [5, slot(5), false]];
const reused: Cell[][] = [[1, null, null], [2, slot(2), false], [3, slot(3), false], [4, slot(4), false], [5, slot(4), true]];
const peek = logRows(3);
const SIZE = "SELECT pg_size_pretty(\n  pg_relation_size('order_log')) AS size;";
const showPage = (rows: Cell[][], note: string) => ({ title: "Page 0 of wallets", state: "table" as const, table: { cols: PAGE_COLS, rows }, note });
const size = (s: string, note: string) => ({ title: "order_log on disk", state: "table" as const, table: { cols: ["size"], rows: [[s]] }, note });
const n = (x: number) => x.toLocaleString("en-US");

export const lesson: SqlLessonData = {
  slug: "vacuum-and-bloat",
  title: "VACUUM and bloat",
  brief: "Every UPDATE and DELETE leaves a dead row version behind. VACUUM finds versions no transaction can see any more and frees their space for new rows; it doesn't give the space back to the disk. A table that's updated faster than it's vacuumed keeps growing: bloat.",
  steps: [
    {
      title: "Dead versions pile up",
      say: "Two updates to Asha's wallet: ₹500, then ₹450. As in the last lesson, the page now holds two ended versions (slots 1 and 4) behind the live one in slot 5. No query will ever read them again, but they still take space.",
      query: `UPDATE wallets SET balance = 500 WHERE id = 1;\nUPDATE wallets SET balance = 450 WHERE id = 1;\n${PAGE}`,
      wire: "to-app",
      table: w2,
      changed: [[0, BAL]],
      result: { cols: PAGE_COLS, rows: dead },
      app: showPage(dead, "2 dead versions"),
    },
    {
      title: "VACUUM",
      say: "VACUUM reads the table, finds versions ended before every running transaction started, and marks their space as free. It runs while normal reads and writes carry on, but not inside a transaction block.",
      query: "VACUUM wallets;",
      wire: "to-db",
      table: w2,
      app: { title: "Database", state: "waiting", note: "Vacuuming wallets" },
    },
    {
      title: "The slots are free",
      say: "Slots 1 and 4 are now empty (their columns read NULL): the dead versions are gone. Slot 5 is untouched, and the page itself is still the same 8 kB page.",
      query: PAGE,
      wire: "to-app",
      table: w2,
      result: { cols: PAGE_COLS, rows: cleaned },
      app: showPage(cleaned, "Slots 1 and 4 freed"),
    },
    {
      title: "Freed space gets reused",
      say: "Update Asha's wallet once more. The new version goes into slot 4, a freed slot, instead of growing the page. That's the point of VACUUM: the table stops needing more room for every change.",
      query: `UPDATE wallets SET balance = 500 WHERE id = 1;\n${PAGE}`,
      wire: "to-app",
      table: w1,
      changed: [[0, BAL]],
      result: { cols: PAGE_COLS, rows: reused },
      app: showPage(reused, "New version written into slot 4"),
      ask: { q: "Where does the new version go?", ...choose(["Into a freed slot, 1 or 4", "Into a new slot, 6"], "Into a freed slot, 1 or 4") },
    },
    {
      title: "Bloat, at scale",
      say: `The ${n(LOG_ROWS)}-order log takes 1024 kB. Update every row (even to the same value) and every row gets a new version: the file grows to 2040 kB, half of it dead versions.`,
      query: `UPDATE order_log SET qty = qty;\n${SIZE}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      result: { cols: ["size"], rows: [["2040 kB"]] },
      app: size("2040 kB", "Was 1024 kB"),
    },
    {
      title: "VACUUM doesn't shrink the file",
      say: "VACUUM the log. The dead half is now free space, but the file stays 2040 kB: VACUUM reuses space, it doesn't hand it back to the disk.",
      query: "VACUUM order_log;",
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      app: size("2040 kB", "Half of it free space now"),
    },
    {
      title: "But the next round fits",
      say: "Update every row again. This time the new versions fill the space VACUUM freed, so the file doesn't grow: still 2040 kB.",
      query: `UPDATE order_log SET qty = qty;\n${SIZE}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      result: { cols: ["size"], rows: [["2040 kB"]] },
      app: size("2040 kB", "Updated again, no growth"),
    },
    {
      title: "VACUUM FULL gives it back",
      say: "VACUUM FULL writes a fresh, packed copy of the table and deletes the old file. It returns the space, but it locks the table completely while it works, so it's a last resort for a table that bloated badly once.",
      query: "VACUUM FULL order_log;",
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      app: size("…", "Rewriting order_log (table locked)"),
    },
    {
      title: "Back to its real size",
      say: "1024 kB again. In everyday running you don't call VACUUM by hand: autovacuum does it whenever enough of a table has changed. What defeats it is a transaction left open for hours, since nothing that transaction might still see can be cleaned up.",
      query: SIZE,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      result: { cols: ["size"], rows: [["1024 kB"]] },
      app: size("1024 kB", "Packed again"),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres, with pageinspect. Make dead versions, vacuum them, and watch the slots.",
    queries: [
      "UPDATE wallets SET balance = balance + 1;\nSELECT lp, t_ctid, t_xmax <> 0 AS ended\nFROM heap_page_items(get_raw_page('wallets', 0));",
      "SELECT pg_size_pretty(pg_relation_size('order_log')) AS size,\n       pg_size_pretty(pg_total_relation_size('order_log')) AS with_indexes;",
      "SELECT relname, n_live_tup, n_dead_tup, last_autovacuum\nFROM pg_stat_user_tables\nORDER BY relname;",
    ],
  },
  quiz: [
    {
      q: "What does a plain VACUUM do with dead row versions?",
      options: ["Frees their space for new rows in the same table", "Gives the space back to the disk", "Copies them to a backup"],
      answer: 0,
      why: "VACUUM marks the space as free inside the table's file; the file keeps its size.",
    },
    {
      q: "A table doubled in size after a big UPDATE. What shrinks the file back?",
      options: ["VACUUM FULL, which rewrites the table (and locks it meanwhile)", "A plain VACUUM", "ANALYZE"],
      answer: 0,
      why: "Only a rewrite like VACUUM FULL returns space to the disk; plain VACUUM only makes it reusable.",
    },
    {
      q: "What stops VACUUM from cleaning up dead versions?",
      options: ["A transaction left open that might still need to see them", "Too many indexes", "Small tables"],
      answer: 0,
      why: "A version can only be removed once no running transaction could still see it.",
    },
  ],
};
