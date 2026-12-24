/** Lesson 59: jsonb columns and their operators, a GIN index for them, and expression and partial indexes. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { LOG_ROWS, orders } from "../world";
import { EXPLAIN_RUN, choose, plan } from "./build";

const n = (x: number) => x.toLocaleString("en-US");
// jsonb writes keys shortest first, so this is how Postgres prints each value back.
const EXTRAS: Record<number, string> = {
  1: '{"note": "Ring the bell", "cutlery": false}',
  2: '{"spice": "extra"}',
  5: '{"spice": "extra", "cutlery": false}',
};
const X = orders.cols.length;
const withExtras: SqlTable = { ...orders, cols: [...orders.cols, "extras"], rows: orders.rows.map((r) => [...r, EXTRAS[r[0] as number] ?? null]) };
const has = (id: number, bit: string) => (EXTRAS[id] ?? "").includes(bit);
const spicy: Cell[][] = orders.rows.filter((r) => has(r[0] as number, '"spice": "extra"')).map((r) => [r[0], "extra"]);
const noCutlery: Cell[][] = orders.rows.filter((r) => has(r[0] as number, '"cutlery": false')).map((r) => [r[0]]);
const GIFT_EVERY = 500;
const gifts = Math.floor(LOG_ROWS / GIFT_EVERY);
const note = (id: number): Cell[] => [id, `{"gift": ${id % GIFT_EVERY === 0}, "spice": "${id % 3 === 0 ? "extra" : "normal"}"}`];
const notes: SqlTable = { name: "order_notes", cols: ["id", "extras"], rows: [1, 2, 3].map(note) };
const account = (id: number): Cell[] => [id, `Customer${id}@Example.com`, id % 100 !== 0];
const accounts: SqlTable = { name: "accounts", cols: ["id", "email", "verified"], rows: [1, 2, 3].map(account) };
const unverified = LOG_ROWS / 100;
const giftQuery = `${EXPLAIN_RUN}SELECT id FROM order_notes\nWHERE extras @> '{"gift": true}';`;
const GIFT_COND = `(extras @> '{"gift": true}'::jsonb)`;
const emailQuery = `${EXPLAIN_RUN}SELECT id FROM accounts\nWHERE lower(email) = 'customer42@example.com';`;
const EMAIL_COND = "(lower(email) = 'customer42@example.com'::text)";
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: "Admin", state, items: state === "list" ? [] : undefined, note });
const show = (title: string, cols: string[], rows: Cell[][]) => ({ title, state: "table" as const, table: { cols, rows } });

export const lesson: SqlLessonData = {
  slug: "json-and-special-indexes",
  title: "JSON and special indexes",
  brief: "A jsonb column holds a small document per row, for details that vary from row to row. Operators read inside it, and a GIN index makes searching it fast. Two more kinds of index solve everyday problems: an index on an expression, like lower(email), and a partial index that covers only the rows you search for.",
  steps: [
    {
      title: "A column of documents",
      say: "Some orders come with extras: a note for the rider, no cutlery, extra spice. Each order wants different ones, so a column per extra would be mostly NULL. A jsonb column holds a small document per row instead. Postgres stores it parsed, and prints keys shortest first.",
      query: `ALTER TABLE orders ADD COLUMN extras jsonb;\nUPDATE orders SET extras = CASE id\n  WHEN 1 THEN\n    '{"cutlery": false, "note": "Ring the bell"}'\n  WHEN 2 THEN '{"spice": "extra"}'\n  WHEN 5 THEN\n    '{"spice": "extra", "cutlery": false}'\n  END::jsonb;`,
      wire: "to-db",
      table: withExtras,
      show: [0, X],
      changed: withExtras.rows.flatMap((r, i): [number, number][] => (r[X] ? [[i, X]] : [])),
      app: admin("Extras saved on 3 orders"),
    },
    {
      title: "Reading a key with ->>",
      say: "->> reads one key's value as text. Orders without that key, or with no extras at all, give NULL, so the WHERE drops them.",
      query: "SELECT id, extras ->> 'spice' AS spice\nFROM orders\nWHERE extras ->> 'spice' = 'extra';",
      wire: "to-app",
      table: withExtras,
      show: [0, X],
      test: [X],
      result: { cols: ["id", "spice"], rows: spicy },
      app: { title: "Kitchen", state: "list", items: spicy.map((r) => ({ name: `Order ${r[0]}`, sub: "Extra spice" })) },
    },
    {
      title: "Contains, with @>",
      say: `@> asks: does this document contain that one? Orders 1 and 5 both say "cutlery": false, whatever else they hold. This is the operator an index on jsonb can help with.`,
      query: `SELECT id\nFROM orders\nWHERE extras @> '{"cutlery": false}';`,
      wire: "to-app",
      table: withExtras,
      show: [0, X],
      test: [X],
      result: { cols: ["id"], rows: noCutlery },
      app: { title: "Packing", state: "list", items: noCutlery.map((r) => ({ name: `Order ${r[0]}`, sub: "No cutlery" })) },
      ask: { q: `Which orders contain {"cutlery": false}?`, ...choose(["1 and 5", "Only 1", "1, 2 and 5"], "1 and 5") },
    },
    {
      title: "20,000 documents",
      say: `Give every one of the ${n(LOG_ROWS)} logged orders a document: its spice level, and a gift flag that's true on every ${GIFT_EVERY}th order, ${gifts} in all.`,
      query: `CREATE TABLE order_notes AS\nSELECT id, jsonb_build_object(\n  'spice', CASE WHEN id % 3 = 0\n    THEN 'extra' ELSE 'normal' END,\n  'gift', id % ${GIFT_EVERY} = 0) AS extras\nFROM order_log;\nANALYZE order_notes;`,
      wire: "to-db",
      table: notes,
      total: LOG_ROWS,
      app: admin(`${n(LOG_ROWS)} order notes`),
    },
    {
      title: "Searching every one",
      say: `Find the gift orders with @>. With no index, Postgres opens every document: a full scan, ${n(LOG_ROWS - gifts)} rows read and thrown away to find ${gifts}.`,
      query: giftQuery,
      wire: "to-app",
      table: notes,
      total: LOG_ROWS,
      result: plan([`Seq Scan on order_notes (actual rows=${gifts}.00 loops=1)`, `  Filter: ${GIFT_COND}`, `  Rows Removed by Filter: ${LOG_ROWS - gifts}`], [2]),
      app: admin(`Gift orders: ${gifts}`),
    },
    {
      title: "A GIN index",
      say: `A B-tree sorts whole values, which doesn't help with "contains". A GIN index lists every key and value found inside the documents, each with the rows that have it, like the index at the back of a book. Now Postgres looks up "gift": true and reads just those ${gifts} rows.`,
      query: `CREATE INDEX order_notes_extras\n  ON order_notes USING gin (extras);\n${giftQuery}`,
      wire: "to-app",
      table: notes,
      total: LOG_ROWS,
      result: plan([
        `Bitmap Heap Scan on order_notes (actual rows=${gifts}.00 loops=1)`,
        `  Recheck Cond: ${GIFT_COND}`,
        `  Heap Blocks: exact=${gifts}`,
        `  ->  Bitmap Index Scan on order_notes_extras (actual rows=${gifts}.00 loops=1)`,
        `        Index Cond: ${GIFT_COND}`,
        "        Index Searches: 1",
      ], [3]),
      app: admin(`Gift orders: ${gifts}, found through the index`),
    },
    {
      title: "Accounts, with an email index",
      say: `Now ${n(LOG_ROWS)} customer accounts, each with an email as the person typed it at sign-up, capitals and all, and an ordinary index on email.`,
      query: "CREATE TABLE accounts AS\nSELECT id,\n  'Customer' || id || '@Example.com' AS email,\n  id % 100 <> 0 AS verified\nFROM order_log;\nCREATE INDEX accounts_email ON accounts (email);\nANALYZE accounts;",
      wire: "to-db",
      table: accounts,
      total: LOG_ROWS,
      app: admin(`${n(LOG_ROWS)} accounts`),
    },
    {
      title: "An index the query can't use",
      say: "People type emails in any case, so the login looks up lower(email). There's an index on email, yet Postgres scans every row: the index is sorted by email as stored ('Customer42@…'), and it holds nothing about lower(email).",
      query: emailQuery,
      wire: "to-app",
      table: accounts,
      total: LOG_ROWS,
      result: plan(["Seq Scan on accounts (actual rows=1.00 loops=1)", `  Filter: ${EMAIL_COND}`, `  Rows Removed by Filter: ${LOG_ROWS - 1}`], [0]),
      app: { title: "Log in", state: "list", field: { label: "Email", value: "customer42@example.com" }, items: [{ name: "Customer 42", sub: `Found after reading ${n(LOG_ROWS)} rows` }] },
    },
    {
      title: "Index the expression",
      say: "So index what the query asks for: lower(email). Postgres stores each row's lower-cased email in the index, sorted, and the same lookup becomes an index scan that finds 1 row directly. Run ANALYZE after making one: Postgres keeps statistics on the indexed expression too, and without them it guesses.",
      query: `CREATE INDEX accounts_email_lower\n  ON accounts (lower(email));\nANALYZE accounts;\n${emailQuery}`,
      wire: "to-app",
      table: accounts,
      total: LOG_ROWS,
      result: plan(["Index Scan using accounts_email_lower on accounts (actual rows=1.00 loops=1)", `  Index Cond: ${EMAIL_COND}`, "  Index Searches: 1"], [0]),
      app: { title: "Log in", state: "list", field: { label: "Email", value: "customer42@example.com" }, items: [{ name: "Customer 42", sub: "Found through the index" }] },
    },
    {
      title: "A partial index",
      say: `Only ${unverified} of the ${n(LOG_ROWS)} accounts are unverified, and a reminder job looks only for those. A partial index, with a WHERE, holds just those rows: 16 kB instead of the 456 kB an index on every row takes, and nothing to update when a verified account changes. Queries with WHERE NOT verified use it.`,
      query: "ALTER TABLE accounts ADD PRIMARY KEY (id);\nCREATE INDEX accounts_unverified\n  ON accounts (id) WHERE NOT verified;\nSELECT\n  pg_size_pretty(pg_relation_size(\n    'accounts_pkey')) AS every_row,\n  pg_size_pretty(pg_relation_size(\n    'accounts_unverified')) AS unverified_only;",
      wire: "to-app",
      table: accounts,
      total: LOG_ROWS,
      result: { cols: ["every_row", "unverified_only"], rows: [["456 kB", "16 kB"]] },
      app: show("Index sizes", ["every row", "unverified only"], [["456 kB", "16 kB"]]),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Build documents, read inside them, and see which index a query picks.",
    queries: [
      "SELECT id, jsonb_build_object('qty', qty, 'late', qty > 1) AS doc\nFROM orders;",
      "SELECT '{\"spice\": \"extra\", \"tags\": [\"veg\", \"new\"]}'::jsonb -> 'tags' ->> 0 AS first_tag;",
      "CREATE INDEX IF NOT EXISTS customers_name_lower ON customers (lower(name));\nEXPLAIN SELECT * FROM customers WHERE lower(name) = 'asha';",
    ],
  },
  quiz: [
    {
      q: "What does extras ->> 'spice' return for a row whose extras has no spice key?",
      options: ["NULL", "An empty string", "An error"],
      answer: 0,
      why: "A missing key reads as NULL, so a WHERE on it simply leaves that row out.",
    },
    {
      q: "There's an index on email. Why doesn't WHERE lower(email) = … use it?",
      options: ["The index is sorted by email as stored, not by lower(email)", "Indexes don't work on text", "lower() is too slow"],
      answer: 0,
      why: "An index helps only with what it was built on. An index on lower(email) matches the query.",
    },
    {
      q: "What does a partial index (… WHERE NOT verified) hold?",
      options: ["Only the rows that match its WHERE", "Every row, sorted by verified", "Only the verified rows"],
      answer: 0,
      why: "It indexes just the rows its condition picks, so it's small and cheap to keep up to date.",
    },
  ],
};
