import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };
export const example: Input = { nums: [3, 4, 16, 8, 2] };
export const fields: InputField[] = [{ key: "nums", label: "distinct positive numbers", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.nums;
  if (!a.length || a.length > 7) return { error: "Use 1 to 7 numbers." };
  if (a.some((x) => !Number.isInteger(x) || x < 1 || x > 999)) return { error: "Use whole numbers from 1 to 999." };
  if (new Set(a).size !== a.length) return { error: "The numbers must be distinct." };
  return { input: { nums: [...a] } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const divides = (x: number, y: number) => x % y === 0 || y % x === 0;

const bySize: Approach<Input> = {
  id: "bySize",
  name: "Try subsets, biggest first",
  code: `function largestDivisibleSubset(nums)
    for size ← n down to 1
        for each subset of nums with that size
            if in every pair one divides the other
                return subset
`,
  run({ nums }, t) {
    const n = nums.length, sorted = [...nums].sort((a, b) => a - b);
    t.step({ title: "Start", line: 2, array: sorted, tones: {}, vars: { n },
      message: `Every pair in the answer must divide one way or the other. Try subsets from the biggest size down; the first one where every pair works is a largest answer.` });
    let asked = 0;
    for (let size = n; size >= 1; size--) {
      const masks: number[] = [];
      for (let m = 0; m < 1 << n; m++) if (m.toString(2).split("1").length - 1 === size) masks.push(m);
      for (const m of masks) {
        const pick = sorted.filter((_, i) => (m >> i) & 1);
        let bad: [number, number] | null = null;
        for (let x = 0; x < pick.length && !bad; x++) for (let y = x + 1; y < pick.length && !bad; y++) { t.op(); if (!divides(pick[x], pick[y])) bad = [pick[x], pick[y]]; }
        const tones = Object.fromEntries(sorted.map((v, i) => [i, ((m >> i) & 1 ? (bad ? (bad.includes(v) ? "miss" : "compare") : "found") : "discard") as Tone]));
        let ask: Ask = {};
        if (asked < 1 && size === n - 1) { asked++; const right = bad ? "No" : "Yes", o = ["Yes", "No"]; ask = { ask: { q: `Does every pair in {${pick.join(", ")}} divide one way or the other?`, options: o, answer: o.indexOf(right) } }; }
        if (!bad) {
          t.step({ ...ask, title: `{${pick.join(", ")}} works`, line: 5, array: sorted, tones, vars: { size, answer: pick.join(", ") }, done: "found",
            message: `Every pair in {${pick.join(", ")}} divides, and no bigger subset did. ${size} numbers. Up to 2ⁿ subsets, each with O(n²) pair checks: O(2ⁿ · n²).` });
          return;
        }
        t.step({ ...ask, title: `{${pick.join(", ")}}: no`, line: 4, array: sorted, tones, vars: { size },
          message: `${bad[0]} and ${bad[1]}: neither divides the other, so {${pick.join(", ")}} fails.` });
      }
    }
  },
};

const chain: Approach<Input> = {
  id: "chain",
  name: "Sort, then the longest chain ending at each number",
  code: `function largestDivisibleSubset(nums)
    sort nums
    dp ← array of n, all 1  // chain ending at i
    prev ← array of n, all none
    for i ← 0 to n - 1
        for j ← 0 to i - 1
            if nums[i] mod nums[j] = 0
                if dp[j] + 1 > dp[i]
                    dp[i] ← dp[j] + 1, prev[i] ← j
    k ← the index of the largest dp
    subset ← follow prev from k back to none
    return subset
`,
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y), n = a.length, dp = Array(n).fill(1) as number[], prev = Array(n).fill(-1) as number[];
    const grid = (upTo: number, tones: Record<string, Tone> = {}) => ({ title: "dp: longest chain ending here (prev)", rows: [dp.map((v, k) => (k <= upTo ? v : "")), prev.map((p, k) => (k <= upTo ? (p < 0 ? "·" : a[p]) : ""))], rowLabels: ["dp", "prev"], colLabels: a, tones });
    t.step({ title: "Sort", line: 2, array: a, tones: {}, grid: grid(-1), vars: {},
      message: `Sort: ${a.join(", ")}. In a sorted chain where each number divides the next, every pair divides (if a divides b and b divides c, then a divides c). So the answer is the longest such chain, and each number only needs to look at the smaller ones before it.` });
    let asked = 0;
    for (let i = 0; i < n; i++) {
      const fit: number[] = [];
      for (let j = 0; j < i; j++) { t.op(); if (a[i] % a[j] === 0) { fit.push(j); if (dp[j] + 1 > dp[i]) { dp[i] = dp[j] + 1; prev[i] = j; } } }
      let ask: Ask = {};
      if (asked < 2 && fit.length >= 2) {
        asked++;
        const o = [`${dp[i]}`, `${fit.length + 1}`, `${dp[i] + 1}`].filter((x, k, arr) => arr.indexOf(x) === k);
        if (o.length < 2) o.push(`${dp[i] - 1}`);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `${fit.map((j) => `${a[j]} (chain ${dp[j]})`).join(", ")} divide ${a[i]}. How long is the longest chain ending at ${a[i]}?`, options: opts, answer: opts.indexOf(`${dp[i]}`) } };
      }
      const tones: Record<number, Tone> = { [i]: "active" };
      for (let j = 0; j < i; j++) tones[j] = fit.includes(j) ? "compare" : "discard";
      t.step({ ...ask, title: `${a[i]}: ${dp[i]}`, line: 9, array: a, tones, grid: grid(i, { [`0,${i}`]: "found", ...(prev[i] >= 0 ? { [`0,${prev[i]}`]: "compare" as Tone } : {}) }), vars: { i, [`dp[${i}]`]: dp[i] },
        message: fit.length ? `${fit.map((j) => a[j]).join(", ")} divide${fit.length === 1 ? "s" : ""} ${a[i]}. The longest chain among them ends at ${a[prev[i]]} (${dp[prev[i]]}), so ${a[i]} extends it to ${dp[i]}; remember ${a[prev[i]]} as its previous number.` : `Nothing smaller divides ${a[i]}: a chain of just 1.` });
    }
    let k = 0;
    for (let i = 1; i < n; i++) if (dp[i] > dp[k]) k = i;
    const out: number[] = [], path: number[] = [];
    for (let x = k; x >= 0; x = prev[x]) { out.unshift(a[x]); path.push(x); }
    t.step({ title: `Answer ${out.join(", ")}`, line: 12, array: a, tones: Object.fromEntries(path.map((x) => [x, "found" as Tone])), grid: grid(n - 1, Object.fromEntries(path.map((x) => [`1,${x}`, "found" as Tone]))), vars: { answer: out.join(", ") }, done: "found",
      message: `The longest chain ends at ${a[k]} (${dp[k]}). Following prev back: ${[...out].reverse().join(" ← ")}. So {${out.join(", ")}}. Sorting plus every pair once: O(n²) time, O(n) space.` });
  },
};

export const approaches = { bySize, chain };

/** Numbers where no two divide each other except 1: brute force tries every size. */
export const growth = measureGrowth(
  [{ approach: bySize, slot: 1 }, { approach: chain, slot: 3 }],
  (n) => ({ nums: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37].slice(0, n) }),
  [2, 4, 6, 8, 10, 12],
);
