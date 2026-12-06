import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [2, 2, 2, 0, 1, 2] };

export const fields: InputField[] = [{ key: "nums", label: "nums (sorted, then rotated)", kind: "numbers" }];

const isRotatedSorted = (v: number[]) => { let drops = 0; for (let i = 0; i < v.length; i++) if (v[i] > v[(i + 1) % v.length]) drops++; return drops <= 1; };

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 12) return { error: "Use at most 12 numbers so the animation fits." };
  if (!isRotatedSorted(v)) return { error: "nums must be a sorted list (repeats allowed) rotated at one point, like 4 5 5 1 2 3." };
  return { input: raw };
}

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the smallest",
  code: `function findMin(nums)
    best ← nums[0]
    for each x in nums
        best ← min(best, x)
    return best
`,
  run({ nums }, t) {
    let best = nums[0], at = 0;
    t.step({ title: "Start", line: 2, array: nums, pointers: { best: 0 }, vars: { best }, message: "Read every number and keep the smallest." });
    nums.forEach((x, i) => { t.op(); if (x < best) { best = x; at = i; } });
    t.step({ title: "Answer", line: 5, array: nums, pointers: { best: at }, tones: { [at]: "found" }, vars: { answer: best }, done: "found", message: `The smallest is ${best}, after reading all ${nums.length}: O(n).` });
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search against the right end",
  code: `function findMin(nums)
    lo ← 0, hi ← n - 1
    while lo < hi
        mid ← (lo + hi) div 2
        if nums[mid] > nums[hi]
            lo ← mid + 1  // drop is right of mid
        else if nums[mid] < nums[hi]
            hi ← mid  // mid may be the minimum
        else
            hi -= 1  // a copy of nums[hi] remains
    return nums[lo]
`,
  run({ nums }, t) {
    let lo = 0, hi = nums.length - 1, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, pointers: { lo, hi }, range: [lo, hi], vars: { lo, hi }, message: "The minimum sits just after the drop. Compare nums[mid] with nums[hi]: bigger means the drop is to the right of mid; smaller means mid is past the drop. Equal says nothing, but hi can go, since a copy of its value stays at mid." });
    while (lo < hi) {
      t.op();
      const mid = (lo + hi) >> 1, a = nums[mid], b = nums[hi];
      const kind = a > b ? 0 : a < b ? 1 : 2;
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `nums[mid] = ${a}, nums[hi] = ${b}. What happens?`, options: ["lo ← mid + 1", "hi ← mid", "hi -= 1"], answer: kind } }; }
      const nlo = kind === 0 ? mid + 1 : lo, nhi = kind === 1 ? mid : kind === 2 ? hi - 1 : hi;
      for (let k = lo; k <= hi; k++) if (k < nlo || k > nhi) out[k] = "discard";
      t.step({ ...ask, title: `Mid ${mid}`, line: kind === 0 ? 6 : kind === 1 ? 8 : 10, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: "compare", [hi]: "compare" }, range: [nlo, nhi], badge: { at: mid, text: `${a} ${kind === 0 ? ">" : kind === 1 ? "<" : "="} ${b}` }, vars: { lo: nlo, hi: nhi },
        message: kind === 0 ? `${a} > ${b}: the numbers drop somewhere after mid, and the minimum is there.` : kind === 1 ? `${a} < ${b}: from mid to hi it's in order, so the minimum is mid or to its left.` : `${a} = ${b}: can't tell which side the drop is on. Dropping hi is safe; mid still holds a ${b}.` });
      lo = nlo; hi = nhi;
    }
    t.step({ title: "Answer", line: 11, array: nums, pointers: { lo }, tones: { ...out, [lo]: "found" }, vars: { answer: nums[lo] }, done: "found", message: `lo = hi = ${lo}: the minimum is ${nums[lo]}. Usually O(log n); a list of mostly equal numbers can make it O(n).` });
  },
};

export const approaches = { scan, binary };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i + Math.floor(n / 3)) % n) }),
  [16, 32, 64, 128, 256],
);
