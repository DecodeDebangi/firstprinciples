import { measureGrowth, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";

export type Input = { nums: number[]; target: number };

export const example: Input = { nums: [2, -1, 0, 3, -2, 1, 0], target: 1 };

export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length < 4) return { error: "Give at least 4 numbers." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the animation fits." };
  return { input: raw };
}

const lex = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
const show = (out: number[][]) => (out.length ? out.map((x) => `[${x.join(",")}]`).join(" ") : "—");

const brute: Approach<Input> = {
  id: "brute",
  name: "Try every four",
  code: `function fourSum(nums, target)
    found ← empty set
    for each a < b < c < d
        if nums[a]+nums[b]+nums[c]+nums[d] = target
            add the four, sorted, to found
    return found as a list
`,
  run({ nums, target }, t) {
    const n = nums.length, found = new Map<string, number[]>();
    t.step({ title: "Start", line: 2, array: nums, vars: { target, found: "—" }, message: `Try every choice of four positions and keep the sorted groups that add up to ${target}, without repeats.` });
    for (let a = 0; a < n - 3; a++) {
      let checked = 0;
      for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
        t.op(); checked++;
        if (nums[a] + nums[b] + nums[c] + nums[d] === target) { const q = [nums[a], nums[b], nums[c], nums[d]].sort((x, y) => x - y); found.set(q.join(","), q); }
      }
      t.step({ title: `First ${nums[a]}`, line: 5, array: nums, pointers: { a }, tones: { [a]: "active" }, range: [a, n - 1], vars: { checked, found: show([...found.values()].sort(lex)) },
        message: `With nums[${a}] = ${nums[a]} first: ${checked} groups of three after it checked.` });
    }
    const out = [...found.values()].sort(lex);
    t.step({ title: "Answer", line: 6, array: nums, vars: { answer: JSON.stringify(out) }, done: "found", message: `${show(out)}, after checking every group of four: O(n⁴).` });
  },
};

const sorted: Approach<Input> = {
  id: "sorted",
  name: "Sort, fix two, two pointers for the rest",
  code: `function fourSum(nums, target)
    sort nums
    out ← []
    for i ← 0 to n - 4, skipping repeats
        for j ← i + 1 to n - 3, skipping repeats
            lo ← j + 1, hi ← n - 1
            while lo < hi
                s ← sum of nums at i, j, lo, hi
                if s < target
                    lo += 1
                else if s > target
                    hi -= 1
                else
                    append the four to out
                    lo += 1
                    skip equal values at lo
    return out
`,
  run({ nums: input, target }, t) {
    const a = [...input].sort((x, y) => x - y), n = a.length, out: number[][] = [];
    t.op(Math.ceil(n * Math.log2(n)));
    let asked = 0;
    t.step({ title: "Sort", line: 2, array: a, vars: { target, found: "—" }, message: `Sorted: [${a.join(", ")}]. Fix two numbers with i and j; the other two come from pointers closing in from both ends, as in 3Sum.` });
    for (let i = 0; i < n - 3; i++) {
      if (i > 0 && a[i] === a[i - 1]) continue;
      for (let j = i + 1; j < n - 2; j++) {
        if (j > i + 1 && a[j] === a[j - 1]) continue;
        let lo = j + 1, hi = n - 1;
        const before = out.length;
        let moves = 0;
        while (lo < hi) {
          t.op(); moves++;
          const s = a[i] + a[j] + a[lo] + a[hi];
          if (s === target) {
            out.push([a[i], a[j], a[lo], a[hi]]);
            const need = target - a[i] - a[j];
            const opts = [...new Set([String(need), String(target), String(target + a[i] + a[j]), String(need + 1)])].slice(0, 3);
            const at = asked % opts.length;
            const ord = [...opts.slice(1, 1 + at), opts[0], ...opts.slice(1 + at)];
            const ask = asked < 3 ? (asked++, { ask: { q: `${a[i]} and ${a[j]} are fixed and the target is ${target}. What must nums[lo] + nums[hi] add up to?`, options: ord, answer: at } }) : {};
            t.step({ ...ask, title: `Found ${a[i]},${a[j]},${a[lo]},${a[hi]}`, line: 14, array: a, pointers: { i, j, lo, hi }, tones: { [i]: "active", [j]: "active", [lo]: "found", [hi]: "found" }, range: [lo, hi], vars: { s, found: show(out) },
              message: `${a[i]} + ${a[j]} + ${a[lo]} + ${a[hi]} = ${target}: record it, then move lo past copies of ${a[lo]}.` });
            lo++;
            while (lo < hi && a[lo] === a[lo - 1]) { t.op(); lo++; }
          } else if (s < target) lo++;
          else hi--;
        }
        if (out.length === before) {
          t.step({ title: `Pair ${a[i]},${a[j]}`, line: 7, array: a, pointers: { i, j }, tones: { [i]: "active", [j]: "active" }, range: [j + 1, n - 1], vars: { moves, found: show(out) },
            message: `With ${a[i]} and ${a[j]} fixed, the pointers need ${target - a[i] - a[j]}. They closed in over ${moves} step${moves === 1 ? "" : "s"} without a match.` });
        }
      }
    }
    t.step({ title: "Answer", line: 17, array: a, vars: { answer: JSON.stringify(out) }, done: "found", message: `${show(out)}. Two fixed numbers and one pointer walk each: O(n³).` });
  },
};

export const approaches = { brute, sorted };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sorted, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i - Math.floor(n / 2)), target: 0 }),
  [8, 12, 16, 24, 32],
);
