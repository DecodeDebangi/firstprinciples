import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [1, 1, 2, 2, 3, 5, 5, 7, 7] };

export const fields: InputField[] = [{ key: "nums", label: "nums (sorted, pairs and one single)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (v.length % 2 === 0) return { error: "Give an odd count: pairs plus one single number." };
  if (v.length > 13) return { error: "Use at most 13 numbers so the animation fits." };
  if (v.some((x, i) => i && x < v[i - 1])) return { error: "The numbers must be sorted, smallest first." };
  const c = new Map<number, number>();
  for (const x of v) c.set(x, (c.get(x) ?? 0) + 1);
  const counts = [...c.values()];
  if (counts.filter((k) => k === 1).length !== 1 || counts.some((k) => k > 2)) return { error: "Every number must appear exactly twice, except one that appears once." };
  return { input: raw };
}

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Check pairs left to right",
  code: `function singleNonDuplicate(nums)
    for i ← 0 to n - 2, step 2
        if nums[i] ≠ nums[i + 1]
            return nums[i]
    return nums[n - 1]
`,
  run({ nums }, t) {
    const n = nums.length;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, vars: {}, message: "Before the single number, pairs start at even positions: 0–1, 2–3, … Check each pair until one doesn't match." });
    for (let i = 0; i < n - 1; i += 2) {
      t.op();
      if (nums[i] !== nums[i + 1]) { t.step({ title: `Pair ${i}`, line: 4, array: nums, pointers: { i }, tones: { ...tones, [i]: "found", [i + 1]: "miss" }, vars: { answer: nums[i] }, done: "found", message: `${nums[i]} ≠ ${nums[i + 1]}: the pairing broke here, so ${nums[i]} is the single one. O(n).` }); return; }
      tones[i] = "discard"; tones[i + 1] = "discard";
      t.step({ title: `Pair ${i}`, line: 3, array: nums, pointers: { i }, tones: { ...tones }, vars: { i }, message: `${nums[i]} = ${nums[i + 1]}: a full pair. Move on by 2.` });
    }
    t.step({ title: "Answer", line: 5, array: nums, tones: { ...tones, [n - 1]: "found" }, vars: { answer: nums[n - 1] }, done: "found", message: `Every pair matched, so the single one is last: ${nums[n - 1]}.` });
  },
};

const halve: Approach<Input> = {
  id: "binary",
  name: "Binary search on the pairing",
  code: `function singleNonDuplicate(nums)
    lo ← 0, hi ← n - 1
    while lo < hi
        mid ← (lo + hi) div 2
        if mid is odd: mid -= 1  // start of a pair
        if nums[mid] = nums[mid + 1]
            lo ← mid + 2  // pairs fine up to here
        else
            hi ← mid  // single is at mid or left
    return nums[lo]
`,
  run({ nums }, t) {
    let lo = 0, hi = nums.length - 1, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, pointers: { lo, hi }, range: [lo, hi], vars: { lo, hi }, message: "Left of the single number, each pair starts at an even position; right of it, at an odd one. Check the pair at an even mid to tell which side it's on." });
    while (lo < hi) {
      t.op();
      let mid = (lo + hi) >> 1;
      if (mid % 2) mid--;
      const ok = nums[mid] === nums[mid + 1];
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `nums[${mid}] = ${nums[mid]}, nums[${mid + 1}] = ${nums[mid + 1]}. Where is the single number?`, options: [`Right of ${mid + 1}`, `At ${mid} or left of it`], answer: ok ? 0 : 1 } }; }
      const nlo = ok ? mid + 2 : lo, nhi = ok ? hi : mid;
      for (let k = lo; k <= hi; k++) if (k < nlo || k > nhi) out[k] = "discard";
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 7 : 9, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: "compare", [mid + 1]: "compare" }, range: [nlo, nhi], vars: { lo: nlo, hi: nhi },
        message: ok ? `The pair at even ${mid} matches: pairing is intact up to ${mid + 1}, so the single is further right.` : `The pair at even ${mid} doesn't match: the pairing already broke, so the single is at ${mid} or before.` });
      lo = nlo; hi = nhi;
    }
    t.step({ title: "Answer", line: 10, array: nums, pointers: { lo }, tones: { ...out, [lo]: "found" }, vars: { answer: nums[lo] }, done: "found", message: `lo = hi = ${lo}: the single number is ${nums[lo]}. O(log n).` });
  },
};

export const approaches = { pairs, binary: halve };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: halve, slot: 2 }],
  (n) => ({ nums: [...Array.from({ length: n }, (_, i) => [i, i]).flat(), n] }),
  [8, 16, 32, 64, 128],
);
