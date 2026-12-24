/** Lesson 44: building SQL by pasting in what a user typed lets them change the query; parameters keep data as data. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, wallets } from "../world";
import { choose } from "./build";

const APP = "Find a customer";
const glued = (typed: string) => `SELECT name, area\nFROM customers\nWHERE name = '${typed}';`;
const box = (value: string) => ({ label: "Name", value });
const pick = (keep: (r: Cell[]) => boolean): Cell[][] => customers.rows.filter(keep).map((r) => [r[1], r[2]]);
const list = (rows: Cell[][], value: string, note?: string) => ({
  title: APP, state: "list" as const, field: box(value), items: rows.map((r) => ({ name: String(r[0]), sub: String(r[1]) })), note,
});
const TRICK = "x' OR '1'='1";
const DROP = "x'; DELETE FROM wallets; --";
const emptied: SqlTable = { ...wallets, rows: [] };
const prepare = "PREPARE find_customer(text) AS\n  SELECT name, area\n  FROM customers\n  WHERE name = $1;";
const asSql = (s: string) => `'${s.replaceAll("'", "''")}'`;

export const lesson: SqlLessonData = {
  slug: "sql-injection-and-parameters",
  title: "SQL injection and parameters",
  brief: "If an app builds a query by pasting in what someone typed, they can type SQL and change what the query does. Parameters send the query and the values separately, so typed text is only ever data.",
  steps: [
    {
      title: "A search box",
      say: "The support app has a search box. Its code glues the typed name into the query: \"... WHERE name = '\" + typed + \"'\". Type Asha, and the query is exactly what you'd write by hand.",
      query: glued("Asha"),
      wire: "to-app",
      table: customers,
      test: [1],
      result: { cols: ["name", "area"], rows: pick((r) => r[1] === "Asha") },
      app: list(pick((r) => r[1] === "Asha"), "Asha"),
    },
    {
      title: "A name with a quote",
      say: "Now someone searches for D'Souza. The quote in the name ends the string early, so Postgres sees Souza as SQL and can't make sense of it. The app crashes on a real name: the first sign that typed text is being read as code.",
      query: glued("D'Souza"),
      wire: "to-app",
      table: customers,
      test: [1],
      error: 'syntax error at or near "Souza"',
      app: { title: APP, state: "error", field: box("D'Souza"), note: "Something went wrong." },
    },
    {
      title: "Typing SQL on purpose",
      say: `Someone types ${TRICK}. Glued in, the WHERE becomes name = 'x' OR '1'='1'. '1'='1' is true for every row, so the search returns every customer. They've rewritten the query from a search box.`,
      query: glued(TRICK),
      wire: "to-app",
      table: customers,
      test: [1],
      result: { cols: ["name", "area"], rows: pick(() => true) },
      app: list(pick(() => true), TRICK),
      ask: { q: `What does the search return when someone types ${TRICK}?`, ...choose(["No customers", "Every customer", "An error"], "Every customer") },
    },
    {
      title: "Typing a second statement",
      say: `Worse, someone types ${DROP} The ' closes the string, ; ends the SELECT, the DELETE runs as a second statement, and -- turns the leftover ' into a comment. Every wallet is gone. (Some drivers refuse two statements in one string, but the OR trick still works on them.)`,
      query: glued(DROP),
      wire: "to-app",
      table: emptied,
      app: list([], DROP, "No results"),
    },
    {
      title: "Parameters: the shape first",
      say: "The fix is to never glue. Send the query with a placeholder, $1, and the value separately. Postgres reads the query's shape before it ever sees the value. PREPARE shows the idea in SQL; in app code it's db.query(\"... WHERE name = $1\", [typed]).",
      query: prepare,
      wire: "to-db",
      table: customers,
      test: [1],
      app: { title: APP, state: "waiting", field: box("Asha") },
    },
    {
      title: "The same trick, as data",
      say: `Now ${TRICK} is just a value to compare names with. No customer is called that, so nothing comes back, and nothing else runs. (Typed into SQL as here, its quotes are doubled; an app's driver sends it as plain data and needs no such thing.)`,
      query: `EXECUTE find_customer(\n  ${asSql(TRICK)});`,
      wire: "to-app",
      table: customers,
      test: [1],
      result: { cols: ["name", "area"], rows: [] },
      app: list([], TRICK, "No customers found"),
      ask: { q: `With a parameter, what does a search for ${TRICK} return?`, ...choose(["Every customer", "No customers", "An error"], "No customers") },
    },
    {
      title: "And real names work",
      say: "D'Souza is now just a name too: no crash, and no customer by that name. Parameters fix the broken searches and the attacks in one go. Use them for every value that comes from outside: forms, URLs, cookies, other systems.",
      query: `EXECUTE find_customer(${asSql("D'Souza")});`,
      wire: "to-app",
      table: customers,
      test: [1],
      result: { cols: ["name", "area"], rows: [] },
      app: list([], "D'Souza", "No customers found"),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Prepare a query with placeholders and run it with different values. A placeholder holds a value, never a table or column name.",
    queries: [
      "DEALLOCATE ALL; -- forget earlier PREPAREs\nPREPARE by_area(text) AS\n  SELECT name FROM customers WHERE area = $1;\nEXECUTE by_area('Koramangala');",
      "SELECT name, area\nFROM customers\nWHERE name = 'x' OR '1'='1';",
      { sql: "PREPARE by_table(text) AS\n  SELECT * FROM $1;", fails: true, because: "syntax error" },
    ],
  },
  quiz: [
    {
      q: "Why does pasting typed text into a query string let people change the query?",
      options: ["Their quotes and keywords are read as SQL, not as data", "Postgres trusts every app", "Search boxes run with extra rights"],
      answer: 0,
      why: "Once glued in, there's no telling the app's SQL from the user's; a quote can end the string and start new SQL.",
    },
    {
      q: "What does a parameter ($1) change?",
      options: ["The value is sent apart from the query, so it can't change the query's shape", "It escapes quotes a bit better", "It makes the query faster only"],
      answer: 0,
      why: "Postgres reads the query with the placeholder first; the value only ever fills it in.",
    },
    {
      q: "A customer named O'Brien can't be found, and the app shows an error. What's the likely cause?",
      options: ["The app glues names into the query instead of using parameters", "The name is too long", "The table has no index"],
      answer: 0,
      why: "The quote in the name ends the string early: the same mistake that allows injection.",
    },
  ],
};
