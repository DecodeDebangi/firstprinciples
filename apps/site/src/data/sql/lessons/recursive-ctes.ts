/** Lesson 25: WITH RECURSIVE follows referred_by down the invite tree, one round per level. */
import type { Cell, SqlLessonData, SqlStep } from "../types";
import { customers } from "../world";
import { and, choose, matches } from "./build";

const SCREEN = "Asha's invite tree";
const ROOT = 1;
const query = [
  "WITH RECURSIVE invited AS (",
  "  SELECT id, name, 0 AS level",
  "  FROM customers",
  `  WHERE id = ${ROOT}`,
  "  UNION ALL",
  "  SELECT c.id, c.name, invited.level + 1",
  "  FROM customers AS c",
  "  JOIN invited ON c.referred_by = invited.id",
  ")",
  "SELECT name, level",
  "FROM invited",
  "ORDER BY level, name;",
].join("\n");
const ANCHOR = [1, 2, 3];
const STEP = [5, 6, 7];
const MAIN = [9, 10, 11];
const rowOf = (id: Cell) => matches(customers, "id", id)[0];
const root = customers.rows[rowOf(ROOT)];

// Rounds: round 0 is the start; each next round finds the people invited by the previous round.
const rounds: number[][] = [[rowOf(ROOT)]];
for (;;) {
  const prevIds = rounds[rounds.length - 1].map((i) => customers.rows[i][0]);
  const next = customers.rows.flatMap((r, i) => (prevIds.includes(r[3]) ? [i] : []));
  if (!next.length) break;
  rounds.push(next);
}
const found = (upTo: number): Cell[][] => rounds.slice(0, upTo + 1).flatMap((ids, level) => ids.map((i) => [customers.rows[i][1], level]));
const names = (ids: number[]) => and(ids.map((i) => customers.rows[i][1]));
const final = found(rounds.length - 1).sort((a, b) => (a[1] as number) - (b[1] as number) || String(a[0]).localeCompare(String(b[0])));
const kabirRound = rounds.length - 1;

const roundSteps: SqlStep[] = rounds.map((ids, level) => ({
  title: level === 0 ? "Round 0: the start" : `Round ${level}`,
  say: level === 0
    ? `The first half runs once: the customer with id ${ROOT}, ${root[1]}, at level 0. That's the root of the tree, and the only row of round 0.`
    : `The second half runs on the rows the last round found (${names(rounds[level - 1])}): who has referred_by equal to one of their ids? ${names(ids)}, at level ${level - 1} + 1 = ${level}.`,
  query,
  lines: level === 0 ? ANCHOR : STEP,
  table: customers,
  pick: [1],
  test: level === 0 ? [0] : [3],
  lit: ids,
  done: rounds.slice(0, level).flat(),
  draft: true,
  result: { cols: ["name", "level"], rows: found(level), fresh: level === 0 ? 0 : found(level - 1).length },
  app: { title: SCREEN, state: "waiting" },
  ...(level === kabirRound && level > 1 ? { ask: { q: `${names(ids)} was invited by someone from round ${level - 1}. Which round finds ${names(ids)}?`, ...choose(["Round 1", `Round ${level}`, "Round 0"], `Round ${level}`) } } : {}),
}));

const lastIds = rounds[rounds.length - 1];
const outside = customers.rows.filter((_, i) => !rounds.flat().includes(i)).map((r) => r[1]);

export const lesson: SqlLessonData = {
  slug: "recursive-ctes",
  title: "Recursive CTEs",
  brief: "referred_by makes a tree: Asha invited people, who invited others. A recursive CTE walks it level by level, repeating one step until it finds nobody new.",
  steps: [
    {
      title: "A tree of invites",
      say: `Each customer's referred_by points at whoever invited them, so the invites form a tree. A self join goes one level down. To get everyone below ${root[1]}, however deep, the query has to repeat the join until it runs out of people.`,
      table: customers,
      pick: [1],
      test: [3],
      app: { title: SCREEN, state: "empty" },
    },
    {
      title: "Two halves",
      say: "WITH RECURSIVE has two halves joined by UNION ALL. The first finds where to start. The second refers to invited itself: it takes the rows found last time and finds the next level. It repeats until a round finds nothing.",
      query,
      wire: "to-db",
      lines: [0, 4, 8],
      table: customers,
      pick: [1],
      test: [3],
      app: { title: SCREEN, state: "waiting" },
    },
    ...roundSteps,
    {
      title: `Round ${rounds.length}: nobody new`,
      say: `Nobody has referred_by equal to ${and(lastIds.map((i) => customers.rows[i][0]))}, so the round finds no rows and the repeating stops. Without a round that finds nothing, it would go on forever; a loop in the data (A invites B, B invites A) would do that.`,
      query,
      lines: STEP,
      table: customers,
      pick: [1],
      test: [3],
      lit: [],
      done: rounds.flat(),
      draft: true,
      result: { cols: ["name", "level"], rows: found(rounds.length - 1) },
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: `${final.length} people in the tree`,
      say: `The main query reads invited and sorts it by level: ${final.map((f) => `${f[0]} (${f[1]})`).join(", ")}. ${and(outside)} aren't here: they joined on their own, outside ${root[1]}'s tree.`,
      query,
      wire: "to-app",
      lines: MAIN,
      table: customers,
      pick: [1],
      done: rounds.flat(),
      result: { cols: ["name", "level"], rows: final },
      app: { title: SCREEN, state: "list", items: final.map((f) => ({ name: `${"· ".repeat(f[1] as number)}${f[0]}`, sub: f[1] === 0 ? "start" : `level ${f[1]}` })) },
    },
  ],
  tryIt: {
    table: "customers",
    say: "Real Postgres. Start the tree from someone else, or count with a recursive CTE that stops itself with WHERE.",
    queries: [
      "WITH RECURSIVE n AS (\n  SELECT 1 AS x\n  UNION ALL\n  SELECT x + 1 FROM n WHERE x < 5\n)\nSELECT x FROM n;",
      "WITH RECURSIVE invited AS (\n  SELECT id, name, 0 AS level\n  FROM customers WHERE id = 2\n  UNION ALL\n  SELECT c.id, c.name, invited.level + 1\n  FROM customers AS c\n  JOIN invited ON c.referred_by = invited.id\n)\nSELECT * FROM invited;",
    ],
  },
  quiz: [
    {
      q: "What stops a recursive CTE?",
      options: ["A round that finds no new rows", "LIMIT", "It always runs exactly 10 rounds"],
      answer: 0,
      why: "The second half keeps running on the last round's rows; when it finds none, there's nothing left to repeat on.",
    },
    {
      q: "In the invite tree, what does the first half (before UNION ALL) do?",
      options: ["Picks the starting row", "Finds every level at once", "Sorts the result"],
      answer: 0,
      why: "It runs once and gives round 0; the second half builds every later round from it.",
    },
    {
      q: "Asha (level 0) invited Rohan, who invited Kabir. What level is Kabir?",
      options: ["1", "2", "3"],
      answer: 1,
      why: "Each round adds 1 to the level of the person who invited them: 0, then 1, then 2.",
    },
  ],
};
