/**
 * The course's one example world: a tiffin delivery app. Lessons draw these tables, and the in-browser Postgres
 * (lib/sqlEngine.ts) is seeded from the same rows, so what a lesson shows and what a reader's query returns can't
 * drift apart. Add tables here as lessons need them.
 */
import type { Cell, SqlTable } from "./types";

export const dishes: SqlTable = {
  name: "dishes",
  cols: ["id", "name", "kitchen", "price", "veg"],
  rows: [
    [1, "Rajma chawal", "Maa's Kitchen", 120, true],
    [2, "Chicken curry rice", "Spice Box", 180, false],
    [3, "Paneer paratha", "Maa's Kitchen", 90, true],
    [4, "Egg bhurji roti", "Spice Box", 110, false],
    [5, "Dal khichdi", "Green Bowl", 100, true],
  ],
};

/** referred_by is the id of the customer who invited them, or NULL for someone who joined on their own. */
export const customers: SqlTable = {
  name: "customers",
  cols: ["id", "name", "area", "referred_by"],
  rows: [
    [1, "Asha", "Koramangala", null],
    [2, "Rohan", "Indiranagar", 1],
    [3, "Meera", "Koramangala", null],
    [4, "Kabir", "HSR Layout", 2],
    [5, "Zoya", "Indiranagar", 1],
    [6, "Dev", "HSR Layout", null],
  ],
};

export const riders: SqlTable = {
  name: "riders",
  cols: ["id", "name"],
  rows: [
    [1, "Imran"],
    [2, "Sunita"],
    [3, "Joseph"],
  ],
};

/**
 * Each order points at a customer, a dish and a rider; rider_id is NULL while the order waits for a rider. qty is
 * how many plates. placed_at is a moment in time, stored and shown in UTC (+00); India is UTC+5:30, so order 4, at
 * 18:45 UTC on the 21st, was placed at 00:15 on the 22nd in India.
 */
export const orders: SqlTable = {
  name: "orders",
  cols: ["id", "customer_id", "dish_id", "rider_id", "qty", "placed_at"],
  refs: { customer_id: "customers", dish_id: "dishes", rider_id: "riders" },
  types: { placed_at: "timestamptz" },
  rows: [
    [1, 1, 1, 1, 2, "2026-12-21 06:40:00+00"],
    [2, 2, 2, 2, 1, "2026-12-21 07:05:00+00"],
    [3, 1, 5, 1, 1, "2026-12-21 14:30:00+00"],
    [4, 4, 3, null, 3, "2026-12-21 18:45:00+00"],
    [5, 5, 4, 2, 1, "2026-12-22 06:50:00+00"],
    [6, 2, 1, null, 2, "2026-12-22 07:20:00+00"],
  ],
};

/** Money customers have added to the app, in rupees, to pay for orders. */
export const wallets: SqlTable = {
  name: "wallets",
  cols: ["id", "customer_id", "balance"],
  refs: { customer_id: "customers" },
  rows: [
    [1, 1, 400],
    [2, 2, 150],
    [3, 5, 250],
  ],
};

/** What customers wrote about their dishes, for the full-text search lesson. */
export const reviews: SqlTable = {
  name: "reviews",
  cols: ["id", "dish_id", "body"],
  refs: { dish_id: "dishes" },
  rows: [
    [1, 1, "Rajma was thick and spicy, rice perfectly cooked"],
    [2, 2, "Too spicy for me, but the chicken was tender"],
    [3, 3, "Parathas arrived warm with plenty of paneer"],
    [4, 5, "Simple khichdi, light and comforting"],
    [5, 3, "The paratha was cold and a little dry"],
    [6, 4, "Fresh eggs and soft rotis, cooks know their job"],
  ],
};

/**
 * A year of orders for the speed chapter: 20,000 rows made by a formula, so they are the same on every load and the
 * planner's choices can be checked. It's far too big to draw: lessons draw its first rows (`logRows`) with a `total`.
 * customer_id runs over 500 customers (only the first six are in `customers`); order g is placed 13 minutes after
 * order g - 1, from 2026-01-01 00:13 UTC.
 */
