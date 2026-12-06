import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; target: number };

export const example: Input = { nums: [2, 4, 4, 4, 7, 9, 9], target: 4 };

export const fields: InputField[] = [
  { key: "nums", label: "nums (sorted)", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (v.length > 12) return { error: "Use at most 12 numbers so the animation fits." };
  if (v.some((x, i) => i && x < v[i - 1])) return { error: "The numbers must be sorted, smallest first." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the first and last match",
  code: `function searchRange(nums, target)
    first ← -1, last ← -1
    for i ← 0 to n - 1
        if nums[i] = target
            if first = -1: first ← i
            last ← i
    return [first, last]
`,
  run({ nums, target }, t) {
    let first = -1, last = -1;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, vars: { target, first, last }, message: `Walk the whole list, noting where ${target} first and last appears.` });
    nums.forEach((x, i) => {
      t.op();
      if (x === target) { if (first < 0) first = i; last = i; tones[i] = "found"; } else tones[i] = "discard";
      t.step({ title: `Look at ${i}`, line: x === target ? 6 : 4, array: nums, pointers: { i }, tones: { ...tones }, vars: { first, last }, message: x === target ? `nums[${i}] = ${target}: ${first === i ? "the first match" : "a later match"}. last = ${i}.` : `nums[${i}] = ${x}, not ${target}.` });
    });
    t.step({ title: "Answer", line: 7, array: nums, tones, vars: { answer: JSON.stringify([first, last]) }, done: first < 0 ? "notfound" : "found", message: `[${first}, ${last}], after reading all ${nums.length} numbers: O(n). The sort was never used.` });
  },
};

const twoSearches: Approach<Input> = {
  id: "binary",
  name: "Two binary searches for the edges",
  code: `function searchRange(nums, target)
    return [edge(true), edge(false)]

function edge(leftmost)
    lo ← 0, hi ← n - 1, found ← -1
    while lo ≤ hi
        mid ← (lo + hi) div 2
        if nums[mid] < target: lo ← mid + 1
        else if nums[mid] > target: hi ← mid - 1
        else
            found ← mid  // a match; look further
            if leftmost: hi ← mid - 1
            else: lo ← mid + 1
    return found
`,
  run({ nums, target }, t) {
    const res: number[] = [];
    let asked = 0;
    for (const leftmost of [true, false]) {
      let lo = 0, hi = nums.length - 1, found = -1;
      const out: Record<number, Tone> = {};
      t.step({ title: leftmost ? "First edge" : "Last edge", line: 5, array: nums, pointers: nums.length ? { lo, hi } : {}, range: nums.length ? [lo, hi] : null, vars: { target, found },
        message: leftmost ? `Binary search for ${target}, but on a match don't stop: remember it and keep searching to the left for an earlier one.` : `Again, but on a match keep searching to the right for a later one. First edge: ${res[0]}.` });
      while (lo <= hi) {
        t.op();
        const mid = (lo + hi) >> 1, v = nums[mid];
        const kind = v < target ? 0 : v > target ? 1 : 2;
        let ask: Ask = {};
        if (kind === 2 && asked < 2) { asked++; ask = { ask: { q: `nums[${mid}] = ${target}, a match. Looking for the ${leftmost ? "first" : "last"} one, which way next?`, options: ["Search left of mid", "Search right of mid", "Stop here"], answer: leftmost ? 0 : 1 } }; }
        if (kind === 2) found = mid;
        const nlo = kind === 0 || (kind === 2 && !leftmost) ? mid + 1 : lo;
        const nhi = kind === 1 || (kind === 2 && leftmost) ? mid - 1 : hi;
        for (let k = lo; k <= hi; k++) if (k < nlo || k > nhi) out[k] = "discard";
        t.step({ ...ask, title: `Mid ${mid}`, line: kind === 0 ? 8 : kind === 1 ? 9 : leftmost ? 12 : 13, array: nums, pointers: { lo, mid, hi }, tones: { ...out, [mid]: kind === 2 ? "found" : "miss" }, range: nlo <= nhi ? [nlo, nhi] : null, vars: { found },
          message: kind === 0 ? `${v} < ${target}: the edge is to the right.` : kind === 1 ? `${v} > ${target}: the edge is to the left.` : `${v} = ${target}: found = ${mid}. A${leftmost ? "n earlier" : " later"} match may exist, so keep going ${leftmost ? "left" : "right"}.` });
        lo = nlo; hi = nhi;
      }
      res.push(found);
    }
    t.step({ title: "Answer", line: 2, array: nums, tones: res[0] < 0 ? {} : Object.fromEntries(Array.from({ length: res[1] - res[0] + 1 }, (_, k) => [res[0] + k, "found" as Tone])), vars: { answer: JSON.stringify(res) }, done: res[0] < 0 ? "notfound" : "found",
      message: `[${res[0]}, ${res[1]}]. Two binary searches: O(log n), however many copies there are.` });
  },
};

export const approaches = { scan, binary: twoSearches };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: twoSearches, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => Math.floor(i / 2)), target: Math.floor(n / 4) }),
  [16, 32, 64, 128, 256],
);
