/** Lesson 65: a row must fit in an 8 kB page; big values are compressed, and if still too big, moved to a TOAST table. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { choose } from "./build";

const REPEATED = "Ring the bell. ";
const REPEATS = 1000;
const MD5S = 400;
const REP_BYTES = REPEATED.length * REPEATS;
const RAND_BYTES = MD5S * 32;
const REP_STORED = 92;
const RAND_STORED = 12598;
// The notes' bodies are far too long to draw, so the lesson draws a view of their sizes instead.
const sizes: SqlTable = {
  name: "note_sizes",
  cols: ["id", "kind", "bytes", "stored"],
  rows: [[1, "repeated", REP_BYTES, REP_STORED], [2, "random", RAND_BYTES, RAND_STORED]],
};
const BYTES = [0, 1, 2];
const n = (x: number) => x.toLocaleString("en-US");
const app = (title: string, cols: string[], rows: Cell[][], note?: string) => ({ title, state: "table" as const, table: { cols, rows }, note });

export const lesson: SqlLessonData = {
  slug: "where-big-values-go",
  title: "Where big values go",
  brief: "A row has to fit in one 8 kB page, yet a text or jsonb value can be megabytes. Postgres first tries to compress a big value; if it's still too big, it moves it to a separate TOAST table and leaves a small pointer in the row. Queries that don't ask for the big column never touch it.",
  steps: [
    {
      title: "Two long notes",
      say: `Two delivery notes: one is "${REPEATED.trim()}" typed ${n(REPEATS)} times (${n(REP_BYTES)} bytes), the other ${MD5S} random-looking strings (${n(RAND_BYTES)} bytes). A view, note_sizes, shows their sizes, since the notes themselves are too long to draw.`,
      query: `CREATE TABLE notes AS\nSELECT 1 AS id, 'repeated' AS kind,\n  repeat('${REPEATED}', ${REPEATS}) AS body\nUNION ALL\nSELECT 2, 'random',\n  string_agg(md5(g::text), '')\nFROM generate_series(1, ${MD5S}) AS g;\nCREATE VIEW note_sizes AS\nSELECT id, kind, octet_length(body) AS bytes,\n  pg_column_size(body) AS stored\nFROM notes;`,
      wire: "to-db",
      table: sizes,
      show: BYTES,
      app: app("Notes", ["kind", "bytes"], sizes.rows.map((r) => [r[1], r[2]])),
    },
    {
      title: "A page is 8 kB",
      say: `Every table is stored in pages of 8,192 bytes, and a row must fit in one. Both notes are bigger than a whole page, so neither row can hold its note as it is.`,
      query: "SELECT current_setting('block_size')\n  AS page_bytes;",
      wire: "to-app",
      table: sizes,
      show: BYTES,
      test: [2],
      result: { cols: ["page_bytes"], rows: [["8192"]] },
      app: app("Database", ["page bytes"], [["8192"]]),
    },
    {
      title: "First, compress",
      say: `pg_column_size says how many bytes a value really takes. Any value over about 2 kB is compressed first: the repeated note shrinks from ${n(REP_BYTES)} bytes to ${REP_STORED}, and fits in its row easily. The random one barely shrinks (${n(RAND_STORED)} bytes), because there's no repetition to squeeze out.`,
      query: "SELECT id, kind, bytes, stored\nFROM note_sizes\nORDER BY id;",
      wire: "to-app",
      table: sizes,
      pick: [3],
      result: { cols: sizes.cols, rows: sizes.rows },
      app: app("Notes", ["kind", "bytes", "stored"], sizes.rows.map((r) => [r[1], r[2], r[3]])),
      ask: { q: `The repeated note is ${n(REP_BYTES)} bytes long. Roughly how much space does it take?`, ...choose(["About 100 bytes", `About ${n(REP_BYTES)} bytes`, "8 kB"], "About 100 bytes") },
    },
    {
      title: "Too big still: TOAST",
      say: "The random note is still too big for a row, so Postgres moves it out to the table's TOAST table (The Oversized-Attribute Storage Technique), cut into chunks, and leaves an 18-byte pointer in the row. The notes table itself is a single 8 kB page; its TOAST table holds the 12 kB note.",
      query: "SELECT pg_size_pretty(\n    pg_relation_size('notes')) AS main,\n  pg_size_pretty(\n    pg_relation_size(reltoastrelid)) AS toast\nFROM pg_class\nWHERE relname = 'notes';",
      wire: "to-app",
      table: sizes,
      pick: [3],
      result: { cols: ["main", "toast"], rows: [["8192 bytes", "16 kB"]] },
      app: app("Disk", ["main table", "TOAST"], [["8192 bytes", "16 kB"]]),
    },
    {
      title: "Skip the big column, skip the work",
      say: "A query that doesn't name body never opens the TOAST table: listing notes by kind reads one small page. SELECT * would fetch and decompress every note. So name the columns you need when a table has big ones. jsonb documents (the JSON lesson) are stored the same way, and an UPDATE that leaves body alone keeps pointing at the same TOAST data instead of copying it.",
      query: "SELECT id, kind\nFROM notes\nORDER BY id;",
      wire: "to-app",
      table: sizes,
      show: [0, 1],
      result: { cols: ["id", "kind"], rows: sizes.rows.map((r) => [r[0], r[1]]) },
      app: { title: "Notes", state: "list", items: sizes.rows.map((r) => ({ name: `Note ${r[0]}`, sub: String(r[1]) })) },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Measure stored sizes, and find a table's TOAST table.",
    queries: [
      "SELECT pg_column_size(repeat('a', 100)) AS small,\n       pg_column_size(repeat('a', 5000)) AS big_but_compressible;",
      "SELECT relname, reltoastrelid::regclass AS toast_table\nFROM pg_class\nWHERE relname IN ('dishes', 'customers', 'orders');",
      "SELECT pg_column_size(jsonb_build_object('note', repeat('x', 4000))) AS jsonb_stored;",
    ],
  },
  quiz: [
    {
      q: "What does Postgres try first with a value bigger than about 2 kB?",
      options: ["Compressing it", "Rejecting it", "Splitting the row across two pages"],
      answer: 0,
      why: "Big values are compressed first; only values still too big are moved out to the TOAST table.",
    },
    {
      q: "Where does a big value go if compression isn't enough?",
      options: ["To the table's TOAST table, with a pointer left in the row", "To the write-ahead log only", "Nowhere; the insert fails"],
      answer: 0,
      why: "TOAST stores it in chunks in a side table; the row keeps a small pointer to it.",
    },
    {
      q: "Why name columns instead of SELECT * on a table with big text columns?",
      options: ["Queries that skip the big column never read its TOAST data", "SELECT * is a syntax error", "It sorts faster"],
      answer: 0,
      why: "Fetching a TOASTed value means reading and decompressing its chunks; leaving the column out avoids that work.",
    },
  ],
};
