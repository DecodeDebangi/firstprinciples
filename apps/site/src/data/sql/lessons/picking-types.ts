/** Lesson 52: the type decides what a value can be, how it sorts and whether sums come out right. */
import type { Cell, SqlLessonData } from "../types";
import { dishes, orders, wallets } from "../world";
import { choose } from "./build";

const APP = "Admin";
const typed = ["09/12/2026", "10/01/2026", "25/12/2025"];
const vals = "FROM (VALUES ('09/12/2026'), ('10/01/2026'),\n             ('25/12/2025')) AS v (d)\n";
const asText: Cell[][] = [...typed].sort().map((d) => [d]);
const iso = (d: string) => `${d.slice(6)}-${d.slice(3, 5)}-${d.slice(0, 2)}`;
const asDate: Cell[][] = typed.map(iso).sort().map((d) => [d]);
const PRICE = dishes.cols.indexOf("price");
const VEG = dishes.cols.indexOf("veg");
const TIME = orders.cols.indexOf("placed_at");
const admin = (note: string, state: "list" | "waiting" | "error" = "list") => ({ title: APP, state, items: state === "list" ? [] : undefined, note });
const show = (cols: string[], rows: Cell[][]) => ({ title: APP, state: "table" as const, table: { cols, rows } });

export const lesson: SqlLessonData = {
  slug: "picking-types",
  title: "Picking types",
  brief: "A column's type decides which values it accepts, how they sort and whether arithmetic on them is exact. Money in floating point drifts, dates stored as text sort wrongly, and phone numbers stored as numbers lose their leading zero. Pick the type that matches what the value really is.",
  steps: [
    {
      title: "The type is a promise",
      say: "price is an integer column, so Postgres checks every value against that. A form that sends the word 'cheap' is refused before anything is saved. That check runs on every insert, for every app that writes to this table.",
      query: "INSERT INTO dishes (id, name, kitchen, price, veg)\nVALUES (6, 'Poha', 'Green Bowl', 'cheap', true);",
      wire: "to-app",
      table: dishes,
      test: [PRICE],
      error: 'invalid input syntax for type integer: "cheap"',
      app: admin("Price must be a number", "error"),
    },
    {
      title: "Money in floating point",
      say: "float8 stores numbers in binary, and 0.1 has no exact binary form, just as 1/3 has no exact decimal one. Add ₹0.10 and ₹0.20 and the total isn't 0.3, so a check that it equals 0.3 says false. Over millions of payments, these crumbs add up.",
      query: "SELECT 0.1::float8 + 0.2::float8 AS total,\n       0.1::float8 + 0.2::float8 = 0.3 AS equal;",
      wire: "to-app",
      table: wallets,
      pick: [2],
      result: { cols: ["total", "equal"], rows: [[0.30000000000000004, false]] },
      app: show(["total", "equal"], [[0.30000000000000004, false]]),
      ask: { q: "Is 0.1 + 0.2 equal to 0.3 in float8?", ...choose(["Yes", "No"], "No") },
    },
    {
      title: "numeric is exact",
      say: "numeric stores decimal digits, so 0.10 + 0.20 is exactly 0.30. Use numeric(10, 2) for amounts with paise, or store whole paise in an integer or bigint column. Never float for money.",
      query: "SELECT 0.10::numeric + 0.20 AS total,\n       0.10::numeric + 0.20 = 0.3 AS equal;",
      wire: "to-app",
      table: wallets,
      pick: [2],
      result: { cols: ["total", "equal"], rows: [["0.30", true]] },
      app: show(["total", "equal"], [["0.30", true]]),
    },
    {
      title: "Dates stored as text",
      say: "Three delivery dates typed day first, as text. Text sorts character by character, so '09' comes before '10' before '25', whatever the month and year. 25 December 2025 lands last, though it's the earliest.",
      query: `SELECT d\n${vals}ORDER BY d;`,
      wire: "to-app",
      table: orders,
      test: [TIME],
      result: { cols: ["d"], rows: asText },
      app: show(["d"], asText),
    },
    {
      title: "As real dates",
      say: "Turn them into the date type and they sort by time: 2025 first. A date column also refuses impossible dates like 30 February, and does date maths (+ 7 days) for free. placed_at is a timestamptz for the same reason: a moment in time, not text.",
      query: `SELECT to_date(d, 'DD/MM/YYYY') AS day\n${vals}ORDER BY day;`,
      wire: "to-app",
      table: orders,
      test: [TIME],
      result: { cols: ["day"], rows: asDate },
      app: show(["day"], asDate),
    },
    {
      title: "A phone number isn't a number",
      say: "Store a phone number as bigint and the leading 0 is gone; '+91 98450 12345' wouldn't be accepted at all. Nobody adds or averages phone numbers. If you'd never do maths on it, it's text: phone numbers, PIN codes, order codes.",
      query: "SELECT '09845012345'::bigint AS phone;",
      wire: "to-app",
      table: dishes,
      result: { cols: ["phone"], rows: [[9845012345]] },
      app: show(["phone"], [[9845012345]]),
    },
    {
      title: "The short list",
      say: "Yes or no is boolean (veg), not 'Y'/'N' text. Whole counts are integer, or bigint once they might pass 2 billion. A moment is timestamptz. Words are text: in Postgres, text is as fast as varchar(n), and a CHECK can limit the length if it matters.",
      table: dishes,
      test: [VEG],
      app: admin("Each column: the type of what it really is"),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Multiply in float and numeric, ask a date column for 30 February, and see what an integer does to a leading zero.",
    queries: [
      "SELECT 0.1::float8 * 3 AS float_total,\n       0.1::numeric * 3 AS numeric_total;",
      { sql: "SELECT '2026-02-30'::date;", fails: true, because: "out of range" },
      "SELECT '007'::integer AS as_number,\n       '007'::text AS as_text;",
    ],
  },
  quiz: [
    {
      q: "Which type should hold an amount of money with paise?",
      options: ["numeric(10, 2)", "float8", "text"],
      answer: 0,
      why: "numeric stores decimal digits exactly. float8 can't store values like 0.1 exactly, so sums drift.",
    },
    {
      q: "Dates are stored as text like '25/12/2025'. What goes wrong with ORDER BY?",
      options: ["They sort by the day's digits first, not by time", "Nothing", "ORDER BY refuses to run"],
      answer: 0,
      why: "Text sorts character by character, so the day decides the order before the month or year are looked at.",
    },
    {
      q: "Why store a phone number as text?",
      options: ["It's never used for maths, and a number type drops the leading zero and the +", "Text is smaller", "Numbers can't be indexed"],
      answer: 0,
      why: "A number type stores a value, not the digits as written, so '0' at the front and symbols like + are lost or refused.",
    },
  ],
};
