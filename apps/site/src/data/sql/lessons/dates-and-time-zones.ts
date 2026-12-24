/**
 * Lesson 20: timestamps are moments stored in UTC; "which day" depends on whose clock you read. The India times are
 * worked out here by adding 5:30 to the UTC text, and verify-sql checks them against Postgres's own conversion.
 */
import type { Cell, SqlLessonData } from "../types";
import { orders } from "../world";
import { and, choose, every, scan } from "./build";

const SCREEN = "Orders per day";
const T = 5; // placed_at
const ZONE = "Asia/Kolkata";

/** "2026-12-21 18:45:00+00" → "2026-12-22 00:15:00": the same moment on an Indian clock (UTC+5:30). */
function india(utc: Cell): string {
  const d = new Date(String(utc).replace(" ", "T").replace("+00", "Z"));
  const t = new Date(d.getTime() + 330 * 60_000);
  return t.toISOString().slice(0, 19).replace("T", " ");
}
const day = (s: string) => s.slice(0, 10);
const clock = (s: string) => s.slice(11, 16);

function perDay(days: string[]): Cell[][] {
  const m = new Map<string, number>();
  for (const d of days) m.set(d, (m.get(d) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
const utcDays = perDay(orders.rows.map((r) => day(String(r[T]))));
const indiaDays = perDay(orders.rows.map((r) => day(india(r[T]))));
const crossers = orders.rows.filter((r) => day(String(r[T])) !== day(india(r[T])));
if (crossers.length === 0) throw new Error("dates lesson: no order changes date between UTC and India, so the lesson has nothing to show");
const late = crossers[0];
const dayList = (rows: Cell[][]) => ({ title: SCREEN, state: "list" as const, items: rows.map((r) => ({ name: String(r[0]), sub: `${r[1]} orders` })) });

const convQuery = `SELECT id,\n  placed_at AT TIME ZONE '${ZONE}'\n    AS india_time\nFROM orders;`;
const scanned = scan({
  table: orders, show: [0, T], query: convQuery, pick: [0, T], test: [T], cols: ["id", "india_time"],
  decide: (r) => {
    const ist = india(r[T]);
    const moved = day(ist) !== day(String(r[T]));
    return { pass: true, text: `${clock(String(r[T]))} UTC + 5:30 = ${clock(ist)}`, verdict: moved ? `next day: ${day(ist).slice(5)}` : day(ist).slice(5), out: [r[0], ist] };
  },
  title: (r) => `Order ${r[0]}: ${clock(india(r[T]))} in India`,
  say: (r, i, c, kept) => {
    const ist = india(r[T]);
    const moved = day(ist) !== day(String(r[T]));
    let s = moved
      ? `Order ${r[0]} was placed at ${clock(String(r[T]))} UTC on ${day(String(r[T]))}. Add 5½ hours and it's ${clock(ist)} on ${day(ist)} in India: a different day.`
      : `Order ${r[0]}: ${clock(String(r[T]))} UTC is ${clock(ist)} in India, still ${day(ist)}.`;
    if (i === orders.rows.length - 1) s += ` ${kept} orders converted; ${crossers.length} changed date.`;
    return s;
  },
  app: { title: SCREEN, state: "waiting" },
});

const from = `${day(india(late[T]))} 00:00+05:30`;
const nextDay = new Date(Date.parse(`${day(india(late[T]))}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const to = `${nextDay} 00:00+05:30`;
const inRange = orders.rows.filter((r) => day(india(r[T])) === day(india(late[T])));
const rangeSkip = orders.rows.flatMap((r, i) => (inRange.includes(r) ? [] : [i]));

export const lesson: SqlLessonData = {
  slug: "dates-and-time-zones",
  title: "Dates and time zones",
  brief: "A timestamp is a moment, stored in UTC. Which day it falls on depends on whose clock you read, so \"orders per day\" can give two different answers.",
  steps: [
    {
      title: "A moment, in UTC",
      say: "placed_at is a timestamptz: a moment in time. Postgres stores it in UTC and, in this database, shows it in UTC too; +00 means \"zero hours ahead of UTC\". India's clocks run 5 hours 30 minutes ahead.",
      table: orders,
      show: [0, T],
      test: [T],
      app: { title: SCREEN, state: "empty" },
    },
    {
      title: "Orders per day, in UTC",
      say: `placed_at::date keeps only the date, read on the database's clock, which is UTC. Grouping by it gives ${utcDays.map((d) => `${d[0]}: ${d[1]}`).join(", ")}.`,
      query: "SELECT placed_at::date AS day,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY day\nORDER BY day;",
      wire: "to-app",
      table: orders,
      show: [0, T],
      pick: [T],
      test: [T],
      done: every(orders.rows.length),
      result: { cols: ["day", "orders"], rows: utcDays },
      app: dayList(utcDays),
    },
    {
      title: "On an Indian clock",
      say: `The kitchens are in India, so "a day" means midnight to midnight in India. AT TIME ZONE '${ZONE}' turns each moment into the time on an Indian clock.`,
      query: convQuery,
      wire: "to-db",
      table: orders,
      show: [0, T],
      pick: [0, T],
      test: [T],
      app: { title: SCREEN, state: "waiting" },
    },
    ...scanned.steps.map((s, i) => (orders.rows[i] === late ? {
      ...s,
      ask: { q: `Order ${late[0]} was placed at ${clock(String(late[T]))} UTC on ${day(String(late[T]))}. Which date is that in India?`, ...choose([day(String(late[T])), day(india(late[T]))], day(india(late[T]))) },
    } : s)),
    {
      title: "Orders per day, in India",
      say: `Group by the Indian date instead and the totals change: ${indiaDays.map((d) => `${d[0]}: ${d[1]}`).join(", ")}. Order ${and(crossers.map((r) => r[0]))} moved to the next day. Same data, different answer: always say whose day you mean.`,
      query: `SELECT (placed_at AT TIME ZONE '${ZONE}')::date\n         AS day,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY day\nORDER BY day;`,
      wire: "to-app",
      table: orders,
      show: [0, T],
      pick: [T],
      test: [T],
      done: every(orders.rows.length),
      result: { cols: ["day", "orders"], rows: indiaDays },
      app: dayList(indiaDays),
    },
    {
      title: "Ask for a range",
      say: `To fetch one Indian day, compare placed_at with two moments: from midnight that day, up to but not including the next midnight, both written with +05:30. This keeps order ${late[0]} on the right day, and Postgres can use an index on placed_at for it (chapter 7).`,
      query: `SELECT id, placed_at\nFROM orders\nWHERE placed_at >= '${from}'\n  AND placed_at < '${to}';`,
      wire: "to-app",
      table: orders,
      show: [0, T],
      pick: [0, T],
      test: [T],
      done: every(orders.rows.length),
      skip: rangeSkip,
      result: { cols: ["id", "placed_at"], rows: inRange.map((r) => [r[0], r[T]]) },
      app: { title: day(india(late[T])), state: "list", items: inRange.map((r) => ({ name: `Order ${r[0]}`, sub: clock(india(r[T])) })) },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Change the session's clock with SET TimeZone and run the same query again: the stored moments don't change, only how they're shown. Reset puts UTC back.",
    queries: [
      `SET TimeZone = '${ZONE}';\nSELECT id, placed_at\nFROM orders;`,
      "SELECT id, placed_at,\n       NOW() - placed_at AS ago\nFROM orders;",
      "SELECT date_trunc('hour', placed_at) AS hour,\n       COUNT(*)\nFROM orders\nGROUP BY hour\nORDER BY hour;",
    ],
  },
  quiz: [
    {
      q: "What does timestamptz store?",
      options: ["A moment in time, kept in UTC", "A date and time on the kitchen's clock", "Only a date"],
      answer: 0,
      why: "timestamptz is an exact moment; Postgres shows it in whatever time zone the session uses.",
    },
    {
      q: "An order at 20:00 UTC on 1 March. Which date is that in India (UTC+5:30)?",
      options: ["1 March", "2 March"],
      answer: 1,
      why: "20:00 + 5:30 is 01:30 the next morning.",
    },
    {
      q: "Why compare with a range (>= midnight, < next midnight) to get one day's orders?",
      options: ["It says exactly whose midnight you mean, and works with an index", "Ranges are faster to type", "Dates can't be compared"],
      answer: 0,
      why: "Writing both ends with a time zone removes any doubt about the day's edges, and an index on placed_at can find the range directly.",
    },
  ],
};
