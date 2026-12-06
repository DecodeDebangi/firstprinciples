import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums1: number[]; nums2: number[] };

export const example: Input = { nums1: [4, 7, 2, 7], nums2: [7, 9, 7, 4, 4] };

export const fields: InputField[] = [
  { key: "nums1", label: "nums1", kind: "numbers" },
  { key: "nums2", label: "nums2", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums1.length || !raw.nums2.length) return { error: "Give at least one number in each list." };
  if (raw.nums1.length > 8 || raw.nums2.length > 8) return { error: "Use at most 8 numbers per list so the animation fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const sortWalk: Approach<Input> = {
  id: "sort",
  name: "Sort both, walk two pointers",
  code: `function intersect(nums1, nums2)
    sort nums1, sort nums2
    i ← 0, j ← 0, out ← []
    while i < len(nums1) and j < len(nums2)
        if nums1[i] < nums2[j]: i += 1
        else if nums1[i] > nums2[j]: j += 1
        else
            append nums1[i] to out
            i += 1, j += 1
    return out
`,
  run({ nums1, nums2 }, t) {
    const a = [...nums1].sort((x, y) => x - y), b = [...nums2].sort((x, y) => x - y), out: number[] = [];
    t.op(Math.ceil(a.length * Math.log2(Math.max(2, a.length)) + b.length * Math.log2(Math.max(2, b.length))));
    let i = 0, j = 0;
    const ta: Record<number, Tone> = {}, tb: Record<string, Tone> = {};
    const g = (hl: Record<string, Tone>) => ({ title: "nums2, sorted", rows: [b], tones: hl });
    t.step({ title: "Sort", line: 3, array: a, pointers: { i }, grid: g({ "0,0": "active" }), vars: { out: "—" }, message: `Sorted: [${a.join(", ")}] and [${b.join(", ")}]. Walk both: the smaller value can't match anything further on in the other list, so step past it.` });
    while (i < a.length && j < b.length) {
      t.op();
      const x = a[i], y = b[j];
      const kind = x < y ? 0 : x > y ? 1 : 2;
      if (kind === 2) { out.push(x); ta[i] = "found"; tb[`0,${j}`] = "found"; } else if (kind === 0) ta[i] = "discard"; else tb[`0,${j}`] = "discard";
      t.step({ title: kind === 2 ? `Match ${x}` : `Skip ${Math.min(x, y)}`, line: kind === 0 ? 5 : kind === 1 ? 6 : 8, array: a, pointers: { i }, tones: { ...ta, [i]: kind === 1 ? "compare" : ta[i] }, grid: g({ ...tb, [`0,${j}`]: kind === 0 ? "compare" : tb[`0,${j}`] }), vars: { out: out.join(", ") || "—" },
        message: kind === 2 ? `${x} = ${y}: a common copy. Take it and move both.` : `${Math.min(x, y)} < ${Math.max(x, y)}: step past ${Math.min(x, y)} in ${kind === 0 ? "nums1" : "nums2"}.` });
      if (kind !== 1) i++;
      if (kind !== 0) j++;
    }
    t.step({ title: "Answer", line: 10, array: a, tones: ta, grid: g(tb), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. The sorts cost O(n log n); the walk is linear.` });
  },
};

const counts: Approach<Input> = {
  id: "count",
  name: "Count the first list, spend the counts",
  code: `function intersect(nums1, nums2)
    count ← map: value → times in nums1
    out ← []
    for each y in nums2
        if count[y] > 0
            append y to out
            count[y] -= 1
    return out
`,
  run({ nums1, nums2 }, t) {
    const c = new Map<number, number>();
    for (const x of nums1) { t.op(); c.set(x, (c.get(x) ?? 0) + 1); }
    const out: number[] = [];
    let asked = 0;
    const panel = (hl?: number) => ({ title: "count from nums1", entries: [...c.entries()].sort((p, q) => p[0] - q[0]).map(([k, v]) => [String(k), `${v} left`] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Count", line: 2, array: nums2, map: panel(), vars: { out: "—" }, message: "Count how many times each value appears in nums1. Each copy in nums2 can take one of those copies, until they run out." });
    nums2.forEach((y, j) => {
      t.op();
      const left = c.get(y) ?? 0;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `y = ${y}, and ${left} cop${left === 1 ? "y" : "ies"} of it ${left === 1 ? "is" : "are"} left from nums1. Take it?`, options: ["Yes", "No"], answer: left > 0 ? 0 : 1 } }; }
      if (left > 0) { out.push(y); c.set(y, left - 1); }
      t.step({ ...ask, title: left > 0 ? `Take ${y}` : `Skip ${y}`, line: left > 0 ? 7 : 5, array: nums2, pointers: { j }, tones: { [j]: left > 0 ? "found" : "miss" }, map: panel(y), vars: { out: out.join(", ") || "—" },
        message: left > 0 ? `${y} still has a copy in nums1: take it. ${left - 1} left.` : c.has(y) ? `Every copy of ${y} from nums1 is used up.` : `${y} isn't in nums1.` });
    });
    const sorted = [...out].sort((a, b) => a - b);
    t.step({ title: "Answer", line: 8, array: nums2, map: panel(), vars: { answer: JSON.stringify(sorted) }, done: "found", message: `[${out.join(", ")}] (any order is fine). O(m + n) time, with a map of nums1's values.` });
  },
};

export const approaches = { sort: sortWalk, count: counts };

export const growth = measureGrowth(
  [{ approach: sortWalk, slot: 1 }, { approach: counts, slot: 2 }],
  (n) => ({ nums1: Array.from({ length: n }, (_, i) => (i * 7) % n), nums2: Array.from({ length: n }, (_, i) => (i * 3) % n) }),
  [8, 16, 32, 64, 128],
);
