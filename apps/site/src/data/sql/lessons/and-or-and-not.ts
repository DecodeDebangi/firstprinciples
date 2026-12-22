/** Lesson 3: joining tests with AND, OR and NOT, and the order they're worked out in. */
import type { SqlLessonData, SqlResult, SqlStep } from "../types";
import { dishes } from "../world";
import { choose, every, list, rupees, scan, where } from "./build";

const MENU = "Today's menu";
const pick = [1, 3];
const all = every(dishes.rows.length);
const menu = (r: SqlResult, chips: string[]) => list(MENU, r, (x) => String(x[0]), (x) => rupees(x[1]), { chips });

const andChips = ["Veg", "₹110 or less"];
const andQuery = "SELECT name, price\nFROM dishes\nWHERE veg = true AND price <= 110;";

const scanned = scan({
  table: dishes, query: andQuery, pick, test: [3, 4], cols: ["name", "price"],
  decide: (r) => {
    const a = r[4] === true;
    const b = (r[3] as number) <= 110;
    return { pass: a && b, text: `veg = true is ${a} AND ${r[3]} <= 110 is ${b}` };
  },
  title: (r, i, c) => `Row ${i + 1}: ${c.pass ? "both true" : "left out"}`,
  say: (r, i, c, kept) => {
    const name = r[1];
    let s = c.pass
      ? `${name} is veg and costs ${rupees(r[3])}. Both parts are true, so AND is true and the row is kept.`
      : r[4] !== true
        ? `${name} isn't veg, so the first part is false. AND needs both parts true, so the row is left out whatever it costs.`
        : `${name} is veg, but ${r[3]} <= 110 is false. One false part is enough to make AND false: left out.`;
    if (i === dishes.rows.length - 1) s += ` ${kept} of ${dishes.rows.length} rows passed both tests.`;
    return s;
  },
  app: { title: MENU, state: "waiting", chips: andChips },
});

const orChips = ["Green Bowl", "Under ₹100"];
const or = where(dishes, pick, (r) => r[2] === "Green Bowl" || (r[3] as number) < 100);
const not = where(dishes, pick, (r) => !(r[2] === "Spice Box"));
const trapChips = ["Spice Box", "Green Bowl", "₹110 or less"];
// AND is worked out before OR, so this is Spice Box OR (Green Bowl AND <= 110).
const trap = where(dishes, pick, (r) => r[2] === "Spice Box" || (r[2] === "Green Bowl" && (r[3] as number) <= 110));
const fixed = where(dishes, pick, (r) => (r[2] === "Spice Box" || r[2] === "Green Bowl") && (r[3] as number) <= 110);
const extra = trap.result.rows.filter((r) => !fixed.result.rows.some((f) => f[0] === r[0]));
const pricey = extra[0];

const summary = (s: Omit<SqlStep, "table" | "pick" | "done" | "wire">): SqlStep => ({ table: dishes, pick, done: all, wire: "to-app", ...s });