export const LOG_ROWS = 20000;
export const LOG_CUSTOMERS = 500;
const LOG_START = Date.UTC(2026, 0, 1);
const LOG_STEP_MIN = 13;
const pad = (n: number) => String(n).padStart(2, "0");
/** A UTC moment as Postgres writes a timestamptz: 2026-01-01 00:13:00+00. */
export function pgTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+00`;
}
/** Row g of order_log, exactly as the SQL below makes it. */
export function logRow(g: number): Cell[] {
  return [g, (g * 37) % LOG_CUSTOMERS + 1, g % 5 + 1, g % 3 + 1, pgTime(LOG_START + g * LOG_STEP_MIN * 60000)];
}
export const logCols = ["id", "customer_id", "dish_id", "qty", "placed_at"];
/** The first `n` rows of order_log, for drawing. */
export const logRows = (n: number): SqlTable => ({ name: "order_log", cols: logCols, rows: Array.from({ length: n }, (_, i) => logRow(i + 1)) });
const logSql = `CREATE TABLE order_log AS
SELECT g AS id, (g * 37) % ${LOG_CUSTOMERS} + 1 AS customer_id, g % 5 + 1 AS dish_id, g % 3 + 1 AS qty,
       timestamptz '2026-01-01 00:00:00+00' + g * interval '${LOG_STEP_MIN} minutes' AS placed_at
FROM generate_series(1, ${LOG_ROWS}) AS g;
ALTER TABLE order_log ADD PRIMARY KEY (id);`;

/**
 * Tools for looking inside Postgres, used by the "Inside the database" chapter: pageinspect reads a table's raw
 * pages (row versions), pg_walinspect reads the write-ahead log. Run this after seedSql() on a PGlite made with both
 * in its `extensions` option. The playground always does; verify-sql does only for lessons that use them, because
 * PGlite hangs after a few dozen databases with extensions in one process.
 */
export const EXTENSIONS_SQL = "CREATE EXTENSION IF NOT EXISTS pageinspect;\nCREATE EXTENSION IF NOT EXISTS pg_walinspect;";
/** Functions from those extensions: a lesson whose SQL mentions one needs them. */
export const USES_EXTENSIONS = /\b(get_raw_page|heap_page_items|page_header|bt_\w+|pg_get_wal\w*|pg_walinspect)\b/i;

/** In creation order: a table comes after every table its keys point at. */
export const world: SqlTable[] = [dishes, customers, riders, orders, wallets, reviews];

/** A column's Postgres type, from the values in it (NULLs ignored). */
function typeOf(values: Cell[]): string {
  const vs = values.filter((v) => v !== null);
  if (vs.every((v) => typeof v === "boolean")) return "boolean";
  if (vs.every((v) => typeof v === "number" && Number.isInteger(v))) return "integer";
  if (vs.every((v) => typeof v === "number")) return "numeric";
  return "text";
}

const literal = (v: Cell) => v === null ? "NULL" : typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v);

/** CREATE TABLE + INSERT for every table in the world. A first column called id becomes the primary key; `refs` become foreign keys. */
export function seedSql(tables: SqlTable[] = world): string {
  // Times are shown in UTC unless a reader changes it with SET TimeZone (Reset runs this again).
  // A recreated public schema (Reset) loses the default right for every role to use it; roles made in lessons need it.
  return "SET TimeZone = 'UTC';\nGRANT USAGE ON SCHEMA public TO PUBLIC;\n\n" + tables.map((t) => {
    const cols = t.cols.map((c, j) => `  ${c} ${t.types?.[c] ?? typeOf(t.rows.map((r) => r[j]))}${j === 0 && c === "id" ? " PRIMARY KEY" : ""}${t.refs?.[c] ? ` REFERENCES ${t.refs[c]} (id)` : ""}`);
    const rows = t.rows.map((r) => `  (${r.map(literal).join(", ")})`);
    return `CREATE TABLE ${t.name} (\n${cols.join(",\n")}\n);\nINSERT INTO ${t.name} (${t.cols.join(", ")}) VALUES\n${rows.join(",\n")};`;
  }).join("\n\n") + (tables === world ? `\n\n${logSql}\n\n-- Fresh statistics, so the planner's estimates are the same on every load.\nANALYZE;` : "");
}
