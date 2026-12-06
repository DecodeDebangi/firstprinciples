import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [-6, -2, 1, 3, 5] };

export const fields: InputField[] = [{ key: "nums", label: "nums (sorted)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  if (v.some((x, i) => i && x < v[i - 1])) return { error: "The numbers must be sorted, smallest first." };
  return { input: raw };
}

const squareSort: Approach<Input> = {
  id: "sort",
  name: "Square everything, then sort",
  code: `function sortedSquares(nums)
    out ← [x * x for each x in nums]
    sort out
    return out
`,
  run({ nums }, t) {
    t.op(nums.length);
    const sq = nums.map((x) => x * x);
    t.step({ title: "Square", line: 2, array: sq, labels: nums.map((x) => `${x}²`), vars: {}, message: `Square every number: [${sq.join(", ")}]. Negative numbers turn into big squares, so the order breaks.` });
    const out = [...sq].sort((a, b) => a - b);
    t.op(Math.ceil(nums.length * Math.log2(Math.max(2, nums.length))));
    t.step({ title: "Sort", line: 3, array: out, tones: Object.fromEntries(out.map((_, i) => [i, "settled" as Tone])), vars: { answer: JSON.stringify(out) }, done: "found",
      message: `Sort them: [${out.join(", ")}]. Simple, but the sort costs O(n log n) and ignores that nums was already sorted.` });
  },
};

const twoEnds: Approach<Input> = {
  id: "ends",
  name: "Two pointers from both ends",
  code: `function sortedSquares(nums)
    out ← array of n
    l ← 0, r ← n - 1
    for k ← n - 1 down to 0
        if |nums[l]| > |nums[r]|
            out[k] ← nums[l] * nums[l]
            l += 1
        else
            out[k] ← nums[r] * nums[r]
            r -= 1
    return out
`,
  run({ nums }, t) {
    const n = nums.length;
    const out: (number | string)[] = Array(n).fill("·");
    let l = 0, r = n - 1, asked = 0;
    const done: Record<number, Tone> = {};
    const outGrid = (k?: number) => ({ title: "out", rows: [out], tones: Object.fromEntries(out.map((v, i) => [`0,${i}`, (i === k ? "found" : v === "·" ? "discard" : "settled") as Tone])) });
    t.step({ title: "Start", line: 3, array: nums, pointers: { l, r }, grid: outGrid(), vars: { l, r },
      message: "The biggest square comes from one of the two ends: the most negative number or the largest one. Compare the ends and fill out from the back." });
    for (let k = n - 1; k >= 0; k--) {
      t.op();
      const a = Math.abs(nums[l]), b = Math.abs(nums[r]);
      const left = a > b;
      const ask = asked < 3 && a !== b && l !== r ? (asked++, { ask: { q: `l points at ${nums[l]}, r at ${nums[r]}. Which square goes into out[${k}]?`, options: [`${nums[l] * nums[l]} from the left`, `${nums[r] * nums[r]} from the right`], answer: left ? 0 : 1 } }) : {};
      const from = left ? l : r;
      out[k] = nums[from] * nums[from];
      done[from] = "settled";
      t.step({ ...ask, title: `Fill ${k}`, line: left ? 6 : 9, array: nums, pointers: { l, r }, tones: { ...done, [from]: "found" }, badge: { at: from, text: l === r ? "last one" : `|${nums[l]}| ${left ? ">" : "≤"} |${nums[r]}|` }, grid: outGrid(k), vars: { k, square: out[k] as number },
        message: l === r ? `Only ${nums[l]} is left: out[0] = ${out[k]}.` : `|${nums[l]}| = ${a} ${left ? ">" : "≤"} |${nums[r]}| = ${b}, so ${out[k]} is the largest square left. Put it at out[${k}] and move ${left ? "l right" : "r left"}.` });
      if (left) l++; else r--;
    }
    t.step({ title: "Answer", line: 11, array: nums, tones: done, grid: outGrid(), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}], in one pass: O(n).` });
  },
};

export const approaches = { sort: squareSort, ends: twoEnds };

export const growth = measureGrowth(
  [{ approach: squareSort, slot: 1 }, { approach: twoEnds, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i - Math.floor(n / 2)) }),
  [8, 16, 32, 64, 128],
);
