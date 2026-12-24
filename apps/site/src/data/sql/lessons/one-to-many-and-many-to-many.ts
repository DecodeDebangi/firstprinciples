/** Lesson 50: the key goes on the "many" side; two "many" sides need a table of pairs. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { dishes, orders } from "../world";
import { choose } from "./build";

const APP = "Menu";
const C = 1;
const counts: Cell[][] = [...new Set(orders.rows.map((r) => r[C]))]
  .sort((a, b) => (a as number) - (b as number))
  .map((id) => [id, orders.rows.filter((r) => r[C] === id).length]);
const listTags: Record<number, string> = { 1: "protein,light", 2: "spicy,protein", 3: "protein", 4: "spicey,protein", 5: "light" };
const TAGS = dishes.cols.length;
const tagged: SqlTable = { ...dishes, cols: [...dishes.cols, "tags"], rows: dishes.rows.map((r) => [...r, listTags[r[0] as number]]) };
const tags: SqlTable = { name: "tags", cols: ["id", "name"], rows: [[1, "spicy"], [2, "protein"], [3, "light"]] };
const pairs: Cell[][] = [[1, 2], [1, 3], [2, 1], [2, 2], [3, 2], [4, 1], [4, 2], [5, 3]];
const dishTags: SqlTable = { name: "dish_tags", cols: ["dish_id", "tag_id"], rows: pairs };
const dishName = (id: Cell) => dishes.rows.find((r) => r[0] === id)![1] as string;
const spicyRows = pairs.flatMap((p, i) => (p[1] === 1 ? [i] : []));
const spicy: Cell[][] = pairs.filter((p) => p[1] === 1).map((p) => [dishName(p[0])]).sort();
const perTag: Cell[][] = tags.rows.map((t) => [t[1], pairs.filter((p) => p[1] === t[0]).length]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
const menu = (rows: Cell[][], note?: string) => ({ title: APP, state: "list" as const, items: rows.map((r) => ({ name: String(r[0]), sub: r.length > 1 ? String(r[1]) : "" })), note });
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: "Admin", state, items: state === "list" ? [] : undefined, note });

export const lesson: SqlLessonData = {
  slug: "one-to-many-and-many-to-many",
  title: "One-to-many and many-to-many",
  brief: "One customer has many orders, so each order stores its customer's id: the key goes on the 'many' side. But a dish has many tags and a tag covers many dishes, and neither side can hold one id. That needs a third table, one row per pair.",
  steps: [
    {
      title: "One customer, many orders",
      say: `A customer can have many orders, but each order belongs to one customer. So the link lives on the orders side: each order holds one customer_id. A customer row couldn't hold a list of order ids, since a cell holds one value. Counting each customer's orders follows the link back.`,
      query: "SELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id\nORDER BY customer_id;",
      wire: "to-app",
      table: orders,
      pick: [C],
      result: { cols: ["customer_id", "orders"], rows: counts },
      app: admin(`Customers with orders: ${counts.length}`),
    },
    {
      title: "Dishes and tags",
      say: "Now tags on the menu: spicy, protein, light. Rajma chawal is both protein and light, and protein covers four dishes. Many on both sides. The tempting shortcut is a list in a text column.",
      query: "ALTER TABLE dishes ADD COLUMN tags text;\nUPDATE dishes SET tags = CASE id\n  WHEN 1 THEN 'protein,light'\n  WHEN 2 THEN 'spicy,protein'\n  WHEN 3 THEN 'protein'\n  WHEN 4 THEN 'spicey,protein'\n  ELSE 'light' END;",
      wire: "to-db",
      table: tagged,
      show: [0, 1, TAGS],
      changed: tagged.rows.map((_, i): [number, number] => [i, TAGS]),
      app: admin("Tags typed in as text"),
    },
    {
      title: "Searching inside a list",
      say: "Search for spicy dishes with LIKE. Egg bhurji roti is missing: someone typed 'spicey', and nothing checked it. A list in a cell can't be checked against real tags, can't use an index for the search, and counting dishes per tag means taking strings apart.",
      query: "SELECT name\nFROM dishes\nWHERE tags LIKE '%spicy%';",
      wire: "to-app",
      table: tagged,
      show: [0, 1, TAGS],
      test: [TAGS],
      result: { cols: ["name"], rows: [["Chicken curry rice"]] },
      app: menu([["Chicken curry rice"]], "Spicy: 1 dish (one is missing)"),
      ask: { q: "Which dishes does the LIKE search find?", ...choose(["Only Chicken curry rice", "Chicken curry rice and Egg bhurji roti", "No dishes"], "Only Chicken curry rice") },
    },
    {
      title: "A table of tags",
      say: "Drop the list. Each tag becomes a row of its own, with an id and a name that can't repeat.",
      query: "ALTER TABLE dishes DROP COLUMN tags;\nCREATE TABLE tags (\n  id integer PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nINSERT INTO tags VALUES\n  (1, 'spicy'), (2, 'protein'), (3, 'light');",
      wire: "to-db",
      table: tags,
      app: admin("3 tags"),
    },
    {
      title: "A table of pairs",
      say: "Then one table whose rows are pairs: this dish has this tag. Both columns are foreign keys, so a pair can only name a real dish and a real tag. Together they're the primary key, so the same pair can't be stored twice.",
      query: "CREATE TABLE dish_tags (\n  dish_id integer REFERENCES dishes (id),\n  tag_id integer REFERENCES tags (id),\n  PRIMARY KEY (dish_id, tag_id)\n);\nINSERT INTO dish_tags VALUES (1, 2), (1, 3),\n  (2, 1), (2, 2), (3, 2), (4, 1), (4, 2), (5, 3);",
      wire: "to-db",
      table: dishTags,
      app: admin(`${pairs.length} dish-tag pairs`),
    },
    {
      title: "Spicy dishes, both of them",
      say: `Join through the pairs. Tag 1 is spicy, and the pairs with tag_id 1 point at dishes 2 and 4: Chicken curry rice and Egg bhurji roti. No typo can hide a dish now, because a tag is an id, not text typed in each time.`,
      query: "SELECT d.name\nFROM dishes AS d\nJOIN dish_tags AS dt ON dt.dish_id = d.id\nJOIN tags AS t ON t.id = dt.tag_id\nWHERE t.name = 'spicy'\nORDER BY d.name;",
      wire: "to-app",
      table: dishTags,
      lit: spicyRows,
      test: [1],
      result: { cols: ["name"], rows: spicy },
      app: menu(spicy, `Spicy: ${spicy.length} dishes`),
    },
    {
      title: "Counting from the other side",
      say: "The same pairs answer the question from the tag's side: how many dishes each tag covers. One GROUP BY, no strings to take apart.",
      query: "SELECT t.name, COUNT(*) AS dishes\nFROM tags AS t\nJOIN dish_tags AS dt ON dt.tag_id = t.id\nGROUP BY t.name\nORDER BY t.name;",
      wire: "to-app",
      table: dishTags,
      test: [1],
      result: { cols: ["name", "dishes"], rows: perTag },
      app: menu(perTag.map((r) => [r[0], `${r[1]} dishes`])),
    },
    {
      title: "No repeats",
      say: "Tag Egg bhurji roti as spicy a second time and the primary key refuses it. A pair naming tag 9, which doesn't exist, would be refused by the foreign key the same way.",
      query: "INSERT INTO dish_tags VALUES (4, 1);",
      wire: "to-app",
      table: dishTags,
      error: 'duplicate key value violates unique constraint "dish_tags_pkey"',
      app: admin("Already tagged spicy", "error"),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Build a small tag table of your own, count each customer's orders, and see the foreign key stop an order for a customer who doesn't exist.",
    queries: [
      "CREATE TABLE IF NOT EXISTS tags (\n  id integer PRIMARY KEY, name text UNIQUE);\nCREATE TABLE IF NOT EXISTS dish_tags (\n  dish_id integer REFERENCES dishes (id),\n  tag_id integer REFERENCES tags (id),\n  PRIMARY KEY (dish_id, tag_id));\nINSERT INTO tags VALUES (1, 'spicy'), (2, 'light')\n  ON CONFLICT DO NOTHING;\nINSERT INTO dish_tags VALUES (2, 1), (4, 1), (5, 2)\n  ON CONFLICT DO NOTHING;\nSELECT * FROM dish_tags;",
      "SELECT c.name, COUNT(o.id) AS orders\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.id\nGROUP BY c.id, c.name\nORDER BY c.id;",
      { sql: "INSERT INTO orders (id, customer_id, dish_id, qty, placed_at)\nVALUES (7, 99, 1, 1, now());", fails: true, because: "foreign key" },
    ],
  },
  quiz: [
    {
      q: "One customer has many orders. Which table holds the link?",
      options: ["orders, with a customer_id column", "customers, with a list of order ids", "A new table of pairs"],
      answer: 0,
      why: "Each order belongs to one customer, so each order row can hold that one id. A customer row can't hold a list in one cell.",
    },
    {
      q: "Dishes have many tags and tags cover many dishes. How is that stored?",
      options: ["A third table with one row per dish-tag pair", "A tags text column on dishes", "A dish_id column on tags"],
      answer: 0,
      why: "Neither side can hold a single id for the other, so each link becomes its own row in a table of pairs.",
    },
    {
      q: "Why make (dish_id, tag_id) the primary key of dish_tags?",
      options: ["So the same dish can't get the same tag twice", "So the table sorts faster", "So tags can be deleted"],
      answer: 0,
      why: "A primary key can't repeat, so storing the same pair a second time fails.",
    },
  ],
};
