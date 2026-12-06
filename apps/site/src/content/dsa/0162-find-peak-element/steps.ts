import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [1, 3, 2, 4, 6, 5] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 12) return { error: "Use at most 12 numbers so the animation fits." };
  if (v.some((x, i) => i && x === v[i - 1])) return { error: "Neighbours must be different." };
  return { input: raw };
}

const walk: Approach<Input> = {
  id: "scan",
  name: "Walk until the next one is smaller",
  code: `function findPeakElement(nums)
    for i ← 0 to n - 2
        if nums[i] > nums[i + 1]
            return i
    return n - 1
`,
  run({ nums }, t) {
    const n = nums.length;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, vars: {}, message: "A peak is bigger than both neighbours; past the ends counts as −∞. While the numbers keep rising, the first drop marks a peak." });
    for (let i = 0; i < n - 1; i++) {
      t.op();
      if (nums[i] > nums[i + 1]) {
        t.step({ title: `Peak ${i}`, line: 4, array: nums, pointers: { i }, tones: { ...tones, [i]: "found" }, badge: { at: i, text: `${nums[i]} > ${nums[i + 1]}` }, vars: { answer: i }, done: "found", message: `${nums[i]} > ${nums[i + 1]}, and we got here by rising, so ${nums[i]} beats its left neighbour too. Peak at ${i}. Worst case O(n).` });
        return;
      }
      tones[i] = "discard";
      t.step({ title: `Rise ${i}`, line: 3, array: nums, pointers: { i }, tones: { ...tones }, badge: { at: i, text: `${nums[i]} < ${nums[i + 1]}` }, vars: { i }, message: `${nums[i]} < ${nums[i + 1]}: still rising. Move on.` });
    }
    t.step({ title: "Peak at end", line: 5, array: nums, tones: { ...tones, [n - 1]: "found" }, vars: { answer: n - 1 }, done: "found", message: `It rose all the way: the last number, at ${n - 1}, is a peak (past the end counts as −∞).` });
  },
};

const climb: Approach<Input> = {
  id: "binary",
  name: "Binary search uphill",
  code: `function findPeakElement(nums)
    lo ← 0, hi ← n - 1
    while lo < hi
        mid ← (lo + hi) div 2
        if nums[mid] < nums[mid + 1]
            lo ← mid + 1  // uphill to the right
        else
            hi ← mid      // mid or something left
    return lo
`,
  run({ nums }, t) {
    let lo = 0, hi = nums.length - 1, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, pointers: { lo, hi }, range: [lo, hi], vars: { lo, hi }, message: "Walking uphill must end at a peak, because the edges count as −∞. So compare mid with its right neighbour and keep the uphill side: it always holds a peak." });
    while (lo < hi) {
      t.op();
      const mid = (lo + hi) >> 1;
      const up = nums[mid] < nums[mid + 1];
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `nums[${mid}] = ${nums[mid]}, nums[${mid + 1}] = ${nums[mid + 1]}. Which side surely has a peak?`, options: [`Right: ${mid + 1}..${hi}`, `Left: ${lo}..${mid}`], answer: up ? 0 : 1 } }; }
      const nlo = up ? mid + 1 : lo, nhi = up ? hi : mid;
      for (let k = lo; k <= hi; k++) if (k < nlo || k > nhi) out[k] = "discard";
      t.step({ ...ask, title: `Mid ${mid}`, line: up ? 6 : 8, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: "compare", [mid + 1]: "compare" }, range: [nlo, nhi], badge: { at: mid, text: `${nums[mid]} ${up ? "<" : ">"} ${nums[mid + 1]}` }, vars: { lo: nlo, hi: nhi },
        message: up ? `${nums[mid]} < ${nums[mid + 1]}: uphill to the right. Keep ${nlo}..${nhi}.` : `${nums[mid]} > ${nums[mid + 1]}: downhill to the right, so mid itself or something left of it is a peak. Keep ${nlo}..${nhi}.` });
      lo = nlo; hi = nhi;
    }
    t.step({ title: "Answer", line: 9, array: nums, pointers: { lo }, tones: { ...out, [lo]: "found" }, vars: { answer: lo }, done: "found", message: `lo = hi = ${lo}: nums[${lo}] = ${nums[lo]} is a peak. O(log n).` });
  },
};

export const approaches = { scan: walk, binary: climb };

export const growth = measureGrowth(
  [{ approach: walk, slot: 1 }, { approach: climb, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i) }),
  [16, 32, 64, 128, 256],
);
