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

/** Each order points at a customer, a dish and a rider. rider_id is NULL while the order waits for a rider. */
export const orders: SqlTable = {
  name: "orders",
  cols: ["id", "customer_id", "dish_id", "rider_id"],
  refs: { customer_id: "customers", dish_id: "dishes", rider_id: "riders" },
  rows: [
    [1, 1, 1, 1],
    [2, 2, 2, 2],
    [3, 1, 5, 1],
    [4, 4, 3, null],
    [5, 5, 4, 2],
    [6, 2, 1, null],
  ],
};

/** In creation order: a table comes after every table its keys point at. */
export const world: SqlTable[] = [dishes, customers, riders, orders];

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
  return tables.map((t) => {
    const cols = t.cols.map((c, j) => `  ${c} ${typeOf(t.rows.map((r) => r[j]))}${j === 0 && c === "id" ? " PRIMARY KEY" : ""}${t.refs?.[c] ? ` REFERENCES ${t.refs[c]} (id)` : ""}`);
    const rows = t.rows.map((r) => `  (${r.map(literal).join(", ")})`);
    return `CREATE TABLE ${t.name} (\n${cols.join(",\n")}\n);\nINSERT INTO ${t.name} (${t.cols.join(", ")}) VALUES\n${rows.join(",\n")};`;
  }).join("\n\n");
}
