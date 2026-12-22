/** Lesson 4: NULL is "no value", comparisons with it are unknown, and WHERE drops unknown rows. */
import type { SqlLessonData, SqlResult } from "../types";
import { customers } from "../world";
import { choose, every, list, scan, where } from "./build";

const SCREEN = "Referrals";
const pick = [1, 2];
const all = every(customers.rows.length);
const people = (r: SqlResult) => list(SCREEN, r, (x) => String(x[0]), (x) => String(x[1]));
const names = (r: SqlResult) => r.rows.map((x) => x[0]);
const and = (xs: unknown[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const blanks = customers.rows.filter((r) => r[3] === null).map((r) => r[1]);
const asha = customers.rows[0];
const isNull = where(customers, pick, (r) => r[3] === null);
// Everyone whose referred_by isn't 1, NULLs included: what the screen means, and what <> 1 OR IS NULL returns.
const fixed = where(customers, pick, (r) => r[3] !== 1);
const empty: SqlResult = { cols: ["name", "area"], rows: [] };

const notQuery = "SELECT name, area\nFROM customers\nWHERE referred_by <> 1;";
const scanned = scan({
  table: customers, query: notQuery, pick, test: [3], cols: ["name", "area"],
  decide: (r) => (r[3] === null
    ? { pass: null, text: "NULL <> 1 is unknown" }
    : { pass: r[3] !== 1, text: `${r[3]} <> 1 is ${r[3] !== 1}` }),
  title: (r, i, c) => `${r[1]}: ${c.pass === null ? "unknown" : c.pass ? "kept" : "left out"}`,
  say: (r, i, c, kept) => {
    let s = c.pass === null
      ? `${r[1]}'s referred_by is NULL. NULL <> 1 isn't true, it's unknown, so ${r[1]} is left out, though nobody invited them at all.`
      : c.pass
        ? `${r[1]} was invited by customer ${r[3]}. ${r[3]} <> 1 is true: kept.`
        : `${r[1]} was invited by ${asha[1]}: 1 <> 1 is false. Left out, as the screen wanted.`;
    if (i === customers.rows.length - 1) s += ` Only ${kept} of the ${fixed.result.rows.length} people the screen expected came back.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting", chips: [`Not invited by ${asha[1]}`] },
});

export const lesson: SqlLessonData = {
  slug: "null-the-missing-value",
  title: "NULL: the missing value",
  brief: "An empty box in a table isn't zero or blank text: it's NULL, and every comparison with it is unknown. That quietly drops rows from your results.",
  steps: [
    {
      title: "An empty box",
      say: `The customers table has a referred_by column: the id of the customer who invited them. ${and(blanks)} joined on their own, so their box holds NULL: no value at all. NULL isn't 0 and isn't empty text; it means "missing" or "unknown".`,
      table: customers,
      test: [3],
      app: { title: SCREEN, state: "empty" },
    },
    {
      title: "= NULL finds nobody",
      say: `Zero rows. Comparing anything with NULL gives neither true nor false but unknown, even NULL = NULL: two unknown values might or might not be the same. WHERE keeps only rows where the test is true, so all ${customers.rows.length} are left out.`,
      query: "SELECT name, area\nFROM customers\nWHERE referred_by = NULL;",
      wire: "to-app",
      table: customers,
      pick,
      test: [3],
      done: all,
      skip: all,
      result: empty,
      app: { ...people(empty), note: "No customers found." },
      ask: { q: `${and(blanks)} have NULL in referred_by. How many rows does WHERE referred_by = NULL return?`, ...choose(["3", "0", "6"], "0") },
    },
    {
      title: "IS NULL asks properly",
      say: `IS NULL is the test made for this. It's true when the box is empty and false otherwise, never unknown. Now ${and(names(isNull.result))} come back.`,
      query: "SELECT name, area\nFROM customers\nWHERE referred_by IS NULL;",
      wire: "to-app",
      table: customers,
      pick,
      test: [3],
      done: all,
      skip: isNull.skip,
      result: isNull.result,
      app: { ...people(isNull.result), chips: ["Joined on their own"] },
    },
    {
      title: `Not invited by ${asha[1]}`,
      say: `${asha[1]} is customer ${asha[0]}. The screen asks for everyone ${asha[1]} didn't invite, using <>, which means "not equal". It should find ${fixed.result.rows.length} people: everyone whose referred_by isn't 1.`,
      query: notQuery,
      wire: "to-db",
      table: customers,
      pick,
      test: [3],
      app: { title: SCREEN, state: "waiting", chips: [`Not invited by ${asha[1]}`] },
    },
    ...scanned.steps.map((s, i) => (i === 2 ? {
      ...s,
      ask: { q: `${customers.rows[2][1]}'s referred_by is NULL. Is ${customers.rows[2][1]} kept by WHERE referred_by <> 1?`, ...choose(["Yes", "No"], "No") },
    } : s)),
    {
      title: "Ask about NULL out loud",
      say: `Fix it by saying what should happen to the empty boxes: OR referred_by IS NULL. Now ${and(names(fixed.result))} come back. Whenever a column can hold NULL, ask what your test does with those rows.`,
      query: "SELECT name, area\nFROM customers\nWHERE referred_by <> 1\n   OR referred_by IS NULL;",
      wire: "to-app",
      table: customers,
      pick,
      test: [3],
      done: all,
      skip: fixed.skip,
      result: fixed.result,
      app: { ...people(fixed.result), chips: [`Not invited by ${asha[1]}`] },
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres on the customers table. IS NOT NULL finds the filled boxes. IS DISTINCT FROM is a not-equal that treats NULL as a value of its own, so it never gives unknown.",
    queries: [
      "SELECT name\nFROM customers\nWHERE referred_by IS NOT NULL;",
      "SELECT name\nFROM customers\nWHERE referred_by IS DISTINCT FROM 1;",
      "SELECT name, referred_by = NULL AS test\nFROM customers;",
      "SELECT name\nFROM customers\nWHERE referred_by = 1;",
    ],
  },
  quiz: [
    {
      q: "What does NULL = NULL give?",
      options: ["true", "false", "unknown"],
      answer: 2,
      why: "Any comparison with NULL is unknown, even with another NULL, and WHERE treats unknown like false.",
    },
    {
      q: "How do you find customers with no referred_by?",
      options: ["WHERE referred_by = NULL", "WHERE referred_by IS NULL", "WHERE referred_by = 0"],
      answer: 1,
      why: "= NULL is always unknown, so it finds nobody, and 0 is a real value, not a missing one. IS NULL is the test for an empty box.",
    },
    {
      q: "A column holds 100, NULL and 200. How many rows does WHERE price <> 100 return?",
      options: ["1", "2", "3"],
      answer: 0,
      why: "200 <> 100 is true, 100 <> 100 is false, and NULL <> 100 is unknown, so only the 200 row comes back.",
    },
  ],
};
