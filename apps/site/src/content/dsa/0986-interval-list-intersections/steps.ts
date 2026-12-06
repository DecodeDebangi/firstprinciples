import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Each list flat: start0, end0, start1, end1, ... */
export type Input = { first: number[]; second: number[] };

export const example: Input = { first: [1, 4, 6, 9, 12, 15], second: [3, 7, 8, 13] };

export const fields: InputField[] = [
  { key: "first", label: "first list (start, end pairs)", kind: "numbers" },
  { key: "second", label: "second list (start, end pairs)", kind: "numbers" },
];

type Iv = [number, number];
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as Iv);
const txt = ([a, b]: Iv) => `[${a},${b}]`;

export function prepare(raw: Input): Prepared<Input> {
  for (const [name, v] of [["first", raw.first], ["second", raw.second]] as const) {
    if (v.length % 2) return { error: `Give the ${name} list as start, end pairs.` };
    if (v.length > 12) return { error: `Use at most 6 intervals in the ${name} list.` };
    const ps = pairsOf(v);
    if (ps.some(([a, b]) => a > b)) return { error: `In the ${name} list, each start must be at most its end.` };
    if (ps.some((p, i) => i && p[0] <= ps[i - 1][1])) return { error: `The ${name} list must be sorted with no overlaps.` };
  }
  return { input: raw };
}

const board = (A: Iv[], B: Iv[], tones: Record<string, Tone>) => {
  const w = Math.max(A.length, B.length, 1);
  const row = (L: Iv[]) => Array.from({ length: w }, (_, k) => (L[k] ? txt(L[k]) : ""));
  return { rows: [row(A), row(B)], tones };
};
const outText = (out: Iv[]) => (out.length ? out.map(txt).join(" ") : "—");

const allPairs: Approach<Input> = {
  id: "pairs",
  name: "Try every pair",
  code: `function intervalIntersection(A, B)
    out ← []
    for each a in A
        for each b in B
            lo ← max(a.start, b.start)
            hi ← min(a.end, b.end)
            if lo ≤ hi
                append [lo, hi] to out
    return out
`,
  run({ first, second }, t) {
    const A = pairsOf(first), B = pairsOf(second), out: Iv[] = [];
    t.step({ title: "Start", line: 2, array: [], board: board(A, B, {}), vars: { out: "—" }, message: "Top row: the first list. Bottom row: the second. Two intervals share [max of starts, min of ends] when that isn't empty. Try every pair." });
    A.forEach((a, i) => {
      const hits: Iv[] = [];
      B.forEach((b) => { t.op(); const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]); if (lo <= hi) { hits.push([lo, hi]); out.push([lo, hi]); } });
      const tones: Record<string, Tone> = { [`0,${i}`]: "active" };
      B.forEach((b, j) => { tones[`1,${j}`] = Math.max(a[0], b[0]) <= Math.min(a[1], b[1]) ? "found" : "discard"; });
      t.step({ title: `Pair ${txt(a)}`, line: 8, array: [], board: board(A, B, tones), vars: { out: outText(out) },
        message: `${txt(a)} against all ${B.length} intervals of the second list: ${hits.length ? `it overlaps in ${hits.map(txt).join(", ")}` : "no overlap"}.` });
    });
    t.step({ title: "Answer", line: 9, array: [], board: board(A, B, {}), vars: { answer: JSON.stringify(out) }, done: "found", message: `${outText(out)}, after ${A.length * B.length} pair checks: O(m·n).` });
  },
};

const twoPointers: Approach<Input> = {
  id: "walk",
  name: "Two pointers, drop the one that ends first",
  code: `function intervalIntersection(A, B)
    i ← 0, j ← 0, out ← []
    while i < len(A) and j < len(B)
        lo ← max(A[i].start, B[j].start)
        hi ← min(A[i].end, B[j].end)
        if lo ≤ hi
            append [lo, hi] to out
        if A[i].end < B[j].end
            i += 1
        else
            j += 1
    return out
`,
  run({ first, second }, t) {
    const A = pairsOf(first), B = pairsOf(second), out: Iv[] = [];
    let i = 0, j = 0, asked = 0;
    const gone: Record<string, Tone> = {};
    t.step({ title: "Start", line: 2, array: [], board: board(A, B, { "0,0": "active", "1,0": "active" }), vars: { i, j, out: "—" }, message: "Compare the current interval of each list. Record their overlap, then drop whichever ends first: it can't overlap anything later in the other list." });
    while (i < A.length && j < B.length) {
      t.op();
      const lo = Math.max(A[i][0], B[j][0]), hi = Math.min(A[i][1], B[j][1]);
      const dropA = A[i][1] < B[j][1];
      if (lo <= hi) out.push([lo, hi]);
      const hit = lo <= hi ? txt([lo, hi]) : "No overlap";
      const hull = txt([Math.min(A[i][0], B[j][0]), Math.max(A[i][1], B[j][1])]);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) {
        asked++;
        const opts = [...new Set([hit, lo <= hi ? "No overlap" : hull, hull])];
        const order = asked % 2 ? opts : [...opts].reverse();
        ask = { ask: { q: `${txt(A[i])} and ${txt(B[j])}: do they overlap, and where?`, options: order, answer: order.indexOf(hit) } };
      }
      const tones = { ...gone, [`0,${i}`]: (lo <= hi ? "found" : "compare") as Tone, [`1,${j}`]: (lo <= hi ? "found" : "compare") as Tone };
      t.step({ ...ask, title: lo <= hi ? `Overlap ${txt([lo, hi])}` : "No overlap", line: dropA ? 9 : 11, array: [], board: board(A, B, tones), vars: { i, j, lo, hi, out: outText(out) },
        message: `${txt(A[i])} and ${txt(B[j])}: max start ${lo}, min end ${hi}. ${lo <= hi ? `Overlap ${txt([lo, hi])}.` : `${lo} > ${hi}, so no overlap.`} ${dropA ? txt(A[i]) : txt(B[j])} ends first: move past it.` });
      if (dropA) { gone[`0,${i}`] = "discard"; i++; } else { gone[`1,${j}`] = "discard"; j++; }
    }
    t.step({ title: "Answer", line: 12, array: [], board: board(A, B, gone), vars: { answer: JSON.stringify(out) }, done: "found", message: `${outText(out)}. Every step drops one interval: O(m + n).` });
  },
};

export const approaches = { pairs: allPairs, walk: twoPointers };

export const growth = measureGrowth(
  [{ approach: allPairs, slot: 1 }, { approach: twoPointers, slot: 2 }],
  (n) => ({ first: Array.from({ length: n }, (_, i) => [4 * i, 4 * i + 2]).flat(), second: Array.from({ length: n }, (_, i) => [4 * i + 1, 4 * i + 3]).flat() }),
  [8, 16, 32, 64, 128],
);
