import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [9, 1, 14, 3, 20, 6] };

export const fields: InputField[] = [{ key: "nums", label: "nums (0 or more)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 0)) return { error: "Use whole numbers, 0 or more." };
  if (raw.nums.length > 10) return { error: "Use at most 10 numbers." };
  return { input: raw };
}

const sortFirst: Approach<Input> = {
  id: "sort",
  name: "Sort, then scan the gaps",
  code: `function maximumGap(nums)
    if length(nums) < 2
        return 0
    sort nums
    best ← 0
    for i ← 1 to length(nums) - 1
        best ← max(best, nums[i] - nums[i - 1])
    return best
`,
  run({ nums }, t) {
    const n = nums.length;
    if (n < 2) { t.step({ title: "Answer", line: 3, array: [...nums], vars: { answer: 0 }, done: "found", message: "Fewer than two numbers: no gaps, so 0." }); return; }
    const a = [...nums].sort((p, q) => p - q);
    t.op(Math.ceil(n * Math.log2(n)));
    let best = 0;
    t.step({ title: "Sort", line: 4, array: [...a], vars: { best }, message: `Sorted: [${a.join(", ")}]. The gaps to compare are between neighbours.` });
    for (let i = 1; i < n; i++) {
      t.op();
      const d = a[i] - a[i - 1], before = best;
      best = Math.max(best, d);
      t.step({ title: `Gap ${a[i - 1]}–${a[i]}`, line: 7, array: [...a], tones: { [i - 1]: "compare", [i]: "compare" }, badge: { at: i, text: String(d) }, vars: { best },
        message: `${a[i]} − ${a[i - 1]} = ${d}.${d > before ? ` Largest so far.` : ""}` });
    }
    t.step({ title: "Answer", line: 8, array: [...a], vars: { answer: best }, done: "found", message: `The largest gap is ${best}. The sort made this O(n log n); the problem asks for O(n).` });
  },
};

const buckets: Approach<Input> = {
  id: "buckets",
  name: "Buckets narrower than the average gap",
  code: `function maximumGap(nums)
    n ← length(nums)
    if n < 2
        return 0
    lo, hi ← min(nums), max(nums)
    size ← max(1, floor((hi - lo) / (n - 1)))
    count ← floor((hi - lo) / size) + 1
    each of count buckets keeps a min and a max
    for each x in nums
        b ← floor((x - lo) / size)
        update bucket b's min and max with x
    best, prev ← 0, lo
    for each non-empty bucket, left to right
        best ← max(best, bucket.min - prev)
        prev ← bucket.max
    return best
`,
  run({ nums }, t) {
    const n = nums.length;
    if (n < 2) { t.step({ title: "Answer", line: 4, array: [...nums], vars: { answer: 0 }, done: "found", message: "Fewer than two numbers: no gaps, so 0." }); return; }
    const lo = Math.min(...nums), hi = Math.max(...nums);
    t.op(n);
    const size = Math.max(1, Math.floor((hi - lo) / (n - 1)));
    const count = Math.floor((hi - lo) / size) + 1;
    const mn: (number | null)[] = Array(count).fill(null), mx: (number | null)[] = Array(count).fill(null);
    const table = (hl: Record<string, Tone> = {}) => ({ grid: { title: `buckets of width ${size}`, rows: [mn.map((v) => (v === null ? "·" : v)), mx.map((v) => (v === null ? "·" : v))], rowLabels: ["min", "max"], colLabels: Array.from({ length: count }, (_, b) => `${lo + b * size}+`), dense: true, tones: hl } });
    t.step({ title: "Buckets", line: 7, array: [...nums], ...table(), vars: { lo, hi, size },
      message: `The ${n} numbers span ${lo} to ${hi}, so the ${n - 1} gaps add up to ${hi - lo}: the largest gap is at least ${hi - lo} / ${n - 1} ≈ ${((hi - lo) / (n - 1)).toFixed(1)}. Make buckets ${size} wide (no wider than that average). Two numbers in the same bucket are less than ${size} apart, so the largest gap always crosses from one bucket to a later one.` });
    nums.forEach((x, i) => {
      t.op();
      const b = Math.floor((x - lo) / size);
      mn[b] = mn[b] === null ? x : Math.min(mn[b]!, x);
      mx[b] = mx[b] === null ? x : Math.max(mx[b]!, x);
      t.step({ ask: i < 3 ? { q: `x = ${x}, lo = ${lo}, width ${size}. Which bucket?`, options: [String(b), String(b + 1), String(Math.max(0, b - 1)) === String(b) ? String(b + 2) : String(b - 1)], answer: 0 } : undefined,
        title: `Drop ${x}`, line: 11, array: [...nums], pointers: { i }, tones: { [i]: "found" }, ...table({ [`0,${b}`]: "found", [`1,${b}`]: "found" }), vars: { x, bucket: b },
        message: `${x} goes in bucket floor((${x} − ${lo}) / ${size}) = ${b}. Only its min and max are kept.` });
    });
    let best = 0, prev = lo;
    for (let b = 0; b < count; b++) {
      t.op();
      if (mn[b] === null) continue;
      const d = mn[b]! - prev, before = best;
      best = Math.max(best, d);
      t.step({ title: `Bucket ${b}`, line: 14, array: [...nums], ...table({ [`0,${b}`]: "compare" }), vars: { prev, best },
        message: `Gap from the previous bucket's max ${prev} to this bucket's min ${mn[b]}: ${d}.${d > before ? " Largest so far." : ""}` });
      prev = mx[b]!;
    }
    t.step({ title: "Answer", line: 16, array: [...nums], ...table(), vars: { answer: best }, done: "found", message: `The largest gap is ${best}, found without sorting: O(n).` });
  },
};

export const approaches = { sort: sortFirst, buckets };

export const growth = measureGrowth(
  [{ approach: sortFirst, slot: 1 }, { approach: buckets, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7919) % 100003) }),
  [16, 64, 256, 1024, 4096],
);
