/** Lesson 54: the small functions most real queries use: COALESCE, NULLIF, text tidying, date parts and casts. */
import type { Cell, SqlLessonData } from "../types";
import { customers, dishes, orders, riders } from "../world";
import { choose, ORDER_KEYS } from "./build";

const R = 3;
const riderName = (id: Cell) => (id === null ? null : (riders.rows.find((r) => r[0] === id)![1] as string));
const WAIT = "Waiting for a rider";
const withRider: Cell[][] = orders.rows.map((o) => [o[0], riderName(o[R]) ?? WAIT]);
const invites = (id: Cell) => customers.rows.filter((c) => c[3] === id).length;
const bonus: Cell[][] = customers.rows.map((c) => [c[1], invites(c[0]) ? 100 / invites(c[0]) : null]);
const bonusSql = (div: string) => `SELECT c.name,\n       100 / ${div} AS bonus_each\nFROM customers AS c\nLEFT JOIN customers AS i\n  ON i.referred_by = c.id\nGROUP BY c.id, c.name\nORDER BY c.id;`;
const TYPED = "  ASHA ";
// India is UTC+5:30: the hour and weekday each order was placed there.
const india = (t: string) => new Date(Date.parse(t.replace(" ", "T").replace("+00", "Z")) + 330 * 60000);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const when: Cell[][] = orders.rows.map((o) => { const d = india(o[5] as string); return [o[0], String(d.getUTCHours()), DAYS[d.getUTCDay()]]; });
const PRICE = 3;
const split: Cell[][] = dishes.rows.map((d) => [d[1], Math.floor((d[PRICE] as number) / 3), ((d[PRICE] as number) / 3).toFixed(2)]);
const labels: Cell[][] = dishes.rows.map((d) => [`${d[1]} · ₹${d[PRICE]}`]);
const show = (title: string, cols: string[], rows: Cell[][]) => ({ title, state: "table" as const, table: { cols, rows } });

