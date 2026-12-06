import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Intervals flat: start0, end0, start1, end1, ... */
export type Input = { intervals: number[] };

export const example: Input = { intervals: [1, 4, 2, 3, 5, 6, 3, 4] };

export const fields: InputField[] = [{ key: "intervals", label: "intervals (start, end pairs)", kind: "numbers" }];

type Iv = [number, number];
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as Iv);
const txt = ([a, b]: Iv) => `[${a},${b}]`;

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.intervals;
  if (!v.length || v.length % 2) return { error: "Give the intervals as start, end pairs." };
  if (v.length > 14) return { error: "Use at most 7 intervals so the animation fits." };
  const ps = pairsOf(v);
  if (ps.some(([a, b]) => a > b)) return { error: "Each start must be at most its end." };
  if (new Set(ps.map((p) => p[0])).size !== ps.length) return { error: "Every interval must start at a different point." };
  return { input: raw };
}

const allPairs: Approach<Input> = {
  id: "scan",
  name: "Check every other interval",
  code: `function findRightInterval(intervals)
    for each i
        best ← -1
        for each j
            if start[j] ≥ end[i] and
              (best = -1 or start[j] < start[best])
                best ← j
        ans[i] ← best
    return ans
`,
  run({ intervals }, t) {
    const ps = pairsOf(intervals), cells = ps.map(txt), ans: number[] = [];
    t.step({ title: "Start", line: 2, array: cells, vars: {}, message: "For each interval, the right interval is the one that starts soonest at or after its end (it may be itself). Check every interval for each one." });
    ps.forEach(([, e], i) => {
      let best = -1;
      ps.forEach(([s], j) => { t.op(); if (s >= e && (best < 0 || s < ps[best][0])) best = j; });
      ans.push(best);
      t.step({ title: `For ${txt(ps[i])}`, line: 8, array: cells, pointers: { i }, tones: { [i]: "active", ...(best >= 0 ? { [best]: "found" } : {}) }, vars: { ans: ans.join(", ") },
        message: best >= 0 ? `Starts at or after ${e}: the earliest is ${txt(ps[best])} at index ${best}.` : `Nothing starts at or after ${e}: -1.` });
    });
    t.step({ title: "Answer", line: 9, array: cells, vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}], after n × n checks: O(n²).` });
  },
};

const sortedStarts: Approach<Input> = {
  id: "binary",
  name: "Sort the starts, binary search each end",
  code: `function findRightInterval(intervals)
    starts ← (start, index) of each, sorted
    for each i
        k ← first position in starts
              with start ≥ end[i]  // binary search
        ans[i] ← index at k, or -1 if none
    return ans
`,
  run({ intervals }, t) {
    const ps = pairsOf(intervals), cells = ps.map(txt), ans: number[] = [];
    const starts = ps.map(([s], i) => [s, i] as [number, number]).sort((a, b) => a[0] - b[0]);
    t.op(Math.ceil(ps.length * Math.log2(Math.max(2, ps.length))));
    let asked = 0;
    const panel = (hl?: number) => ({ title: "sorted starts", entries: starts.map(([s, i]) => [String(s), `index ${i}`] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Sort starts", line: 2, array: cells, map: panel(), vars: {}, message: `Sort the starts, remembering each one's index: ${starts.map(([s, i]) => `${s} (#${i})`).join(", ")}. Now "the first start ≥ end" is a binary search.` });
    ps.forEach(([, e], i) => {
      let lo = 0, hi = starts.length;
      while (lo < hi) { t.op(); const mid = (lo + hi) >> 1; if (starts[mid][0] < e) lo = mid + 1; else hi = mid; }
      const best = lo < starts.length ? starts[lo][1] : -1;
      ans.push(best);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; const right = best >= 0 ? String(starts[lo][0]) : "none"; const opts = [...new Set([right, ...starts.map(([s]) => String(s)).filter((s) => s !== right).slice(0, 2), "none"])].slice(0, 3); const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${txt(ps[i])} ends at ${e}. Which is the first sorted start ≥ ${e}?`, options: ord, answer: ord.indexOf(right) } }; }
      t.step({ ...ask, title: `For ${txt(ps[i])}`, line: 5, array: cells, pointers: { i }, tones: { [i]: "active", ...(best >= 0 ? { [best]: "found" } : {}) }, map: panel(best >= 0 ? starts[lo][0] : undefined), vars: { end: e, ans: ans.join(", ") },
        message: best >= 0 ? `Binary search for ${e}: the first start ≥ ${e} is ${starts[lo][0]}, interval #${best}.` : `Binary search for ${e}: every start is smaller, so -1.` });
    });
    t.step({ title: "Answer", line: 6, array: cells, map: panel(), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Sorting is O(n log n), then one O(log n) search per interval.` });
  },
};

export const approaches = { scan: allPairs, binary: sortedStarts };

export const growth = measureGrowth(
  [{ approach: allPairs, slot: 1 }, { approach: sortedStarts, slot: 2 }],
  (n) => ({ intervals: Array.from({ length: n }, (_, i) => [i, i + 2]).flat() }),
  [8, 16, 32, 64, 128],
);
