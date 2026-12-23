/**
 * Lesson 1: what happens between opening a screen and seeing a list. Results are computed from the table here, so
 * the rows on screen always match what the query would return.
 */
import type { Cell, SqlLessonData, SqlResult, SqlStep } from "../types";
import { dishes } from "../world";

const MENU = "Today's menu";
const listQuery = "SELECT name, price\nFROM dishes;";
const pick = [1, 3]; // name, price
const rupees = (v: Cell) => `₹${v}`;

/** The result after reading the first `n` rows, keeping only the picked columns. */
function upTo(n: number, cols: number[]): SqlResult {
  return {
    cols: cols.map((c) => dishes.cols[c]),
    rows: dishes.rows.slice(0, n).map((r) => cols.map((c) => r[c])),
    fresh: n - 1,
  };
}

const ordinal = ["first", "second", "third", "fourth", "fifth"];

// One step per row: the database reads it and copies the two named columns.
const reads: SqlStep[] = dishes.rows.map((row, i) => {
  const n = i + 1;
  const last = n === dishes.rows.length;
  return {
    title: `Row ${n}`,
    say: i === 0
      ? `The database starts at the first row: ${row[1]}, ${rupees(row[3])}. It copies only name and price into the result and skips id, kitchen and veg.`
      : last
        ? `The last row: ${row[1]}, ${rupees(row[3])}. Every row was kept, because the query never said to leave any out. The result is ${n} rows of 2 columns.`
        : `The ${ordinal[i]} row: ${row[1]}, ${rupees(row[3])}. Same again: copy name and price. The result now has ${n} rows.`,
    query: listQuery,
    table: dishes,
    pick,
    read: i,
    done: Array.from({ length: i }, (_, k) => k),
    result: upTo(n, pick),
    app: { title: MENU, state: "waiting" },
  };
});

const fullList = upTo(dishes.rows.length, pick);
const everything = { ...upTo(dishes.rows.length, [0, 1, 2, 3, 4]), fresh: undefined };

export const lesson: SqlLessonData = {
  slug: "an-app-asks-for-a-list",
  title: "An app asks for a list",
  brief: "What happens between opening a screen and seeing a list on it: the query, the table, and the rows that come back.",
  steps: [
    {
      title: "An empty menu",
      say: "Someone opens a tiffin app to order lunch. The menu screen is empty, because the app doesn't keep the dishes itself: they live in a table called dishes, in a database on a server.",
      table: dishes,
      app: { title: MENU, state: "empty" },
    },
    {
      title: "The app asks",
      say: "The menu only needs each dish's name and price, so the app sends one line of text to the database: a query. SELECT says which columns to send back, and FROM says which table to read.",
      query: listQuery,
      wire: "to-db",
      table: dishes,
      pick,
      app: { title: MENU, state: "waiting" },
    },
    ...reads,
    {
      title: "The rows go back",
      say: "The database sends the result back: 5 rows, 2 columns each. The app draws one card per row. kitchen, veg and id never left the database, because the app didn't ask for them.",
      query: listQuery,
      wire: "to-app",
      table: dishes,
      pick,
      done: [0, 1, 2, 3, 4],
      result: { ...fullList, fresh: undefined },
      app: { title: MENU, state: "list", items: fullList.rows.map((r) => ({ name: String(r[0]), sub: rupees(r[1]) })) },
      ask: {
        q: "What reaches the app?",
        options: ["Every column of all 5 dishes", "name and price of all 5 dishes", "Only the first dish"],
        answer: 1,
      },
    },
    {
      title: "Another screen asks",
      say: "The kitchens' admin screen needs every column. SELECT * means all columns, so this result is the whole table: 5 rows of 5 columns. Same table, a different question, so a different result.",
      query: "SELECT *\nFROM dishes;",
      wire: "to-app",
      table: dishes,
      pick: [0, 1, 2, 3, 4],
      done: [0, 1, 2, 3, 4],
      result: everything,
      app: { title: "Kitchen admin", state: "table", table: everything },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "This is real Postgres, running in your browser on the same dishes table. Change the query and press Run. Nothing you do is saved, and Reset brings the original rows back.",
    queries: [
      "SELECT name, kitchen\nFROM dishes;",
      "SELECT price, name\nFROM dishes;",
      "SELECT *\nFROM dishes;",
      { sql: "SELECT nme\nFROM dishes;", fails: true, because: "does not exist" },
    ],
  },
  quiz: [
    {
      q: "Where does the menu screen get its dishes from?",
      options: ["The app stores them when it's installed", "It sends a query and draws the rows that come back", "It reads the dishes table directly"],
      answer: 1,
      why: "A screen never reads a table itself. It sends a query, the database builds a result, and the screen draws that result.",
    },
    {
      q: "SELECT name, price FROM dishes; runs on a table of 5 dishes with 5 columns. What comes back?",
      options: ["5 rows, 2 columns", "2 rows, 5 columns", "5 rows, 5 columns"],
      answer: 0,
      why: "SELECT chooses the columns (name and price). With nothing that filters rows, every one of the 5 rows comes back.",
    },
    {
      q: "What does the * in SELECT * mean?",
      options: ["Every row", "Every column", "Every table"],
      answer: 1,
      why: "* stands for all columns. Which rows come back is a separate question, answered by WHERE in the next lesson.",
    },
  ],
};
