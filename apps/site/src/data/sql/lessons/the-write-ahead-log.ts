/** Lesson 64: every change is written to the write-ahead log first; COMMIT waits for the log, not the table pages. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { LOG_ROWS, logRows, wallets } from "../world";
import { choose } from "./build";

const BAL = 2;
const w1: SqlTable = { ...wallets, rows: wallets.rows.map((r) => (r[0] === 1 ? [r[0], r[1], 500] : r)) };
const MARK = "SELECT set_config('lesson.mark',\n  pg_current_wal_insert_lsn()::text, false)\n  IS NOT NULL AS marked;";
const SINCE = "current_setting('lesson.mark')::pg_lsn";
const records: Cell[][] = [["Heap", "HOT_UPDATE", 71], ["Transaction", "COMMIT", 34]];
const peek = logRows(3);
const n = (x: number) => x.toLocaleString("en-US");
const info = (title: string, note: string, state: "list" | "waiting" = "list") => ({ title, state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "the-write-ahead-log",
  title: "The write-ahead log",
  brief: "Changed pages stay in memory and reach the table's files later. What makes a commit safe is the write-ahead log (WAL): a record of every change, written to disk before COMMIT returns. After a crash, Postgres replays the log to redo whatever the files missed. The same log feeds replicas and backups.",
  steps: [
    {
      title: "Why not just write the pages?",
      say: "An UPDATE changes an 8 kB page in memory. Writing every changed page to its file at every commit would be slow (many pages, all over the disk), and a crash halfway through writing a page could leave it torn. So Postgres writes something smaller first. synchronous_commit = on means COMMIT waits until that something is on disk.",
      query: "SHOW synchronous_commit;",
      wire: "to-app",
      table: wallets,
      result: { cols: ["synchronous_commit"], rows: [["on"]] },
      app: info("Database", "synchronous_commit: on"),
    },
    {
      title: "Mark the log's position",
      say: "The WAL is one long file of records, and every record has a position (an LSN). Remember the current position, so we can read what the next UPDATE writes. (set_config stores it in the session and writes nothing to the log itself.)",
      query: MARK,
      wire: "to-app",
      table: wallets,
      result: { cols: ["marked"], rows: [[true]] },
      app: info("Database", "Log position remembered"),
    },
    {
      title: "An UPDATE",
      say: "Asha's balance becomes ₹500. In memory, page 0 of wallets gets a new row version, as in the UPDATE lesson. The table's file on disk hasn't changed yet.",
      query: "UPDATE wallets SET balance = 500\nWHERE id = 1;",
      wire: "to-db",
      table: w1,
      changed: [[0, BAL]],
      app: info("Asha's app", "Balance: ₹500"),
    },
    {
      title: "What the log got",
      say: "pg_walinspect reads the records since our mark. Two matter here (a housekeeping record is left out): the change itself, 71 bytes, and the commit, 34 bytes. HOT_UPDATE means the new version fit on the same page, so no index needed a new entry. COMMIT returned only once these bytes were on disk: about 100 bytes, instead of an 8 kB page.",
      query: `SELECT resource_manager, record_type,\n       record_length\nFROM pg_get_wal_records_info(\n  ${SINCE},\n  pg_current_wal_insert_lsn())\nWHERE resource_manager IN ('Heap', 'Transaction');`,
      wire: "to-app",
      table: w1,
      result: { cols: ["resource_manager", "record_type", "record_length"], rows: records },
      app: { title: "Write-ahead log", state: "table", table: { cols: ["record", "bytes"], rows: records.map((r) => [`${r[0]} ${r[1]}`, r[2]]) } },
      ask: { q: "What must be on disk before COMMIT returns?", ...choose(["The log records", "The changed table page", "Both"], "The log records") },
    },
    {
      title: "After a crash",
      say: "Say the power fails now. The new page was only in memory, so the file still says ₹400. On restart, Postgres reads the log from the last checkpoint and redoes every change whose page didn't make it: Asha's balance is ₹500 again. A transaction with no COMMIT record is treated as never having happened.",
      table: w1,
      lit: [0],
      app: info("Database", "Restarting: replaying the log", "waiting"),
    },
    {
      title: "Checkpoints",
      say: "A checkpoint writes every changed page to the table files. After it, the log before that point is no longer needed for crash recovery and can be recycled. Postgres runs one every few minutes; CHECKPOINT forces one now.",
      query: "CHECKPOINT;",
      wire: "to-db",
      table: w1,
      app: info("Database", "Checkpoint: all pages written"),
    },
    {
      title: "Big changes, big log",
      say: `Rewrite every one of the ${n(LOG_ROWS)} logged orders and measure the log written, rounded to whole megabytes: 6 MB, three times the size of the table itself (2 MB after such an update, as the VACUUM lesson measured). Each row's new version is logged; most didn't fit on their page, so they needed new index entries, logged too; and because a checkpoint has just run, the first change to each page logged a whole copy of that page, so a half-written page can be repaired after a crash. Bulk updates are heavy on the log.`,
      query: `${MARK}\nUPDATE order_log SET qty = qty;\nSELECT round(pg_wal_lsn_diff(\n  pg_current_wal_insert_lsn(),\n  ${SINCE})\n  / 1048576) AS log_mb;`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      result: { cols: ["log_mb"], rows: [["6"]] },
      app: { title: "Write-ahead log", state: "table", table: { cols: ["log written"], rows: [["6 MB"]] } },
    },
    {
      title: "One log, many uses",
      say: "Because the log describes every change in order, it's useful beyond crashes. A replica is a second server replaying the same log, so it stays a copy. Keeping old log files lets you restore a backup and replay up to any moment (point-in-time recovery). Both come from this one stream of records.",
      table: w1,
      app: info("Database", "Replicas and backups replay the log"),
    },
  ],
  tryIt: {
    table: "wallets",
    say: "Real Postgres, with pg_walinspect. Watch the log's position move, find the log file it's in, and see the settings that control it.",
    queries: [
      "SELECT pg_current_wal_insert_lsn() AS log_position;",
      "SELECT pg_walfile_name(pg_current_wal_insert_lsn())\n  AS current_log_file;",
      "SELECT name, setting FROM pg_settings\nWHERE name IN ('wal_level', 'synchronous_commit', 'checkpoint_timeout');",
    ],
  },
  quiz: [
    {
      q: "What has to reach the disk before COMMIT returns?",
      options: ["The write-ahead log records for the change", "Every changed table page", "Nothing; it's all in memory"],
      answer: 0,
      why: "The log is small and written in order; the pages can be written later because the log can redo them.",
    },
    {
      q: "After a crash, how does Postgres recover committed changes that hadn't reached the table files?",
      options: ["It replays the write-ahead log from the last checkpoint", "It asks the app to resend them", "They're lost"],
      answer: 0,
      why: "Every committed change is in the log, so replaying it rebuilds the pages the files missed.",
    },
    {
      q: "How does a replica stay a copy of the main server?",
      options: ["It replays the main server's write-ahead log", "It re-runs every query", "It copies the table files every night"],
      answer: 0,
      why: "The log describes every change in order, so replaying it on another server reproduces them.",
    },
  ],
};
