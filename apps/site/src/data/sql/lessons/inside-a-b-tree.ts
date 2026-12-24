/** Lesson 40: how an index is laid out in pages, and why a lookup reads so few of them. */
import type { BTreeView, SqlLessonData } from "../types";
import { LOG_ROWS, logCols, logRow, logRows } from "../world";
import { choose, EXPLAIN_RUN, plan } from "./build";

const APP = "Order details";
/** Checked against the real order_log_pkey by this lesson's claims. */
const PER_LEAF = 366;
const LEAVES = Math.ceil(LOG_ROWS / PER_LEAF);
const FIND = 4242;
const leaf = Math.floor((FIND - 1) / PER_LEAF);
const from = leaf * PER_LEAF + 1;
const to = Math.min(from + PER_LEAF - 1, LOG_ROWS);
const n = (x: number) => x.toLocaleString("en-US");
const peek = logRows(3);
const tree: BTreeView = { name: "order_log_pkey", total: LOG_ROWS, perLeaf: PER_LEAF };
const lookup = `SELECT *\nFROM order_log\nWHERE id = ${FIND};`;
const row = logRow(FIND);
const detail = (state: "waiting" | "list") => ({
  title: APP, state,
  items: state === "list" ? [{ name: `Order ${row[0]}`, sub: `customer ${row[1]} · ${row[4]}` }] : undefined,
});

