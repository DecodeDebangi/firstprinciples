import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; index: number; maxSum: number };

export const example: Input = { n: 6, index: 2, maxSum: 14 };

export const fields: InputField[] = [
  { key: "n", label: "n (length)", kind: "number" },
  { key: "index", label: "index", kind: "number" },
  { key: "maxSum", label: "maxSum", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, index, maxSum } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 10) return { error: "Pick n from 1 to 10 so the list fits." };
  if (!Number.isInteger(index) || index < 0 || index >= n) return { error: `index must be from 0 to ${n - 1}.` };
  if (!Number.isInteger(maxSum) || maxSum < n || maxSum > 80) return { error: `maxSum must be from ${n} (every value at least 1) to 80.` };
  return { input: raw };
}

/** The cheapest list with v at index: one less per step away, never below 1. */
const shape = (n: number, index: number, v: number) => Array.from({ length: n }, (_, i) => Math.max(1, v - Math.abs(i - index)));
const need = (n: number, index: number, v: number) => shape(n, index, v).reduce((a, b) => a + b, 0);
const tonesFor = (n: number, index: number): Record<number, Tone> => ({ [index]: "active" });
const NEED = `
function need(v)  // smallest total with v at index
    step away from index: 1 less each time, min 1
    return the total of that list
`;

const countUp: Approach<Input> = {
  id: "linear",
  name: "Raise the peak one at a time",
  code: `function maxValue(n, index, maxSum)
    v ← 1
    while need(v + 1) ≤ maxSum
        v += 1
    return v
${NEED}`,
  run({ n, index, maxSum }, t) {
    let v = 1;
    t.step({ title: "Start", line: 2, array: shape(n, index, 1), tones: tonesFor(n, index), vars: { v, total: n, maxSum }, message: `All positive, neighbours differ by at most 1, total ≤ ${maxSum}. To make position ${index} as big as possible, keep everything else as small as allowed: one less per step away, never below 1. Raise the peak while the total fits.` });
    for (;;) {
      t.op(n);
      const s = need(n, index, v + 1);
      if (s > maxSum) {
        t.step({ title: `Try ${v + 1}`, line: 5, array: shape(n, index, v + 1), tones: { ...tonesFor(n, index), [index]: "miss" }, vars: { v: v + 1, total: s, answer: v }, done: "found", message: `Peak ${v + 1} needs a total of ${s} > ${maxSum}. The answer is ${v}. Each try costs O(n), and there can be up to maxSum tries.` });
        return;
      }
      v++;
      t.step({ title: `Try ${v}`, line: 4, array: shape(n, index, v), tones: { [index]: "found" }, vars: { v, total: s }, message: `Peak ${v}: the cheapest list totals ${s} ≤ ${maxSum}. It fits.` });
    }
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the peak",
  code: `function maxValue(n, index, maxSum)
    lo ← 1, hi ← maxSum
    while lo < hi
        mid ← (lo + hi + 1) div 2  // round up
        if need(mid) ≤ maxSum
            lo ← mid
        else
            hi ← mid - 1
    return lo
${NEED}`,
  run({ n, index, maxSum }, t) {
    let lo = 1, hi = maxSum, asked = 0;
    t.step({ title: "Start", line: 2, array: shape(n, index, 1), tones: tonesFor(n, index), vars: { lo, hi }, message: `A higher peak never needs a smaller total, so peaks from 1 to ${maxSum} split into "fits" then "too big". Binary search for the last that fits. need() is a formula, O(1) in the real solution.` });
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      t.op();
      const s = need(n, index, mid), ok = s <= maxSum;
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Peak ${mid} needs a total of ${s}; the limit is ${maxSum}. Which half is left?`, options: [`${mid}..${hi}`, `${lo}..${mid - 1}`], answer: ok ? 0 : 1 } }; }
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 6 : 8, array: shape(n, index, mid), tones: { [index]: ok ? "found" : "miss" }, vars: { lo: ok ? mid : lo, hi: ok ? hi : mid - 1, mid, total: s },
        message: ok ? `Peak ${mid}: total ${s} ≤ ${maxSum}. It fits; maybe higher does too.` : `Peak ${mid}: total ${s} > ${maxSum}. Too high.` });
      if (ok) lo = mid; else hi = mid - 1;
    }
    t.step({ title: "Answer", line: 9, array: shape(n, index, lo), tones: { [index]: "found" }, vars: { answer: lo, total: need(n, index, lo) }, done: "found", message: `lo = hi = ${lo}: the highest peak that fits. O(log maxSum) checks.` });
  },
};

export const approaches = { linear: countUp, binary };

export const growth = measureGrowth(
  [{ approach: countUp, slot: 1 }, { approach: binary, slot: 2 }],
  (m) => ({ n: 4, index: 1, maxSum: m }),
  [8, 16, 32, 64, 80],
);
