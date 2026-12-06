import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; target: number };

export const example: Input = { nums: [3, 1, 2, 3, 3, 3, 3], target: 2 };

export const fields: InputField[] = [
  { key: "nums", label: "nums (sorted, then rotated)", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

/** True when v is a sorted list (repeats allowed) turned at one point. */
const isRotatedSorted = (v: number[]) => { let drops = 0; for (let i = 0; i < v.length; i++) if (v[i] > v[(i + 1) % v.length]) drops++; return drops <= 1; };

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 12) return { error: "Use at most 12 numbers so the animation fits." };
  if (!isRotatedSorted(v)) return { error: "nums must be a sorted list (repeats allowed) rotated at one point, like 4 5 5 1 2 3." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan",
  code: `function search(nums, target)
    for each x in nums
        if x = target
            return true
    return false
`,
  run({ nums, target }, t) {
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, vars: { target }, message: `Read every number until ${target} turns up.` });
    for (let i = 0; i < nums.length; i++) {
      t.op();
      if (nums[i] === target) { t.step({ title: `Found ${i}`, line: 4, array: nums, pointers: { i }, tones: { ...tones, [i]: "found" }, vars: { answer: true }, done: "found", message: `nums[${i}] = ${target}: true. O(n).` }); return; }
      tones[i] = "discard";
    }
    t.step({ title: "Answer", line: 5, array: nums, tones, vars: { answer: false }, done: "notfound", message: `false: ${target} isn't there, after reading all ${nums.length} numbers.` });
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the sorted half",
  code: `function search(nums, target)
    lo ← 0, hi ← n - 1
    while lo ≤ hi
        mid ← (lo + hi) div 2
        if nums[mid] = target: return true
        if nums[lo] = nums[mid] = nums[hi]
            lo += 1, hi -= 1  // can't tell; shrink
        else if nums[lo] ≤ nums[mid]  // left sorted
            if nums[lo] ≤ target < nums[mid]
                hi ← mid - 1
            else
                lo ← mid + 1
        else  // right half sorted
            if nums[mid] < target ≤ nums[hi]
                lo ← mid + 1
            else
                hi ← mid - 1
    return false
`,
  run({ nums, target }, t) {
    let lo = 0, hi = nums.length - 1, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, pointers: { lo, hi }, range: [lo, hi], vars: { target }, message: "A rotated sorted list splits at mid into two halves, and at least one of them is in order. Check whether the target fits in the ordered half; if not, it's in the other." });
    while (lo <= hi) {
      t.op();
      const mid = (lo + hi) >> 1;
      if (nums[mid] === target) { t.step({ title: `Found ${mid}`, line: 5, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: "found" }, range: [lo, hi], vars: { answer: true }, done: "found", message: `nums[${mid}] = ${target}: true.` }); return; }
      let nlo = lo, nhi = hi, line: number, msg: string, ask: Ask = {};
      if (nums[lo] === nums[mid] && nums[mid] === nums[hi]) {
        nlo = lo + 1; nhi = hi - 1; line = 7;
        msg = `nums[lo], nums[mid] and nums[hi] are all ${nums[mid]}: there's no telling which half is in order. Drop both ends; they aren't the target.`;
      } else if (nums[lo] <= nums[mid]) {
        const inside = nums[lo] <= target && target < nums[mid];
        if (asked < 3) { asked++; ask = { ask: { q: `The left half ${nums[lo]}..${nums[mid]} is in order. Is ${target} in it?`, options: ["Yes: search left", "No: search right"], answer: inside ? 0 : 1 } }; }
        if (inside) { nhi = mid - 1; line = 10; } else { nlo = mid + 1; line = 12; }
        msg = `${nums[lo]} ≤ ${nums[mid]}: the left half is in order. ${target} ${inside ? "fits" : "doesn't fit"} in ${nums[lo]}..${nums[mid]}, so search ${inside ? "left" : "right"}.`;
      } else {
        const inside = nums[mid] < target && target <= nums[hi];
        if (asked < 3) { asked++; ask = { ask: { q: `The right half ${nums[mid]}..${nums[hi]} is in order. Is ${target} in it?`, options: ["Yes: search right", "No: search left"], answer: inside ? 0 : 1 } }; }
        if (inside) { nlo = mid + 1; line = 15; } else { nhi = mid - 1; line = 17; }
        msg = `${nums[lo]} > ${nums[mid]}: the drop is on the left, so the right half is in order. ${target} ${inside ? "fits" : "doesn't fit"} in ${nums[mid]}..${nums[hi]}, so search ${inside ? "right" : "left"}.`;
      }
      for (let k = lo; k <= hi; k++) if (k < nlo || k > nhi) out[k] = "discard";
      t.step({ ...ask, title: `Mid ${mid}`, line, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: "miss" }, range: nlo <= nhi ? [nlo, nhi] : null, vars: { lo: nlo, hi: nhi }, message: msg });
      lo = nlo; hi = nhi;
    }
    t.step({ title: "Answer", line: 18, array: nums, tones: out, vars: { answer: false }, done: "notfound", message: `The range is empty: ${target} isn't there. Usually O(log n), but runs of equal numbers can force O(n).` });
  },
};

export const approaches = { scan, binary };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i + Math.floor(n / 3)) % n), target: -1 }),
  [16, 32, 64, 128, 256],
);
