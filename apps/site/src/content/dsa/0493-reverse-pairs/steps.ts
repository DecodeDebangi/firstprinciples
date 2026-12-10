import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };
export const example: Input = { nums: [7, 2, 5, 1, 3] };
export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length < 1) return { error: "Give at least one number." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so every call fits on screen." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
function numAsk(q: string, k: number, asked: number): Ask {
  const opts = [k, k + 1, k > 0 ? k - 1 : k + 2].map(String);
  const order = asked % 2 ? opts : [...opts].reverse();
  return { ask: { q, options: order, answer: order.indexOf(String(k)) } };
}

const brute: Approach<Input> = {
  id: "brute",
  name: "Check every pair",
  code: `function reversePairs(nums)
    count ← 0
    for i ← 0 to n - 1
        for j ← i + 1 to n - 1
            if nums[i] > 2 × nums[j]
                count += 1
    return count
`,
  run({ nums }, t) {
    const n = nums.length;
    let count = 0, asked = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { count }, message: `Count pairs where an earlier number is more than double a later one. Try every pair: ${n * (n - 1) / 2} of them.` });
    for (let i = 0; i < n - 1; i++) {
      const hits: number[] = [];
      for (let j = i + 1; j < n; j++) { t.op(); if (nums[i] > 2 * nums[j]) hits.push(j); }
      const ask = asked < 2 && i > 0 ? (asked++, numAsk(`How many later numbers are less than half of ${nums[i]}?`, hits.length, asked)) : {};
      count += hits.length;
      const tones: Record<number, Tone> = { [i]: "active" };
      for (let j = i + 1; j < n; j++) tones[j] = hits.includes(j) ? "found" : "discard";
      t.step({ ...ask, title: `i = ${i}`, line: 6, array: [...nums], tones, pointers: { i }, vars: { i, count },
        message: hits.length ? `${nums[i]} is more than double ${hits.map((j) => nums[j]).join(", ")}: ${hits.length} pair${hits.length > 1 ? "s" : ""}. count = ${count}.` : `${nums[i]} isn't more than double any later number. count stays ${count}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...nums], vars: { count, answer: count }, done: "found", message: `${count} reverse pairs. Every pair was checked: O(n²).` });
  },
};

const merge: Approach<Input> = {
  id: "merge",
  name: "Count while merge sorting",
  code: `function reversePairs(nums)
    return sortCount(nums, 0, n - 1)

function sortCount(a, lo, hi)
    if lo ≥ hi
        return 0
    mid ← floor((lo + hi) / 2)
    count ← sortCount(a, lo, mid)
    count += sortCount(a, mid + 1, hi)
    j ← mid + 1
    for i ← lo to mid  // both halves sorted
        while j ≤ hi and a[i] > 2 × a[j]
            j += 1
        count += j - (mid + 1)
    merge a[lo..mid] and a[mid+1..hi] in order
    return count
`,
  run({ nums }, t) {
    const a = [...nums], n = a.length, stack: string[] = [];
    let total = 0, asked = 0;
    const lab = (lo: number, hi: number) => `sortCount(${lo}, ${hi})`;
    t.step({ title: "Start", line: 2, array: [...a], vars: { total }, message: "Split the array in half, count pairs inside each half, then count pairs with one number in each half. Sorting each half first makes that last count a quick two-pointer walk." });
    const go = (lo: number, hi: number): number => {
      stack.push(lab(lo, hi));
      if (lo >= hi) {
        t.step({ title: `[${lo}] alone`, line: 6, array: [...a], range: [lo, hi], tones: { [lo]: "settled" }, stack: [...stack], vars: { lo, hi }, message: `One number, ${a[lo]}, has no pairs: return 0.` });
        stack.pop();
        return 0;
      }
      const mid = Math.floor((lo + hi) / 2);
      t.step({ title: `Split ${lo}..${hi}`, line: 7, array: [...a], range: [lo, hi], stack: [...stack], vars: { lo, mid, hi }, message: `Split ${lo}..${hi} at ${mid}: count the left half ${lo}..${mid} first, then the right ${mid + 1}..${hi}.` });
      let count = go(lo, mid) + go(mid + 1, hi);
      let j = mid + 1;
      const per: string[] = [];
      let cross = 0;
      for (let i = lo; i <= mid; i++) {
        while (j <= hi && (t.op(), a[i] > 2 * a[j])) j++;
        cross += j - (mid + 1);
        per.push(`${a[i]}: ${j - (mid + 1)}`);
      }
      const tones: Record<number, Tone> = {};
      for (let x = lo; x <= hi; x++) tones[x] = x <= mid ? "side-a" : "side-b";
      const ask = asked < 3 ? (asked++, numAsk(`Left [${a.slice(lo, mid + 1).join(", ")}], right [${a.slice(mid + 1, hi + 1).join(", ")}]. Pairs across?`, cross, asked)) : {};
      count += cross;
      total += cross;
      t.step({ ...ask, title: `Count across ${lo}..${hi}`, line: 14, array: [...a], range: [lo, hi], tones, stack: [...stack], key: true, vars: { lo, mid, hi, across: cross, total },
        message: `Both halves are sorted, so j only moves right. Later numbers below half of each left number: ${per.join(", ")}. ${cross} pair${cross === 1 ? "" : "s"} across.` });
      const merged = a.slice(lo, hi + 1).sort((x, y) => x - y);
      t.op(hi - lo + 1);
      merged.forEach((v, k) => (a[lo + k] = v));
      const st: Record<number, Tone> = {};
      for (let x = lo; x <= hi; x++) st[x] = "settled";
      t.step({ title: `Merge ${lo}..${hi}`, line: 16, array: [...a], range: [lo, hi], tones: st, stack: [...stack], vars: { lo, hi, count, total }, message: `Merge into sorted order [${merged.join(", ")}] and return ${count} for this part.` });
      stack.pop();
      return count;
    };
    const res = go(0, n - 1);
    t.step({ title: "Answer", line: 2, array: [...a], vars: { answer: res }, done: "found", message: `${res} reverse pairs. log n levels of splitting, O(n) work per level: O(n log n).` });
  },
};

export const approaches = { brute, merge };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: merge, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),
  [8, 16, 32, 64],
);
