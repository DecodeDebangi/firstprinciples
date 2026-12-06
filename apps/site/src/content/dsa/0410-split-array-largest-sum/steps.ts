import { measureGrowth, type Approach, type InputField, type Prepared, type Tone, type Tracer } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };

export const example: Input = { nums: [3, 6, 2, 7, 4], k: 3 };

export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "k (number of parts)", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length || v.length > 10) return { error: "Give 1 to 10 numbers." };
  if (v.some((x) => !Number.isInteger(x) || x < 0 || x > 30)) return { error: "Use whole numbers from 0 to 30." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > v.length) return { error: `k must be from 1 to ${v.length}.` };
  return { input: raw };
}

/** Parts needed if no part may exceed cap, filling each part greedily; and each number's part. */
function cut(nums: number[], cap: number, t: Tracer) {
  let parts = 1, sum = 0;
  const part: number[] = [];
  for (const x of nums) { t.op(); if (sum + x > cap) { parts++; sum = 0; } sum += x; part.push(parts); }
  return { parts, part };
}
const partTones = (part: number[]): Record<number, Tone> => Object.fromEntries(part.map((p, i) => [i, (p % 2 ? "side-a" : "side-b") as Tone]));
const partLabels = (part: number[]) => part.map((p) => `part ${p}`);
type Ask = { ask?: { q: string; options: string[]; answer: number } };
const HELPER = `
function partsNeeded(cap)  // fill parts greedily
    parts ← 1, sum ← 0
    for each x in nums
        if sum + x > cap
            parts += 1, sum ← 0
        sum += x
    return parts
`;

const countUp: Approach<Input> = {
  id: "linear",
  name: "Try each limit from the biggest number up",
  code: `function splitArray(nums, k)
    cap ← max(nums)
    while partsNeeded(cap) > k
        cap += 1
    return cap
${HELPER}`,
  run({ nums, k }, t) {
    let cap = Math.max(...nums);
    t.step({ title: "Start", line: 2, array: nums, vars: { k, cap }, message: `Flip the question: for a limit cap, how few parts can you cut nums into with no part's sum above cap? Fill parts greedily. Try caps from the biggest number, ${cap}, until ${k} part${k === 1 ? "" : "s"} are enough.` });
    for (;;) {
      const { parts, part } = cut(nums, cap, t);
      const ok = parts <= k;
      t.step({ title: `Try ${cap}`, line: ok ? 5 : 4, array: nums, labels: partLabels(part), tones: partTones(part), vars: { cap, parts, ...(ok ? { answer: cap } : {}) }, ...(ok ? { done: "found" as const } : {}),
        message: ok ? `With limit ${cap}, ${parts} part${parts === 1 ? "" : "s"} suffice${parts === 1 ? "s" : ""} (≤ ${k}; with fewer, just split a part further). The answer is ${cap}. Up to sum − max tries.` : `With limit ${cap}, it takes ${parts} parts > ${k}. Try ${cap + 1}.` });
      if (ok) return;
      cap++;
    }
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the largest part",
  code: `function splitArray(nums, k)
    lo ← max(nums), hi ← sum(nums)
    while lo < hi
        mid ← (lo + hi) div 2
        if partsNeeded(mid) ≤ k
            hi ← mid  // mid works; maybe less does
        else
            lo ← mid + 1
    return lo
${HELPER}`,
  run({ nums, k }, t) {
    let lo = Math.max(...nums), hi = nums.reduce((a, b) => a + b, 0), asked = 0;
    t.step({ title: "Start", line: 2, array: nums, vars: { k, lo, hi }, message: `A higher limit never needs more parts. So limits from ${lo} (the biggest number) to ${hi} (one part) split into "too low" then "works". Binary search for the smallest that works.` });
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const { parts, part } = cut(nums, mid, t);
      const ok = parts <= k;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Limit ${mid} needs ${parts} part${parts === 1 ? "" : "s"}; you may use ${k}. Which half is left?`, options: [`${lo}..${mid}`, `${mid + 1}..${hi}`], answer: ok ? 0 : 1 } }; }
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 6 : 8, array: nums, labels: partLabels(part), tones: partTones(part), vars: { lo: ok ? lo : mid + 1, hi: ok ? mid : hi, mid, parts },
        message: ok ? `Limit ${mid}: ${parts} part${parts === 1 ? "" : "s"} ≤ ${k}. It works, so the answer is ${mid} or less.` : `Limit ${mid}: ${parts} parts > ${k}. Too low.` });
      if (ok) hi = mid; else lo = mid + 1;
    }
    const { part } = cut(nums, lo, t);
    t.step({ title: "Answer", line: 9, array: nums, labels: partLabels(part), tones: partTones(part), vars: { answer: lo }, done: "found", message: `lo = hi = ${lo}: the smallest possible largest part. O(n log(sum)).` });
  },
};

export const approaches = { linear: countUp, binary };

export const growth = measureGrowth(
  [{ approach: countUp, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, () => 5), k: 1 }),
  [4, 8, 16, 32, 64],
);
