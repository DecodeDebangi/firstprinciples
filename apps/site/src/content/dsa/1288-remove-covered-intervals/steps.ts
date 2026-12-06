import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Intervals as a flat list: start0, end0, start1, end1, ... */
export type Input = { intervals: number[] };

export const example: Input = { intervals: [2, 8, 1, 4, 3, 6, 6, 10, 1, 9] };

export const fields: InputField[] = [{ key: "intervals", label: "intervals (start, end pairs)", kind: "numbers" }];

const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as [number, number]);
const txt = ([a, b]: [number, number]) => `[${a},${b}]`;

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.intervals;
  if (!v.length || v.length % 2) return { error: "Give the intervals as start, end pairs." };
  const ps = pairsOf(v);
  if (ps.some(([a, b]) => a >= b)) return { error: "Each start must be less than its end." };
  if (new Set(ps.map(txt)).size !== ps.length) return { error: "The intervals must all be different." };
  if (ps.length > 8) return { error: "Use at most 8 intervals." };
  return { input: raw };
}

const pairwise: Approach<Input> = {
  id: "pairs",
  name: "Check each against all others",
  code: `function removeCoveredIntervals(intervals)
    kept ← 0
    for each [a, b] in intervals
        covered ← false
        for each other [c, d] in intervals
            if c ≤ a and b ≤ d
                covered ← true
        if not covered
            kept += 1
    return kept
`,
  run({ intervals }, t) {
    const ps = pairsOf(intervals), cells = ps.map(txt);
    let kept = 0;
    t.step({ title: "Start", line: 2, array: cells, vars: { kept }, message: "An interval [a, b] is covered by [c, d] when c ≤ a and b ≤ d. For each interval, check every other one." });
    const tones: Record<number, Tone> = {};
    ps.forEach(([a, b], i) => {
      let by = -1;
      ps.forEach(([c, d], j) => { if (j === i) return; t.op(); if (by < 0 && c <= a && b <= d) by = j; });
      if (by < 0) kept++;
      tones[i] = by < 0 ? "settled" : "discard";
      t.step({ title: `Check ${txt([a, b])}`, line: by < 0 ? 9 : 7, array: cells, pointers: { i }, tones: { ...tones, [i]: by < 0 ? "found" : "miss", ...(by >= 0 ? { [by]: "compare" } : {}) }, vars: { kept },
        message: by < 0 ? `No other interval contains ${txt([a, b])}: keep it. kept = ${kept}.` : `${txt(ps[by])} contains ${txt([a, b])}: it's covered.` });
    });
    t.step({ title: "Answer", line: 10, array: cells, tones, vars: { answer: kept }, done: "found", message: `${kept} remain. Every interval checked every other: O(n²).` });
  },
};

const sweep: Approach<Input> = {
  id: "sweep",
  name: "Sort by start, longest first, then sweep",
  code: `function removeCoveredIntervals(intervals)
    sort by start, and by end descending on ties
    kept ← 0
    maxEnd ← -infinity
    for each [a, b] in intervals
        if b > maxEnd  // not inside anything before
            kept += 1
            maxEnd ← b
    return kept
`,
  run({ intervals }, t) {
    const ps = pairsOf(intervals).sort((p, q) => p[0] - q[0] || q[1] - p[1]), cells = ps.map(txt), n = ps.length;
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    let kept = 0, maxEnd = -Infinity, asked = 0;
    t.step({ title: "Sort", line: 2, array: cells, vars: { maxEnd: "−∞" }, message: `Sorted by start, and on equal starts the longer one first: ${cells.join(", ")}. Now every earlier interval starts no later, so an interval is covered exactly when some earlier one reaches at least as far right. Track the furthest end so far.` });
    const tones: Record<number, Tone> = {};
    ps.forEach(([a, b], i) => {
      t.op();
      const before = maxEnd;
      const keep = b > maxEnd;
      const ask = asked < 4 ? (asked++, { ask: { q: `${txt([a, b])}, and the furthest end so far is ${before === -Infinity ? "−∞" : before}. Covered?`, options: ["No: it reaches further, keep it", "Yes: an earlier interval covers it"], answer: keep ? 0 : 1 } }) : {};
      if (keep) { kept++; maxEnd = b; }
      tones[i] = keep ? "settled" : "discard";
      t.step({ ...ask, title: `See ${txt([a, b])}`, line: keep ? 8 : 6, array: cells, pointers: { i }, tones: { ...tones, [i]: keep ? "found" : "miss" }, badge: { at: i, text: `${b} ${keep ? ">" : "≤"} ${before === -Infinity ? "−∞" : before}` }, vars: { kept, maxEnd },
        message: keep ? `${b} > ${before === -Infinity ? "−∞" : before}: no earlier interval reaches this far, so it isn't covered. Keep it; the furthest end is now ${b}.` : `${b} ≤ ${before}: an earlier interval starts no later and ends no earlier. Covered.` });
    });
    t.step({ title: "Answer", line: 9, array: cells, tones, vars: { answer: kept }, done: "found", message: `${kept} remain, in O(n log n) for the sort plus one pass.` });
  },
};

export const approaches = { pairs: pairwise, sweep };

export const growth = measureGrowth(
  [{ approach: pairwise, slot: 1 }, { approach: sweep, slot: 2 }],
  (n) => ({ intervals: Array.from({ length: n }, (_, i) => [i, i + 2]).flat() }),
  [8, 16, 32, 64, 128],
);
