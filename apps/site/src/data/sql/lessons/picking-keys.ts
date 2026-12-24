/** Lesson 51: a key made of real-world data has to change when the world does; a meaningless id never needs to. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { dishes } from "../world";

const APP = "Admin";
const K = 2; // dishes.kitchen
const names = [...new Set(dishes.rows.map((r) => r[K] as string))].sort();
const byName: SqlTable = { name: "kitchens", cols: ["name"], rows: names.map((n) => [n]) };
const idOf = (n: Cell) => names.indexOf(n as string) + 1;
const withIds: SqlTable = { name: "kitchens", cols: ["id", "name"], rows: names.map((n, i) => [i + 1, n]) };
const KID = dishes.cols.length;
const linked: SqlTable = { ...dishes, cols: [...dishes.cols, "kitchen_id"], rows: dishes.rows.map((r) => [...r, idOf(r[K])]) };
const keep = linked.cols.map((_, j) => j).filter((j) => j !== K);
const slim: SqlTable = { ...dishes, cols: keep.map((j) => linked.cols[j]), rows: linked.rows.map((r) => keep.map((j) => r[j])) };
const SPICE = idOf("Spice Box");
const NEW = "Spice Box Express";
const renamed: SqlTable = { ...withIds, rows: withIds.rows.map((r) => (r[0] === SPICE ? [r[0], NEW] : r)) };
const spiceDishes = dishes.rows.filter((r) => r[K] === "Spice Box").map((r) => r[1]);
const joined: Cell[][] = dishes.rows.map((r) => [r[1], r[K] === "Spice Box" ? NEW : r[K]]);
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: APP, state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "picking-keys",
  title: "Picking keys",
  brief: "A primary key is what every other table uses to point at a row, so it should never need to change. Names, phone numbers and emails all change. So give each row a meaningless id as its key, and keep the real-world value UNIQUE beside it.",
  steps: [
    {
      title: "A kitchen is just text",
      say: `Dishes store their kitchen as a name typed into each row: "Spice Box" twice, "Maa's Kitchen" twice. There's no kitchens table, so nothing says which kitchens exist. Time to make one. What should its key be?`,
      table: dishes,
      test: [K],
      app: admin(`${names.length} kitchens, only as text`),
    },
    {
      title: "The name as the key",
      say: "The name looks like a fine key: every kitchen has one, and no two share it. Make it the primary key, and point dishes.kitchen at it with a foreign key.",
      query: "CREATE TABLE kitchens (name text PRIMARY KEY);\nINSERT INTO kitchens\nSELECT DISTINCT kitchen FROM dishes;\nALTER TABLE dishes ADD FOREIGN KEY (kitchen)\n  REFERENCES kitchens (name);",
      wire: "to-db",
      table: byName,
      app: admin("kitchens keyed by name"),
    },
    {
      title: "Then a kitchen renames",
      say: `Spice Box rebrands as ${NEW}. The rename fails: ${spiceDishes.join(" and ")} point at the old name, and the foreign key won't leave them pointing at nothing. ON UPDATE CASCADE would rewrite every one of them, and every row pointing at those, in one big locked write. The key was never meant to change, but names do.`,
      query: `UPDATE kitchens\nSET name = '${NEW}'\nWHERE name = 'Spice Box';`,
      wire: "to-app",
      table: byName,
      error: 'update or delete on table "kitchens" violates foreign key constraint "dishes_kitchen_fkey" on table "dishes"',
      app: admin("Couldn't rename Spice Box", "error"),
    },
    {
      title: "A key that means nothing",
      say: "Start again with a key that carries no meaning: a number Postgres hands out, 1, 2, 3, in order. GENERATED ALWAYS AS IDENTITY does that. Nobody will ever have a reason to change it. The name stays, as an ordinary column that must be unique.",
      query: "DROP TABLE kitchens CASCADE;\nCREATE TABLE kitchens (\n  id integer GENERATED ALWAYS AS IDENTITY\n    PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nINSERT INTO kitchens (name)\nSELECT DISTINCT kitchen FROM dishes\nORDER BY kitchen;",
      wire: "to-db",
      table: withIds,
      app: admin("kitchens keyed by id"),
    },
    {
      title: "Point dishes at the id",
      say: "Give dishes a kitchen_id that refers to kitchens.id, and fill it by matching the names one last time.",
      query: "ALTER TABLE dishes\n  ADD COLUMN kitchen_id integer\n  REFERENCES kitchens (id);\nUPDATE dishes AS d SET kitchen_id = k.id\nFROM kitchens AS k\nWHERE k.name = d.kitchen;",
      wire: "to-db",
      table: linked,
      pick: [KID],
      changed: linked.rows.map((_, i): [number, number] => [i, KID]),
      app: admin("Dishes linked by kitchen_id"),
    },
    {
      title: "Drop the typed-in name",
      say: "Now the old text column is a second copy of the kitchen's name, so drop it. Each dish says which kitchen by id, and the name lives only in kitchens.",
      query: "ALTER TABLE dishes DROP COLUMN kitchen;",
      wire: "to-db",
      table: slim,
      app: admin("dishes.kitchen dropped"),
    },
    {
      title: "Renaming is one cell",
      say: `Rename Spice Box again. This time it's one cell in kitchens: no dish row changes, because the dishes point at id ${SPICE}, and id ${SPICE} hasn't moved.`,
      query: `UPDATE kitchens\nSET name = '${NEW}'\nWHERE id = ${SPICE};`,
      wire: "to-db",
      table: renamed,
      changed: [[SPICE - 1, 1]],
      app: admin(`Renamed to ${NEW}`),
    },
    {
      title: "Every dish shows the new name",
      say: "A join looks the name up through the id, so every Spice Box dish shows the new name straight away.",
      query: "SELECT d.name, k.name AS kitchen\nFROM dishes AS d\nJOIN kitchens AS k ON k.id = d.kitchen_id\nORDER BY d.id;",
      wire: "to-app",
      table: renamed,
      lit: [SPICE - 1],
      result: { cols: ["name", "kitchen"], rows: joined },
      app: { title: "Menu", state: "list", items: joined.map((r) => ({ name: String(r[0]), sub: String(r[1]) })) },
    },
    {
      title: "The name still can't repeat",
      say: "A meaningless id doesn't make the name a free-for-all. UNIQUE on the name still stops a second Green Bowl. (When ids must be made outside the database, say on a phone that's offline, use a random uuid instead of a counter: gen_random_uuid().)",
      query: "INSERT INTO kitchens (name)\nVALUES ('Green Bowl');",
      wire: "to-app",
      table: renamed,
      error: 'duplicate key value violates unique constraint "kitchens_name_key"',
      app: admin("Green Bowl already exists", "error"),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Make a table with an identity key, try to choose the id yourself, and make a random uuid.",
    queries: [
      "CREATE TABLE IF NOT EXISTS kitchens (\n  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nINSERT INTO kitchens (name)\nVALUES ('Green Bowl'), ('Spice Box')\nON CONFLICT DO NOTHING;\nSELECT * FROM kitchens;",
      { sql: "CREATE TABLE IF NOT EXISTS kitchens (\n  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nINSERT INTO kitchens (id, name) VALUES (9, 'Tiffin Hub');", fails: true, because: "non-DEFAULT" },
      "SELECT gen_random_uuid() AS id;",
    ],
  },
  quiz: [
    {
      q: "Why is a kitchen's name a poor primary key?",
      options: ["Names change, and every row pointing at the old name would have to change too", "Names are too long to compare", "Postgres doesn't allow text keys"],
      answer: 0,
      why: "Other tables store the key to point at the row. A key that changes drags every one of those rows along with it.",
    },
    {
      q: "Once kitchens have an id key, how do you stop two kitchens with the same name?",
      options: ["Put UNIQUE on the name column", "You can't any more", "Make the id UNIQUE"],
      answer: 0,
      why: "The id identifies the row; UNIQUE on the name still keeps the real-world value from repeating.",
    },
    {
      q: "When is a random uuid a better key than a counting id?",
      options: ["When ids must be made outside the database, e.g. offline on a phone", "Always, because it's faster", "When the table is small"],
      answer: 0,
      why: "A counter needs the database to hand out the next number. A random uuid can be made anywhere without clashing.",
    },
  ],
};
