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

export const example: Input = { bookings: [2, 6, 4, 8, 6, 9, 0, 2, 1, 3] };
type Ask = { ask?: { q: string; options: string[]; answer: number } };

const scanAll: Approach<Input> = {
  id: "list",
  name: "Compare with every booking",
  code: `class MyCalendar
    booked ← []

function book(start, end)
    for each [s, e] in booked
        if s < end and start < e  // overlap
            return false
    add [start, end] to booked
    return true
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], out: boolean[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: timeline([[0, 1]], () => undefined), vars: {}, message: "Each request books start up to (not including) end. Accept it only if it overlaps nothing already booked. Two bookings overlap when each starts before the other ends." });
    for (const r of reqs) {
      let hit = -1;
      booked.forEach(([s, e], i) => { t.op(); if (hit < 0 && s < r[1] && r[0] < e) hit = i; });
      const ok = hit < 0;
      let ask: Ask = {};
      if (asked < 3 && booked.length) { asked++; ask = { ask: { q: `Book ${txt(r)}? Already booked: ${booked.map(txt).join(", ")}.`, options: ["Yes", "No: it overlaps"], answer: ok ? 0 : 1 } }; }
      const rows = [...booked, r];
      t.step({ ...ask, title: `Book ${txt(r)}`, line: ok ? 9 : 7, array: [], board: timeline(rows, (i) => (i === rows.length - 1 ? (ok ? "found" : "miss") : i === hit ? "compare" : "settled")), vars: { answer: JSON.stringify([...out, ok]) },
        message: ok ? `${txt(r)} overlaps none of the ${booked.length} booking${booked.length === 1 ? "" : "s"}: true.` : `${txt(r)} overlaps ${txt(booked[hit])}: false.` });
      out.push(ok);
      if (ok) booked.push(r);
    }
    t.step({ title: "Answer", line: 9, array: [], board: timeline(booked.length ? booked : [[0, 1]], () => (booked.length ? "settled" : undefined)), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each request scans every booking: O(n) per call, O(n²) in all.` });
  },
};

const ordered: Approach<Input> = {
  id: "sorted",
  name: "Sorted bookings: check only the neighbours",
  code: `class MyCalendar
    booked ← ordered map: start → end

function book(start, end)
    prev ← booking with the largest start ≤ start
    next ← booking with the smallest start > start
    if prev exists and prev.end > start
        return false
    if next exists and next.start < end
        return false
    add [start, end] to booked
    return true
`,
  run({ bookings }, t) {
    const reqs = pairsOf(bookings), booked: Iv[] = [], out: boolean[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: timeline([[0, 1]], () => undefined), vars: {}, message: "Bookings never overlap, so sorted by start they also end in order. A new request can only clash with its two neighbours in that order: the one starting just before it and the one starting just after." });
    for (const r of reqs) {
      t.op(Math.ceil(Math.log2(booked.length + 2)));
      let p = -1, nx = -1;
      booked.forEach(([s], i) => { if (s <= r[0] && (p < 0 || s > booked[p][0])) p = i; if (s > r[0] && (nx < 0 || s < booked[nx][0])) nx = i; });
      const badPrev = p >= 0 && booked[p][1] > r[0], badNext = !badPrev && nx >= 0 && booked[nx][0] < r[1];
      const ok = !badPrev && !badNext;
      let ask: Ask = {};
      if (asked < 3 && booked.length) { asked++; ask = { ask: { q: `Book ${txt(r)}? Neighbours: before ${p >= 0 ? txt(booked[p]) : "none"}, after ${nx >= 0 ? txt(booked[nx]) : "none"}.`, options: ["Yes", "No: it clashes"], answer: ok ? 0 : 1 } }; }
      const rows = [...booked, r];
      t.step({ ...ask, title: `Book ${txt(r)}`, line: badPrev ? 8 : badNext ? 10 : 12, array: [], board: timeline(rows, (i) => (i === rows.length - 1 ? (ok ? "found" : "miss") : i === p || i === nx ? "compare" : "settled")), vars: { prev: p >= 0 ? txt(booked[p]) : "none", next: nx >= 0 ? txt(booked[nx]) : "none" },
        message: badPrev ? `The booking before, ${txt(booked[p])}, ends after ${r[0]}: false.` : badNext ? `The booking after, ${txt(booked[nx])}, starts before ${r[1]}: false.` : `Neither neighbour clashes: true. Only two checks, whatever the number of bookings.` });
      out.push(ok);
      if (ok) booked.push(r);
    }
    t.step({ title: "Answer", line: 12, array: [], board: timeline(booked.length ? booked : [[0, 1]], () => (booked.length ? "settled" : undefined)), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. With a balanced ordered map, each call is O(log n).` });
  },
};

export const approaches = { list: scanAll, sorted: ordered };

export const growth = measureGrowth(
  [{ approach: scanAll, slot: 1 }, { approach: ordered, slot: 2 }],
  (n) => ({ bookings: Array.from({ length: n }, (_, i) => [i % 20, (i % 20) + 1]).flat() }),
  [8, 16, 32, 64],
);