export const lesson: SqlLessonData = {
  slug: "everyday-functions",
  title: "Everyday functions",
  brief: "A handful of small functions turn up in almost every real query: COALESCE fills in a NULL, NULLIF turns a value into NULL, a few text functions tidy what people type, EXTRACT and to_char pull out parts of a time, and a cast avoids integer division. Each one fixes a problem you'd otherwise hit on screen.",
  steps: [
    {
      title: "COALESCE fills a gap",
      say: `Orders 4 and 6 have no rider yet, so the join gives NULL, and the screen would show a blank. COALESCE returns the first of its values that isn't NULL: the rider's name if there is one, otherwise '${WAIT}'.`,
      query: `SELECT o.id,\n       COALESCE(r.name, '${WAIT}')\n         AS rider\nFROM orders AS o\nLEFT JOIN riders AS r ON r.id = o.rider_id\nORDER BY o.id;`,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [R],
      result: { cols: ["id", "rider"], rows: withRider },
      app: { title: "Today's orders", state: "list", items: withRider.map((r) => ({ name: `Order ${r[0]}`, sub: String(r[1]) })) },
    },
    {
      title: "Dividing by zero",
      say: "A ₹100 referral bonus is split between the people each customer invited. Asha invited 2 and Rohan 1, but Meera invited nobody, and 100 / 0 has no answer. One such row and the whole query fails.",
      query: bonusSql("COUNT(i.id)"),
      wire: "to-app",
      table: customers,
      test: [3],
      error: "division by zero",
      app: { title: "Referral bonus", state: "error", note: "Couldn't load the bonuses" },
    },
    {
      title: "NULLIF turns 0 into NULL",
      say: "NULLIF(x, 0) gives NULL when x is 0, and x otherwise. Anything divided by NULL is NULL, not an error, so people with no invites get no bonus and the query finishes. Wrap it in COALESCE(…, 0) if the screen should show 0 instead.",
      query: bonusSql("NULLIF(COUNT(i.id), 0)"),
      wire: "to-app",
      table: customers,
      test: [3],
      result: { cols: ["name", "bonus_each"], rows: bonus },
      app: { title: "Referral bonus", state: "list", items: bonus.map((r) => ({ name: String(r[0]), sub: r[1] === null ? "No invites" : `₹${r[1]} per invite` })) },
      ask: { q: "What does Meera's row show now?", ...choose(["NULL", "0", "An error"], "NULL") },
    },
    {
      title: "Tidy what people type",
      say: `Someone types "${TYPED}" into the search box: capitals and stray spaces. trim removes the spaces at both ends and lower makes it lower case; do the same to the column and the comparison no longer cares how it was typed.`,
      query: `SELECT id, name\nFROM customers\nWHERE lower(name) = lower(trim('${TYPED}'));`,
      wire: "to-app",
      table: customers,
      test: [1],
      result: { cols: ["id", "name"], rows: [[1, "Asha"]] },
      app: { title: "Find a customer", state: "list", field: { label: "Search", value: TYPED }, items: [{ name: "Asha", sub: "Customer 1" }] },
    },
    {
      title: "Glue text together",
      say: "|| joins pieces of text into one. A number joined to text becomes text, so the menu label comes back ready to show: name, a dot, the price.",
      query: "SELECT name || ' · ₹' || price AS label\nFROM dishes\nORDER BY id;",
      wire: "to-app",
      table: dishes,
      pick: [1, PRICE],
      result: { cols: ["label"], rows: labels },
      app: { title: "Menu", state: "list", items: labels.map((r) => ({ name: String(r[0]), sub: "" })) },
    },
    {
      title: "Parts of a time",
      say: "EXTRACT pulls one part out of a time, and to_char writes it as text in a pattern ('Dy' is the short weekday). Convert to India's time first: order 4 was placed at 18:45 on Monday in UTC, which is 0:15 on Tuesday in India.",
      query: "SELECT id,\n  EXTRACT(hour FROM placed_at\n    AT TIME ZONE 'Asia/Kolkata') AS hour,\n  to_char(placed_at AT TIME ZONE\n    'Asia/Kolkata', 'Dy') AS day\nFROM orders\nORDER BY id;",
      wire: "to-app",
      table: orders,
      show: [0, 5],
      test: [5],
      result: { cols: ["id", "hour", "day"], rows: when },
      app: show("Order times (India)", ["id", "hour", "day"], when),
    },
    {
      title: "Whole numbers divide whole",
      say: "Split each dish three ways. price is an integer, and integer ÷ integer gives an integer, cut short: ₹100 / 3 comes back as 33, and ₹1 goes missing. Make one side a decimal (3.0, or price::numeric) and round it yourself.",
      query: "SELECT name,\n       price / 3 AS each,\n       round(price / 3.0, 2) AS exact\nFROM dishes\nORDER BY id;",
      wire: "to-app",
      table: dishes,
      pick: [PRICE],
      result: { cols: ["name", "each", "exact"], rows: split },
      app: show("Split 3 ways", ["name", "each", "exact"], split),
      ask: { q: "What does 100 / 3 give when both are integers?", ...choose(["33", "33.33", "34"], "33") },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Fill in NULLs, cut text up, and pull parts out of a time.",
    queries: [
      "SELECT id, COALESCE(rider_id, 0) AS rider_or_0\nFROM orders;",
      "SELECT name, upper(name) AS shout,\n       length(name) AS letters,\n       left(name, 1) AS initial\nFROM customers;",
      "SELECT id, date_trunc('hour', placed_at) AS hour_started,\n       EXTRACT(dow FROM placed_at) AS weekday_number\nFROM orders;",
      { sql: "SELECT 100 / 0;", fails: true, because: "division by zero" },
    ],
  },
  quiz: [
    {
      q: "What does COALESCE(r.name, 'none') return when r.name is NULL?",
      options: ["'none'", "NULL", "An error"],
      answer: 0,
      why: "COALESCE returns the first value in its list that isn't NULL.",
    },
    {
      q: "Why write 100 / NULLIF(n, 0) instead of 100 / n?",
      options: ["When n is 0 the result is NULL instead of a division-by-zero error", "It's faster", "It rounds the answer"],
      answer: 0,
      why: "NULLIF(n, 0) is NULL when n is 0, and dividing by NULL gives NULL, so one row can't make the whole query fail.",
    },
    {
      q: "price is an integer. What does price / 3 give for a price of 100?",
      options: ["33", "33.33", "33.333…"],
      answer: 0,
      why: "Integer divided by integer gives an integer, with the remainder cut off. Make one side a decimal to keep the fraction.",
    },
  ],
};
