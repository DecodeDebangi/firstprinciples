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
const meets = (a: Iv, b: Iv) => a[0] < b[1] && b[0] < a[1];

/** The timeline plus a last row counting how many accepted bookings cover each time unit. */
function withCounts(ps: Iv[], count: number[], rowTone: (i: number) => Tone | undefined, extra: Record<string, Tone> = {}) {
  const b = timeline(ps, rowTone, extra);
  const W = b.rows[0].length, r = b.rows.length;
  b.rows.push(Array.from({ length: W }, (_, x) => String(count[x] ?? 0)));
  for (let x = 0; x < W; x++) if ((count[x] ?? 0) >= 2) b.tones[`${r},${x}`] = "side-b";
  return b;
}

const counting: Approach<Input> = {
  id: "count",
  name: "Count every time unit",
  code: `class MyCalendarTwo
    count ← map: time → bookings covering it

function book(start, end)
    for t ← start to end - 1
        if count[t] = 2  // a third would land
            return false
    for t ← start to end - 1
        count[t] += 1
    return true
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], out: boolean[] = [], count: number[] = Array(21).fill(0);
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: withCounts([[0, 1]], count, () => undefined), vars: {}, message: "Two bookings may overlap, three may not. Keep a count of how many accepted bookings cover each time unit (the bottom row). A request fails if any unit it needs is already at 2." });
    for (const r of reqs) {
      let bad = -1;
      for (let x = r[0]; x < r[1]; x++) { t.op(); if (count[x] === 2) { bad = x; break; } }
      const ok = bad < 0;
      let ask: Ask = {};
      if (asked < 3 && booked.length) { asked++; ask = { ask: { q: `Book ${txt(r)}? Counts there: ${count.slice(r[0], r[1]).join(", ")}.`, options: ["Yes", "No: a third booking"], answer: ok ? 0 : 1 } }; }
      const rows = [...booked, r];
      t.step({ ...ask, title: `Book ${txt(r)}`, line: ok ? 5 : 7, array: [], board: withCounts(rows, count, (i) => (i === rows.length - 1 ? (ok ? "found" : "compare") : "settled"), ok ? {} : { [`${rows.length - 1},${bad}`]: "miss", [`${rows.length},${bad}`]: "miss" }), vars: { answer: JSON.stringify([...out, ok]) },
        message: ok ? `No unit from ${r[0]} to ${r[1] - 1} is at 2 yet: true. Add 1 to each.` : `Time ${bad} is already covered twice, so this would be the third: false.` });
      out.push(ok);
      if (ok) { booked.push(r); for (let x = r[0]; x < r[1]; x++) { t.op(); count[x]++; } }
    }
    t.step({ title: "Answer", line: 10, array: [], board: withCounts(booked, count, () => "settled"), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each call walks every unit of its booking: fine for short times, hopeless when times run to a billion.` });
  },
};

const lists: Approach<Input> = {
  id: "lists",
  name: "Bookings plus their overlaps",
  code: `class MyCalendarTwo
    booked ← []
    doubled ← []  // where two bookings overlap

function book(start, end)
    for each [s, e] in doubled
        if s < end and start < e
            return false  // a third booking
    for each [s, e] in booked
        if s < end and start < e
            lo ← max(s, start), hi ← min(e, end)
            add [lo, hi] to doubled
    add [start, end] to booked
    return true
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], doubled: Iv[] = [], out: boolean[] = [], count: number[] = Array(21).fill(0);
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: withCounts([[0, 1]], count, () => undefined), vars: {}, message: "Keep two lists: the accepted bookings, and the stretches where two of them overlap (shaded in the bottom row). A request that touches any doubled stretch would make a third." });
    for (const r of reqs) {
      let hit = -1;
      doubled.forEach((d, i) => { t.op(); if (hit < 0 && meets(d, r)) hit = i; });
      const ok = hit < 0;
      let ask: Ask = {};
      if (asked < 3 && booked.length) { asked++; ask = { ask: { q: `Book ${txt(r)}? Doubled stretches: ${doubled.length ? doubled.map(txt).join(", ") : "none"}.`, options: ["Yes", "No: it hits a doubled stretch"], answer: ok ? 0 : 1 } }; }
      const rows = [...booked, r], last = rows.length - 1;
      const fresh: Iv[] = [];
      if (ok) booked.forEach((b) => { t.op(); if (meets(b, r)) fresh.push([Math.max(b[0], r[0]), Math.min(b[1], r[1])]); });
      const extra: Record<string, Tone> = {};
      if (!ok) for (let x = Math.max(r[0], doubled[hit][0]); x < Math.min(r[1], doubled[hit][1]); x++) { extra[`${last},${x}`] = "miss"; extra[`${rows.length},${x}`] = "miss"; }
      t.step({ ...ask, title: `Book ${txt(r)}`, line: ok ? 13 : 8, array: [], board: withCounts(rows, count, (i) => (i === last ? (ok ? "found" : "compare") : meets(rows[i], r) ? "compare" : "settled"), extra), vars: { doubled: doubled.map(txt).join(" ") || "none", answer: JSON.stringify([...out, ok]) },
        message: ok ? (fresh.length ? `It misses every doubled stretch: true. Its overlaps ${fresh.map(txt).join(", ")} become doubled.` : `It overlaps nothing: true.`) : `It hits the doubled stretch ${txt(doubled[hit])}: false.` });
      out.push(ok);
      if (ok) { booked.push(r); doubled.push(...fresh); for (let x = r[0]; x < r[1]; x++) count[x]++; }
    }
    t.step({ title: "Answer", line: 14, array: [], board: withCounts(booked, count, () => "settled"), vars: { doubled: doubled.map(txt).join(" ") || "none", answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each call scans both lists: O(n) per call, whatever the size of the times.` });
  },
};

export const approaches = { count: counting, lists };

export const growth = measureGrowth(
  [{ approach: counting, slot: 1 }, { approach: lists, slot: 2 }],
  (n) => ({ bookings: Array.from({ length: n }, (_, i) => [(3 * i) % 15, ((3 * i) % 15) + 5]).flat() }),
  [8, 16, 32, 64],
);
