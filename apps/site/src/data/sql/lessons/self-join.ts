/** Lesson 13: a table joined to itself, with AS telling the two copies apart. */
import type { Cell, SqlLessonData } from "../types";
import { customers } from "../world";
import { and, choose, every, list, matches, scan } from "./build";

const SCREEN = "Referrals";
const query = "SELECT friend.name, inviter.name AS invited_by\nFROM customers AS friend\nJOIN customers AS inviter\n  ON inviter.id = friend.referred_by;";
const join = { table: customers, as: "inviter", pick: [1], test: [0] };
const inviterOf = (r: Cell[]) => (r[3] === null ? null : customers.rows[matches(customers, "id", r[3])[0]][1]);

const scanned = scan({
  table: customers, as: "friend", query, pick: [1], test: [3], cols: ["name", "invited_by"], join,
  decide: (r) => (r[3] === null
    ? { pass: false, text: "referred_by NULL matches no inviter.id", match: [] }
    : { pass: true, text: `referred_by ${r[3]} = inviter.id ${r[3]}`, verdict: `→ ${inviterOf(r)}`, out: [r[1], inviterOf(r)], match: matches(customers, "id", r[3]) }),
  title: (r, i, c) => `${r[1]}: ${c.pass ? `by ${inviterOf(r)}` : "nobody"}`,
  say: (r, i, c, kept) => {
    let s = c.pass
      ? `${r[1]}'s referred_by is ${r[3]}, so the database looks for id ${r[3]} in the inviter copy and finds ${inviterOf(r)}: "${r[1]}, invited by ${inviterOf(r)}".`
      : `${r[1]} joined without an invite: referred_by is NULL, which equals no id, so this inner join leaves ${r[1]} out.`;
    if (i === customers.rows.length - 1) s += ` ${kept} pairs in all.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const pairs = scanned.result;
const counts = new Map<Cell, number>();
for (const r of pairs.rows) counts.set(r[1], (counts.get(r[1]) ?? 0) + 1);
const [topName, topCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
const everyone: Cell[][] = customers.rows.map((r) => [r[1], inviterOf(r)]);
const solo = everyone.filter((r) => r[1] === null).map((r) => r[0]);

export const lesson: SqlLessonData = {
  slug: "self-join",
  title: "Self join",
  brief: "referred_by points at another row of the same table. To follow it, join customers to itself, giving each copy its own name.",
  steps: [
    {
      title: "Two copies of one table",
      say: "referred_by points at another customer, in the same table. To show \"Rohan was invited by Asha\", the query joins customers to itself. AS gives the two copies different names: friend is the person, inviter is whoever invited them.",
      query,
      wire: "to-db",
      table: customers,
      as: "friend",
      pick: [1],
      test: [3],
      join,
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps,
    {
      title: `${pairs.rows.length} pairs`,
      say: `${pairs.rows.length} rows go back, one per person who was invited. ${topName} appears as the inviter ${topCount === 2 ? "twice" : `${topCount} times`}: one inviter row can pair with many friends, just as one customer pairs with many orders.`,
      query,
      wire: "to-app",
      table: customers,
      as: "friend",
      pick: [1],
      test: [3],
      done: every(customers.rows.length),
      skip: scanned.skip,
      join,
      result: pairs,
      app: list(SCREEN, pairs, (r) => String(r[0]), (r) => `invited by ${r[1]}`),
      ask: { q: `How many people did ${topName} invite?`, ...choose(["1", "2", "3"], String(topCount)) },
    },
    {
      title: "Everyone, invited or not",
      say: `Make it a LEFT JOIN to keep the people nobody invited: ${and(solo)} come back with invited_by NULL.`,
      query: query.replace("JOIN customers AS inviter", "LEFT JOIN customers AS inviter"),
      wire: "to-app",
      table: customers,
      as: "friend",
      pick: [1],
      test: [3],
      done: every(customers.rows.length),
      join,
      result: { cols: ["name", "invited_by"], rows: everyone },
      app: list(SCREEN, { cols: [], rows: everyone }, (r) => String(r[0]), (r) => (r[1] === null ? "joined on their own" : `invited by ${r[1]}`)),
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres with all four tables. Follow the chain two steps (who invited the inviter?) by joining a third copy, or find people who live in the same area.",
    queries: [
      "SELECT f.name, i.name AS inviter, g.name AS their_inviter\nFROM customers AS f\nJOIN customers AS i ON i.id = f.referred_by\nJOIN customers AS g ON g.id = i.referred_by;",
      "SELECT a.name, b.name AS neighbour\nFROM customers AS a\nJOIN customers AS b\n  ON b.area = a.area AND b.id <> a.id;",
      { sql: "SELECT name\nFROM customers\nJOIN customers\n  ON customers.id = customers.referred_by;", fails: true, because: "more than once" },
    ],
  },
  quiz: [
    {
      q: "Why does a self join need AS?",
      options: ["To tell the two copies of the table apart", "To make it faster", "It doesn't"],
      answer: 0,
      why: "Both copies have the same columns, so without short names Postgres can't tell which copy's id you mean.",
    },
    {
      q: "In ON inviter.id = friend.referred_by, which copy is the person who was invited?",
      options: ["friend", "inviter"],
      answer: 0,
      why: "friend's referred_by points at the inviter's id, so friend is the one who was invited.",
    },
    {
      q: "With JOIN (not LEFT JOIN), what happens to customers whose referred_by is NULL?",
      options: ["They're left out", "They're kept with NULL"],
      answer: 0,
      why: "NULL equals no id, so they find no partner, and an inner join drops rows without one.",
    },
  ],
};