export const lesson: SqlLessonData = {
  slug: "inside-a-b-tree",
  title: "Inside a B-tree",
  brief: "Postgres reads from disk a page (8 KB) at a time, so an index is built from pages: leaf pages hold the sorted entries, and a root page above them says which leaf to open. Finding one row among 20,000 reads three pages.",
  steps: [
    {
      title: "Pages, not rows",
      say: `Postgres stores everything in 8 KB pages and always reads a whole page. order_log's primary key is an index too, order_log_pkey, with ${n(LOG_ROWS)} entries. That's far too many for one page: about ${PER_LEAF} fit on each.`,
      table: peek,
      total: LOG_ROWS,
      pick: [0],
      app: detail("waiting"),
    },
    {
      title: `${LEAVES} leaf pages`,
      say: `So the sorted ids are cut into ${LEAVES} leaf pages: ids 1 to ${PER_LEAF}, then ${PER_LEAF + 1} to ${2 * PER_LEAF}, and so on, each page linked to the next. A search could still binary-search across pages, but each probe would be another page to read.`,
      table: peek,
      total: LOG_ROWS,
      pick: [0],
      btree: tree,
      app: detail("waiting"),
    },
    {
      title: "A root page on top",
      say: `Instead, one page sits above the leaves: the root. It holds one key per leaf, the first id on that leaf, which is why it's drawn as "≥ ${PER_LEAF + 1}" and so on. ${LEAVES} keys fit easily on one page. Together, root and leaves are a B-tree, two levels deep.`,
      table: peek,
      total: LOG_ROWS,
      pick: [0],
      btree: { ...tree, find: undefined },
      app: detail("waiting"),
    },
    {
      title: `Find ${FIND}: the root`,
      say: `Look up order ${FIND}. Postgres opens the root and searches its keys: ${FIND} is at least ${from} but less than ${to + 1}, so it belongs to leaf ${leaf + 1}.`,
      query: lookup,
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      btree: { ...tree, find: FIND, at: "root" },
      app: detail("waiting"),
      ask: { q: `How many pages must Postgres read to fetch order ${FIND}, including the table page?`, ...choose(["1", "3", String(LEAVES)], "3") },
    },
    {
      title: `Leaf ${leaf + 1}`,
      say: `Leaf ${leaf + 1} holds ids ${from} to ${to}. A search inside the page finds ${FIND}, and its entry says which table page and slot the row is in.`,
      query: lookup,
      wire: "to-db",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      btree: { ...tree, find: FIND, at: "leaf" },
      app: detail("waiting"),
    },
    {
      title: "Then the row",
      say: `The third page read is the table page holding the row. Root, leaf, row: three pages, out of the ${LEAVES + 1} index pages and 128 table pages.`,
      query: lookup,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      btree: { ...tree, find: FIND, at: "row" },
      result: { cols: logCols, rows: [row] },
      app: detail("list"),
    },
    {
      title: "What the plan says",
      say: "Index Scan using order_log_pkey: one search down the tree (Index Searches: 1) for the one row. A lookup by primary key is the cheapest query there is.",
      query: `${EXPLAIN_RUN}${lookup}`,
      wire: "to-app",
      table: peek,
      total: LOG_ROWS,
      test: [0],
      btree: { ...tree, find: FIND, at: "row" },
      result: plan([
        "Index Scan using order_log_pkey on order_log (actual rows=1.00 loops=1)",
        `  Index Cond: (id = ${FIND})`,
        "  Index Searches: 1",
      ], [0, 2]),
      app: detail("list"),
    },
    {
      title: "Why it stays shallow",
      say: `When the root fills up, Postgres splits it and adds a level above. Each page points at a few hundred pages below it, so three levels reach millions of rows and four reach billions. Every lookup still reads only one page per level: that's the B in B-tree, balanced.`,
      table: peek,
      total: LOG_ROWS,
      pick: [0],
      btree: tree,
      app: detail("list"),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Compare a lookup by id with a range of ids: a range reads along the linked leaves.",
    queries: [
      `${EXPLAIN_RUN}SELECT *\nFROM order_log\nWHERE id BETWEEN 4000 AND 4100;`,
      "SELECT pg_relation_size('order_log_pkey') / 8192 AS index_pages,\n       pg_relation_size('order_log') / 8192 AS table_pages;",
    ],
  },
  claims: [
    { what: "order_log_pkey has one level above the leaves (a root)", sql: "SELECT level FROM bt_metap('order_log_pkey');", expect: [[1]] },
    { what: `order_log_pkey has ${LEAVES} leaf pages`, sql: "SELECT count(*) FROM bt_multi_page_stats('order_log_pkey', 1, -1) WHERE type = 'l';", expect: [[LEAVES]] },
    // A full leaf holds its ids plus one "high key" (the first id of the next leaf).
    { what: `every leaf but the last holds ${PER_LEAF} ids`, sql: `SELECT count(*) FROM bt_multi_page_stats('order_log_pkey', 1, -1) WHERE type = 'l' AND live_items = ${PER_LEAF + 1};`, expect: [[LEAVES - 1]] },
    { what: `the root holds one key per leaf (${LEAVES})`, sql: "SELECT live_items FROM bt_page_stats('order_log_pkey', (SELECT root FROM bt_metap('order_log_pkey')));", expect: [[LEAVES]] },
    { what: `the root's keys start at ${PER_LEAF + 1} and ${2 * PER_LEAF + 1}`, sql: "SELECT data FROM bt_page_items('order_log_pkey', (SELECT root FROM bt_metap('order_log_pkey'))) WHERE itemoffset IN (2, 3) ORDER BY itemoffset;",
      expect: [PER_LEAF + 1, 2 * PER_LEAF + 1].map((k) => [Array.from({ length: 8 }, (_, b) => (Math.floor(k / 256 ** b) % 256).toString(16).padStart(2, "0")).join(" ")]) },
    { what: "order_log fills 128 pages", sql: "SELECT pg_relation_size('order_log') / 8192;", expect: [[128]] },
  ],
  quiz: [
    {
      q: "Why is an index split into pages?",
      options: ["Postgres reads and writes whole 8 KB pages, and 20,000 entries don't fit in one", "Pages make the index sorted", "Each customer gets a page"],
      answer: 0,
      why: "Everything on disk is in fixed-size pages; a big index needs many, so a root page says which one to open.",
    },
    {
      q: "What does the root page of a two-level B-tree hold?",
      options: ["One key per leaf page, saying where each leaf starts", "Every id", "The first row of the table"],
      answer: 0,
      why: "The root is a small guide: compare the id with its keys to pick the one leaf that holds it.",
    },
    {
      q: "A table grows from 20,000 to 2 million rows. Roughly how many index pages does a lookup by id read?",
      options: ["One more level: about 3 or 4", "100 times as many", "All of them"],
      answer: 0,
      why: "Each level multiplies how many entries it can reach by hundreds, so the tree only gets a level deeper.",
    },
  ],
};
