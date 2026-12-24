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

/** In creation order: a table comes after every table its keys point at. */
export const world: SqlTable[] = [dishes, customers, riders, orders, wallets];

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
  return "SET TimeZone = 'UTC';\n\n" + tables.map((t) => {
    const cols = t.cols.map((c, j) => `  ${c} ${t.types?.[c] ?? typeOf(t.rows.map((r) => r[j]))}${j === 0 && c === "id" ? " PRIMARY KEY" : ""}${t.refs?.[c] ? ` REFERENCES ${t.refs[c]} (id)` : ""}`);
    const rows = t.rows.map((r) => `  (${r.map(literal).join(", ")})`);
    return `CREATE TABLE ${t.name} (\n${cols.join(",\n")}\n);\nINSERT INTO ${t.name} (${t.cols.join(", ")}) VALUES\n${rows.join(",\n")};`;
  }).join("\n\n");
}
