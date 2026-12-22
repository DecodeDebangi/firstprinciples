/** Lesson 8: LIKE matches text against a pattern; IN checks a value against a list. */
import type { SqlLessonData } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees, scan, where } from "./build";

const MENU = "Today's menu";
const TYPED = "ch";
const pick = [1, 3];
const all = every(dishes.rows.length);
const chips = [`Search: ${TYPED}`];
const likeQuery = `SELECT name, price\nFROM dishes\nWHERE name LIKE '%${TYPED}%';`;

const scanned = scan({
  table: dishes, query: likeQuery, pick, test: [1], cols: ["name", "price"],
  decide: (r) => {
    const name = String(r[1]);
    const pass = name.includes(TYPED);
    const word = name.split(" ").find((w) => w.toLowerCase().includes(TYPED));
    const text = pass ? `'${word}' contains '${TYPED}'` : word ? `'${word}' has '${word.slice(word.toLowerCase().indexOf(TYPED), word.toLowerCase().indexOf(TYPED) + TYPED.length)}', not '${TYPED}'` : `no '${TYPED}' in '${name}'`;
    return { pass, text };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.pass ? "match" : "no match"}`,
  say: (r, i, c, kept) => {
    const name = String(r[1]);
    const word = name.split(" ").find((w) => w.toLowerCase().includes(TYPED));
    let s = c.pass
      ? `${name}: "${word}" has ${TYPED} in it, so the pattern matches and the row is kept.`
      : word
        ? `${name} starts with a capital letter. LIKE is case-sensitive, so "${word.slice(0, TYPED.length)}" isn't "${TYPED}" and the row is left out, though it's clearly what the reader wanted.`
        : `${name} has no ${TYPED} anywhere: left out.`;
    if (i === dishes.rows.length - 1) s += ` ${kept} dishes matched.`;
    return s;
  },
  app: { title: MENU, state: "waiting", chips },
});

const found = scanned.result;
const ilike = where(dishes, pick, (r) => String(r[1]).toLowerCase().includes(TYPED));
const picked = ["Spice Box", "Green Bowl"];
const inList = where(dishes, [1, 2], (r) => picked.includes(String(r[2])));

export const lesson: SqlLessonData = {
  slug: "like-and-in",
  title: "LIKE and IN",
  brief: "A search box needs \"contains these letters\", and a set of ticked filters needs \"is one of these\". LIKE and IN do those two jobs.",
  steps: [
    {
      title: `Someone types "${TYPED}"`,
      say: `The menu has a search box, and someone types ${TYPED}. LIKE matches text against a pattern: % stands for any run of characters, even none, and _ for exactly one. So '%${TYPED}%' means "${TYPED} anywhere in the name".`,
      query: likeQuery,
      wire: "to-db",
      table: dishes,
      pick,
      test: [1],
      app: { title: MENU, state: "waiting", chips },
    },
    ...scanned.steps,
    {
      title: `${found.rows.length} results`,
      say: `${found.rows.length} rows go back. The app shows them, but the reader is surprised: where's the chicken?`,
      query: likeQuery,
      wire: "to-app",
      table: dishes,
      pick,
      test: [1],
      done: all,
      skip: scanned.skip,
      result: found,
      app: list(MENU, found, (r) => String(r[0]), (r) => rupees(r[1]), { chips }),
    },
    {
      title: "ILIKE ignores case",
      say: `ILIKE is Postgres's LIKE that ignores capital letters, so it finds ${ilike.result.rows.length} dishes. (Other databases write LOWER(name) LIKE '%${TYPED}%' to do the same: LOWER turns the name into small letters first.)`,
      query: `SELECT name, price\nFROM dishes\nWHERE name ILIKE '%${TYPED}%';`,
      wire: "to-app",
      table: dishes,
      pick,
      test: [1],
      done: all,
      skip: ilike.skip,
      result: ilike.result,
      app: list(MENU, ilike.result, (r) => String(r[0]), (r) => rupees(r[1]), { chips }),
      ask: { q: `With ILIKE, how many dishes match '%${TYPED}%'?`, ...choose(["2", "3", "5"], String(ilike.result.rows.length)) },
    },
    {
      title: "IN: one of a list",
      say: `Now the reader ticks two kitchens. IN checks a value against a list: kitchen IN ('${picked[0]}', '${picked[1]}') is a short way to write kitchen = '${picked[0]}' OR kitchen = '${picked[1]}'. ${inList.result.rows.length} dishes pass.`,
      query: `SELECT name, kitchen\nFROM dishes\nWHERE kitchen IN ('${picked[0]}', '${picked[1]}');`,
      wire: "to-app",
      table: dishes,
      pick: [1, 2],
      test: [2],
      done: all,
      skip: inList.skip,
      result: inList.result,
      app: list(MENU, inList.result, (r) => String(r[0]), (r) => String(r[1]), { chips: picked }),
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the dishes table. Try a pattern that starts or ends with your letters, use _ for one character, or flip IN with NOT IN.",
    queries: [
      "SELECT name\nFROM dishes\nWHERE name LIKE 'D%';",
      "SELECT name\nFROM dishes\nWHERE name ILIKE '%RICE%';",
      "SELECT name\nFROM dishes\nWHERE name LIKE '_al%';",
      "SELECT name, price\nFROM dishes\nWHERE price IN (90, 100);",
      "SELECT name, kitchen\nFROM dishes\nWHERE kitchen NOT IN ('Spice Box');",
    ],
  },
  quiz: [
    {
      q: "Which names does LIKE 'P%' match?",
      options: ["Names starting with P", "Names containing P anywhere", "Names ending in P"],
      answer: 0,
      why: "The pattern is P followed by anything, so the name must start with a capital P.",
    },
    {
      q: "What does _ match in a LIKE pattern?",
      options: ["Exactly one character", "Any number of characters", "Only an underscore"],
      answer: 0,
      why: "_ stands for exactly one character; % stands for any number, even none.",
    },
    {
      q: "kitchen IN ('A', 'B') means the same as…",
      options: ["kitchen = 'A' AND kitchen = 'B'", "kitchen = 'A' OR kitchen = 'B'"],
      answer: 1,
      why: "IN is true when the value equals any one item in the list. A kitchen can't equal two names at once, so the AND version finds nothing.",
    },
  ],
};