export const lesson: SqlLessonData = {
  slug: "and-or-and-not",
  title: "AND, OR and NOT",
  brief: "Real filters ask more than one thing. AND needs every test to pass, OR needs any one, NOT flips a test, and brackets decide which goes first.",
  steps: [
    {
      title: "Two filters at once",
      say: `Someone turns on two filters: "${andChips[0]}" and "${andChips[1]}". The app joins two tests with AND: a row is kept only if both are true.`,
      query: andQuery,
      wire: "to-db",
      table: dishes,
      pick,
      test: [3, 4],
      app: { title: MENU, state: "waiting", chips: andChips },
    },
    ...scanned.steps,
    summary({
      title: `${scanned.result.rows.length} cards`,
      say: `${scanned.result.rows.length} dishes passed both tests and go back to the app. Each extra AND can only keep the list the same size or make it shorter.`,
      query: andQuery,
      test: [3, 4],
      skip: scanned.skip,
      result: scanned.result,
      app: menu(scanned.result, andChips),
      ask: { q: "How many dishes are veg AND ₹110 or less?", ...choose(["1", "2", "3"], String(scanned.result.rows.length)) },
    }),
    summary({
      title: "OR: either test",
      say: `OR keeps a row when at least one test is true. ${or.result.rows.map((r) => r[0]).join(" and ")} pass: one is from Green Bowl, the other costs under ₹100. A row passing both would still appear only once.`,
      query: "SELECT name, price\nFROM dishes\nWHERE kitchen = 'Green Bowl' OR price < 100;",
      test: [2, 3],
      skip: or.skip,
      result: or.result,
      app: menu(or.result, orChips),
    }),
    summary({
      title: "NOT flips a test",
      say: `NOT turns true into false and false into true. NOT (kitchen = 'Spice Box') keeps every dish that isn't from Spice Box: ${not.result.rows.length} of them.`,
      query: "SELECT name, price\nFROM dishes\nWHERE NOT (kitchen = 'Spice Box');",
      test: [2],
      skip: not.skip,
      result: not.result,
      app: menu(not.result, ["Hide Spice Box"]),
    }),
    summary({
      title: "AND goes first",
      say: `The screen meant "Spice Box or Green Bowl, and ₹110 or less". But AND is worked out before OR, the way × comes before +, so Postgres read it as Spice Box OR (Green Bowl AND ₹110 or less). Every Spice Box dish passes, ${pricey[0]} at ${rupees(pricey[1])} too.`,
      query: "SELECT name, price\nFROM dishes\nWHERE kitchen = 'Spice Box'\n   OR kitchen = 'Green Bowl'\n  AND price <= 110;",
      test: [2, 3],
      skip: trap.skip,
      result: trap.result,
      app: menu(trap.result, trapChips),
      ask: { q: `Does ${pricey[0]} (${rupees(pricey[1])}) come back?`, ...choose(["Yes", "No"], "Yes") },
    }),
    summary({
      title: "Brackets fix it",
      say: `Brackets are worked out first, so (Spice Box OR Green Bowl) is decided before AND price <= 110. Now only ${fixed.result.rows.map((r) => r[0]).join(" and ")} come back. When a WHERE mixes AND with OR, add brackets even if you think you don't need them.`,
      query: "SELECT name, price\nFROM dishes\nWHERE (kitchen = 'Spice Box'\n    OR kitchen = 'Green Bowl')\n  AND price <= 110;",
      test: [2, 3],
      skip: fixed.skip,
      result: fixed.result,
      app: menu(fixed.result, trapChips),
    }),
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres on the dishes table. Mix AND, OR and NOT, then move the brackets and see which rows change.",
    queries: [
      "SELECT name, price\nFROM dishes\nWHERE veg = false OR price > 150;",
      "SELECT name\nFROM dishes\nWHERE NOT (veg = true);",
      "SELECT name, price\nFROM dishes\nWHERE kitchen = 'Spice Box'\n   OR kitchen = 'Green Bowl'\n  AND price <= 110;",
      "SELECT name, price\nFROM dishes\nWHERE (kitchen = 'Spice Box'\n    OR kitchen = 'Green Bowl')\n  AND price <= 110;",
    ],
  },
  quiz: [
    {
      q: "WHERE veg = true AND price <= 110. A veg dish costs ₹120. Is it kept?",
      options: ["Yes, it's veg", "No, AND needs both tests true"],
      answer: 1,
      why: "120 <= 110 is false, and AND is false as soon as one of its parts is false.",
    },
    {
      q: "Without brackets, how is a OR b AND c worked out?",
      options: ["(a OR b) AND c", "a OR (b AND c)"],
      answer: 1,
      why: "AND is worked out before OR, so b AND c is decided first. Write the brackets yourself to make the order you mean clear.",
    },
    {
      q: "Which dishes does WHERE NOT (veg = true) keep?",
      options: ["Only the dishes that aren't veg", "Every dish", "Only the veg dishes"],
      answer: 0,
      why: "NOT flips the test: rows where veg = true is false are kept, which here are the dishes that aren't veg.",
    },
  ],
};
