import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, -2, -4, 0, 2, -5] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 9) return { error: "Use 1 to 9 numbers so the animation fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 10)) return { error: "Use whole numbers from -10 to 10." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const allSubarrays: Approach<Input> = {
  id: "allSubarrays",
  name: "Every subarray",
  code: `function maxProduct(nums)
    n ← length(nums), best ← nums[0]
    for i ← 0 to n - 1
        p ← 1
        for j ← i to n - 1
            p ← p × nums[j]
            best ← max(best, p)
    return best
`,
  run({ nums }, t) {
    const n = nums.length;
    let best = nums[0], at: [number, number] = [0, 0];
    t.step({ title: "Start", line: 2, array: nums, vars: { best },
      message: "Try every start i; extend to the right, multiplying as you go, and keep the biggest product seen." });
    for (let i = 0; i < n; i++) {
      let p = 1;
      const ps: number[] = [];
      for (let j = i; j < n; j++) { t.op(); p *= nums[j]; ps.push(p); if (p > best) { best = p; at = [i, j]; } }
      t.step({ title: `Start at ${i}`, line: 7, array: nums, pointers: { i }, range: at, tones: { [i]: "active" }, vars: { best },
        message: `From ${i}, the running products are ${ps.join(", ")}. Best so far: ${best} (positions ${at[0]} to ${at[1]}).` });
    }
    t.step({ title: `Answer ${best}`, line: 8, array: nums, range: at, tones: Object.fromEntries(Array.from({ length: at[1] - at[0] + 1 }, (_, k) => [at[0] + k, "found" as Tone])), vars: { answer: best }, done: "found",
      message: `The largest product is ${best}. All n(n + 1) / 2 subarrays: O(n²).` });
  },
};

const hiLo: Approach<Input> = {
  id: "hiLo",
  name: "Track the largest and smallest",
  code: `function maxProduct(nums)
    hi ← nums[0], lo ← nums[0], best ← nums[0]
    for i ← 1 to length(nums) - 1
        x ← nums[i]
        if x < 0
            swap hi and lo  // a negative flips them
        hi ← max(x, hi × x)
        lo ← min(x, lo × x)
        best ← max(best, hi)
    return best
`,
  run({ nums }, t) {
    let hi = nums[0], lo = nums[0], best = nums[0], asked = 0;
    t.step({ title: "Start", line: 2, array: nums, pointers: { i: 0 }, tones: { 0: "active" }, vars: { hi, lo, best },
      message: `hi and lo are the largest and smallest products of a subarray ending here. Keep the smallest too: a very negative product becomes the largest the moment it meets another negative.` });
    for (let i = 1; i < nums.length; i++) {
      t.op();
      const x = nums[i];
      const [h0, l0] = [hi, lo];
      if (x < 0) [hi, lo] = [lo, hi];
      const nh = Math.max(x, hi * x), nl = Math.min(x, lo * x);
      let ask: Ask = {};
      if (asked < 3) { asked++; const o = [`${nh}`, `${Math.max(x, h0 * x)}`].filter((v, k, a) => a.indexOf(v) === k); if (o.length < 2) o.push(`${nh + 1}`); const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `hi is ${h0}, lo is ${l0}, and the next number is ${x}. What is the new hi?`, options: opts, answer: opts.indexOf(`${nh}`) } }; }
      hi = nh; lo = nl;
      const b0 = best;
      best = Math.max(best, hi);
      t.step({ ...ask, title: `${x}: hi ${hi}, lo ${lo}`, key: best > b0, line: 9, array: nums, pointers: { i }, tones: { [i]: x < 0 ? "compare" : x === 0 ? "miss" : "active" }, vars: { hi, lo, best },
        message: x === 0 ? `0 wipes out every product: hi and lo restart at 0, and the next number starts fresh.` : `${x < 0 ? `${x} is negative, so the old smallest (${l0}) times it becomes the largest candidate. ` : ""}hi = max(${x}, ${x < 0 ? l0 : h0} × ${x}) = ${hi}; lo = min(${x}, ${x < 0 ? h0 : l0} × ${x}) = ${lo}.${best > b0 ? ` New best ${best}.` : ""}` });
    }
    t.step({ title: `Answer ${best}`, line: 10, array: nums, vars: { answer: best }, done: "found",
      message: `The largest product is ${best}. One pass: O(n) time, O(1) space.` });
  },
};

export const approaches = { allSubarrays, hiLo };

export const growth = measureGrowth(
  [{ approach: allSubarrays, slot: 1 }, { approach: hiLo, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 === 1 ? -1 : 1)) }),
  [8, 16, 32, 64, 128],
);
