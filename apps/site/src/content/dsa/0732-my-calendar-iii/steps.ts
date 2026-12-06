import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Bookings flat: start0, end0, ... Each booking covers start up to but not including end. */
export type Input = { bookings: number[] };

export const fields: InputField[] = [{ key: "bookings", label: "bookings (start, end pairs)", kind: "numbers", max: 16 }];

type Iv = [number, number];
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as Iv);
const txt = ([a, b]: Iv) => `[${a},${b})`;

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.bookings;
  if (!v.length || v.length % 2) return { error: "Give the bookings as start, end pairs." };
  if (v.length > 16) return { error: "Use at most 8 bookings." };
  const ps = pairsOf(v);
  if (ps.some(([a, b]) => !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > 20 || a >= b)) return { error: "Each booking needs 0 ≤ start < end ≤ 20 so the timeline fits." };
  return { input: raw };
}

/** A timeline board: one row per booking so far, one column per time unit; tones per row. */
function timeline(ps: Iv[], rowTone: (i: number) => Tone | undefined, extra: Record<string, Tone> = {}) {
  const W = Math.max(...ps.map((p) => p[1]), 1);
  const rows: string[][] = ps.map(([a, b]) => Array.from({ length: W }, (_, x) => (x >= a && x < b ? "■" : "")));
  const tones: Record<string, Tone> = {};
  ps.forEach(([a, b], i) => { const tn = rowTone(i); if (tn) for (let x = a; x < b; x++) tones[`${i},${x}`] = tn; });
  return { rows, tones: { ...tones, ...extra }, labels: true, dense: true };
}

export const example: Input = { bookings: [1, 6, 3, 9, 4, 7, 8, 12, 3, 5] };
type Ask = { ask?: { q: string; options: string[]; answer: number } };

/** Distinct wrong guesses around the right count, right answer moved around. */
function askMost(q: string, k: number, asked: number): Ask {
  const opts = [k, k + 1, k > 1 ? k - 1 : k + 2].map(String);
  const order = asked % 2 ? opts : [...opts].reverse();
  return { ask: { q, options: order, answer: order.indexOf(String(k)) } };
}

/** The timeline with extra rows of numbers underneath (counts, or changes and running totals). */
function withRows(ps: Iv[], rowTone: (i: number) => Tone | undefined, below: (string | number)[][], extra: Record<string, Tone> = {}) {
  const b = timeline(ps, rowTone, extra);
  const W = Math.max(b.rows[0].length, ...below.map((r) => r.length));
  b.rows = b.rows.map((r) => [...r, ...Array(W - r.length).fill("")]);
  for (const r of below) b.rows.push(Array.from({ length: W }, (_, x) => String(r[x] ?? "")));
  return b;
}

const counting: Approach<Input> = {
  id: "count",
  name: "Count every time unit",
  code: `class MyCalendarThree
    count ← map: time → bookings covering it
    most ← 0

function book(start, end)
    for t ← start to end - 1
        count[t] += 1
        most ← max(most, count[t])
    return most
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], out: number[] = [], count: number[] = Array(21).fill(0);
    let most = 0, asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: withRows([[0, 1]], () => undefined, [count.slice(0, 1)]), vars: { most }, message: "Every booking is accepted. After each one, report the most bookings that overlap at any single moment. Keep a count per time unit (the bottom row) and remember the highest count seen." });
    for (const r of reqs) {
      booked.push(r);
      for (let x = r[0]; x < r[1]; x++) { t.op(); count[x]++; most = Math.max(most, count[x]); }
      const W = Math.max(...booked.map((b) => b[1]));
      const ask = asked < 3 && booked.length > 1 ? (asked++, askMost(`Book ${txt(r)}. Most bookings at one moment now?`, most, asked)) : {};
      const last = booked.length - 1, extra: Record<string, Tone> = {};
      for (let x = 0; x < W; x++) if (count[x] === most) extra[`${booked.length},${x}`] = "found";
      out.push(most);
      t.step({ ...ask, title: `Book ${txt(r)}`, line: 9, array: [], board: withRows(booked, (i) => (i === last ? "active" : "settled"), [count.slice(0, W)], extra), vars: { most, answer: JSON.stringify(out) },
        message: `Add 1 to times ${r[0]} to ${r[1] - 1}. The highest count is ${most}${most === out[out.length - 2] ? ", unchanged" : ""}: return ${most}.` });
    }
    t.step({ title: "Answer", line: 9, array: [], board: withRows(booked, () => "settled", [count.slice(0, Math.max(...booked.map((b) => b[1])))]), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each call walks every unit of its booking, which fails once times run to a billion.` });
  },
};

const sweep: Approach<Input> = {
  id: "sweep",
  name: "Sweep line over start and end points",
  code: `class MyCalendarThree
    delta ← ordered map: time → change

function book(start, end)
    delta[start] += 1  // one more from here
    delta[end] -= 1    // one fewer from here
    running ← 0, most ← 0
    for each time t in delta, in order
        running += delta[t]
        most ← max(most, running)
    return most
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], out: number[] = [], delta = new Map<number, number>();
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: withRows([[0, 1]], () => undefined, [[""], [""]]), vars: {}, message: "Only starts and ends change how many bookings are running. Record +1 at each start and -1 at each end (second-last row), then walk those points in order keeping a running total (last row). Its peak is the answer." });
    for (const r of reqs) {
      booked.push(r);
      delta.set(r[0], (delta.get(r[0]) ?? 0) + 1);
      delta.set(r[1], (delta.get(r[1]) ?? 0) - 1);
      const keys = [...delta.keys()].sort((a, b) => a - b);
      let running = 0, most = 0, at = 0;
      const W = Math.max(...booked.map((b) => b[1])) + 1;
      const dRow: string[] = Array(W).fill(""), rRow: string[] = Array(W).fill("");
      for (const k of keys) {
        t.op();
        const d = delta.get(k)!;
        running += d;
        if (running > most) { most = running; at = k; }
        if (d) dRow[k] = d > 0 ? `+${d}` : String(d);
        rRow[k] = String(running);
      }
      const ask = asked < 3 && booked.length > 1 ? (asked++, askMost(`Book ${txt(r)}. What does the walk peak at?`, most, asked)) : {};
      out.push(most);
      const last = booked.length - 1, extra: Record<string, Tone> = { [`${booked.length + 1},${at}`]: "found", [`${booked.length},${r[0]}`]: "active", [`${booked.length},${r[1]}`]: "active" };
      t.step({ ...ask, title: `Book ${txt(r)}`, line: 10, array: [], board: withRows(booked, (i) => (i === last ? "active" : "settled"), [dRow, rRow], extra), vars: { points: keys.length, most, answer: JSON.stringify(out) },
        message: `+1 at ${r[0]}, -1 at ${r[1]}. Walking ${keys.length} points, the running total peaks at ${most} (time ${at}): return ${most}.` });
    }
    t.step({ title: "Answer", line: 11, array: [], board: withRows(booked, () => "settled", []), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each call walks the 2n points: O(n) per call, however long the bookings are.` });
  },
};

export const approaches = { count: counting, sweep };

export const growth = measureGrowth(
  [{ approach: counting, slot: 1 }, { approach: sweep, slot: 2 }],
  (n) => ({ bookings: Array.from({ length: n }, (_, i) => [i % 5, 15 + (i % 5)]).flat() }),
  [8, 16, 32, 64],
);
