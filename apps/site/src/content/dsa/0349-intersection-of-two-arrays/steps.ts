import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums1: number[]; nums2: number[] };

export const example: Input = { nums1: [4, 7, 2, 7], nums2: [7, 9, 4, 4] };

export const fields: InputField[] = [
  { key: "nums1", label: "nums1", kind: "numbers" },
  { key: "nums2", label: "nums2", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums1.length || !raw.nums2.length) return { error: "Give at least one number in each list." };
  if (raw.nums1.length > 8 || raw.nums2.length > 8) return { error: "Use at most 8 numbers per list so the animation fits." };
  return { input: raw };
}

const nested: Approach<Input> = {
  id: "nested",
  name: "Search the second list for each number",
  code: `function intersection(nums1, nums2)
    out ← empty set
    for each x in nums1
        for each y in nums2
            if x = y
                add x to out
    return out as a list
`,
  run({ nums1, nums2 }, t) {
    const out = new Set<number>();
    const g = (hl: Record<string, Tone> = {}) => ({ title: "nums2", rows: [nums2], tones: hl });
    t.step({ title: "Start", line: 2, array: nums1, grid: g(), vars: { out: "—" }, message: "For each number of nums1, search all of nums2. A set keeps each common value once." });
    nums1.forEach((x, i) => {
      t.op(nums2.length);
      const hits = nums2.map((y, j) => [j, y === x] as const).filter(([, h]) => h).map(([j]) => j);
      if (hits.length) out.add(x);
      t.step({ title: `Search ${x}`, line: hits.length ? 6 : 4, array: nums1, pointers: { i }, tones: { [i]: hits.length ? "found" : "miss" }, grid: g(Object.fromEntries(hits.map((j) => [`0,${j}`, "found" as Tone]))), vars: { out: [...out].sort((a, b) => a - b).join(", ") || "—" },
        message: hits.length ? `${x} is in nums2: it's in the answer.` : `${x} isn't in nums2.` });
    });
    const ans = [...out].sort((a, b) => a - b);
    t.step({ title: "Answer", line: 7, array: nums1, grid: g(), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}], after ${nums1.length} × ${nums2.length} comparisons: O(m·n).` });
  },
};

const sets: Approach<Input> = {
  id: "sets",
  name: "Set of the first list",
  code: `function intersection(nums1, nums2)
    have ← set of nums1
    out ← empty set
    for each y in nums2
        if y in have
            add y to out
    return out as a list
`,
  run({ nums1, nums2 }, t) {
    const have = new Set(nums1), out = new Set<number>();
    t.op(nums1.length);
    let asked = 0;
    const panel = (hl?: number) => ({ title: "set of nums1", entries: [...have].sort((a, b) => a - b).map((v) => [String(v), out.has(v) ? "in answer" : ""] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Build set", line: 2, array: nums2, map: panel(), vars: { out: "—" }, message: `Put nums1 in a set: {${[...have].join(", ")}}. Repeats vanish. Now each number of nums2 needs one O(1) lookup.` });
    nums2.forEach((y, j) => {
      t.op();
      const hit = have.has(y), dup = out.has(y);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Is ${y} in the set of nums1?`, options: ["Yes", "No"], answer: hit ? 0 : 1 } }; }
      if (hit) out.add(y);
      t.step({ ...ask, title: `Look up ${y}`, line: hit ? 6 : 5, array: nums2, pointers: { j }, tones: { [j]: hit ? "found" : "miss" }, map: panel(hit ? y : undefined), vars: { out: [...out].sort((a, b) => a - b).join(", ") || "—" },
        message: hit ? (dup ? `${y} is in the set, but it's already in the answer.` : `${y} is in the set: add it to the answer.`) : `${y} isn't in nums1.` });
    });
    const ans = [...out].sort((a, b) => a - b);
    t.step({ title: "Answer", line: 7, array: nums2, map: panel(), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Building the set and one pass: O(m + n).` });
  },
};

export const approaches = { nested, sets };

export const growth = measureGrowth(
  [{ approach: nested, slot: 1 }, { approach: sets, slot: 2 }],
  (n) => ({ nums1: Array.from({ length: n }, (_, i) => i), nums2: Array.from({ length: n }, (_, i) => 2 * i) }),
  [8, 16, 32, 64, 128],
);
