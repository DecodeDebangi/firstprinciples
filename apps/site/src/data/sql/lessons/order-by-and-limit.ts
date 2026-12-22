/** Lesson 5: ORDER BY sorts the result after every row is gathered; LIMIT and OFFSET cut it. */
import type { Cell, SqlLessonData, SqlResult, SqlStep } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees } from "./build";

const MENU = "Today's menu";
const pick = [1, 3];
const all = every(dishes.rows.length);
const cols = ["name", "price"];
const asIs: Cell[][] = dishes.rows.map((r) => [r[1], r[3]]);
const cheapFirst = [...asIs].sort((a, b) => (a[1] as number) - (b[1] as number));
const dearFirst = [...cheapFirst].reverse();
const result = (rows: Cell[][]): SqlResult => ({ cols, rows });
const menu = (rows: Cell[][], chips: string[]) => list(MENU, result(rows), (x) => String(x[0]), (x) => rupees(x[1]), { chips });
const names = (rows: Cell[][]) => rows.map((r) => r[0]).join(", ");
const top3 = dearFirst.slice(0, 3);
const page2 = cheapFirst.slice(2, 4);

const ascQuery = "SELECT name, price\nFROM dishes\nORDER BY price;";
const at = (s: Omit<SqlStep, "table" | "pick" | "done">): SqlStep => ({ table: dishes, pick, done: all, ...s });

export const lesson: SqlLessonData = {
  slug: "order-by-and-limit",
  title: "ORDER BY and LIMIT",
  brief: "Rows come back in no promised order unless you ask for one. ORDER BY sorts the result, and LIMIT and OFFSET cut it into a top N or a page.",
  steps: [
    {
      title: "Cheapest first",
      say: "The menu gets a sort button. ORDER BY price asks for the result sorted by price, smallest first. Without ORDER BY the database sends rows in whatever order is quickest for it; the order in earlier lessons was luck, not a promise.",
      query: ascQuery,
      wire: "to-db",
      table: dishes,
      pick,
      test: [3],
      app: { title: MENU, state: "waiting", chips: ["Sort: price ↑"] },
    },
    at({
      title: "Gather every row",
      say: `The database can't send the cheapest dish until it has seen every price, so first it gathers all ${dishes.rows.length} rows, in the order it finds them.`,
      query: ascQuery,
      test: [3],
      building: true,
      result: result(asIs),
      app: { title: MENU, state: "waiting", chips: ["Sort: price ↑"] },
    }),
    at({
      title: "Sort by price",
      say: `Then it sorts them by price: ${cheapFirst.map((r) => rupees(r[1])).join(", ")}. ${cheapFirst[0][0]} moves to the top, and only now does the result go back to the app.`,
      query: ascQuery,
      wire: "to-app",
      test: [3],
      result: result(cheapFirst),
      app: menu(cheapFirst, ["Sort: price ↑"]),
      ask: { q: "Which dish comes first?", ...choose([String(asIs[0][0]), String(cheapFirst[0][0]), String(dearFirst[0][0])], String(cheapFirst[0][0])) },
    }),
    at({
      title: "Most expensive first",
      say: `DESC (descending) flips the order: biggest first, so ${dearFirst[0][0]} at ${rupees(dearFirst[0][1])} leads. ASC (ascending, smallest first) is what you get when you don't say.`,
      query: "SELECT name, price\nFROM dishes\nORDER BY price DESC;",
      wire: "to-app",
      test: [3],
      result: result(dearFirst),
      app: menu(dearFirst, ["Sort: price ↓"]),
    }),
    at({
      title: "Only the top 3",
      say: `LIMIT 3 cuts the sorted result after 3 rows: ${names(top3)}. LIMIT is applied after ORDER BY, which is why this is the top 3. LIMIT without ORDER BY gives whichever 3 rows come first, with no promise which.`,
      query: "SELECT name, price\nFROM dishes\nORDER BY price DESC\nLIMIT 3;",
      wire: "to-app",
      test: [3],
      result: result(top3),
      app: menu(top3, ["Top 3 treats"]),
      ask: { q: "Which rows does LIMIT 3 keep here?", ...choose(["The 3 most expensive", "The first 3 rows of the table", "Any 3 rows"], "The 3 most expensive") },
    }),
    at({
      title: "Page 2",
      say: `Long lists come in pages. OFFSET 2 skips the first 2 rows of the sorted result, then LIMIT 2 keeps the next 2: ${names(page2)}. Page 3 would be OFFSET 4. (Chapter 8 shows why big offsets get slow.)`,
      query: "SELECT name, price\nFROM dishes\nORDER BY price\nLIMIT 2 OFFSET 2;",
      wire: "to-app",
      test: [3],
      result: result(page2),
      app: menu(page2, ["Page 2 of 3"]),
    }),
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the dishes table. Sort by text, by two columns (the second breaks ties in the first), or ask for just the single cheapest dish.",
    queries: [
      "SELECT name, price\nFROM dishes\nORDER BY name;",
      "SELECT kitchen, name, price\nFROM dishes\nORDER BY kitchen, price DESC;",
      "SELECT name, price\nFROM dishes\nORDER BY price\nLIMIT 1;",
      "SELECT name, price\nFROM dishes\nORDER BY price\nLIMIT 2 OFFSET 4;",
    ],
  },
  quiz: [
    {
      q: "Which line lists dishes from most to least expensive?",
      options: ["ORDER BY price", "ORDER BY price DESC", "ORDER BY price LIMIT 5"],
      answer: 1,
      why: "DESC sorts biggest first. Plain ORDER BY sorts smallest first, and LIMIT only cuts the result.",
    },
    {
      q: "What does LIMIT 3 with no ORDER BY return?",
      options: ["The 3 cheapest rows", "Any 3 rows: no order is promised", "The last 3 rows added"],
      answer: 1,
      why: "Without ORDER BY the order isn't defined, so LIMIT keeps whichever 3 rows the database happens to produce first.",
    },
    {
      q: "Pages hold 10 rows each. Which line gets page 3?",
      options: ["LIMIT 10 OFFSET 30", "LIMIT 10 OFFSET 20", "LIMIT 30 OFFSET 10"],
      answer: 1,
      why: "Pages 1 and 2 cover the first 20 rows, so skip 20 (OFFSET 20) and keep the next 10 (LIMIT 10).",
    },
  ],
};
