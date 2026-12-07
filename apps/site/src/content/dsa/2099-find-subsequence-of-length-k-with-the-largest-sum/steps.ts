import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [3, -1, 5, 2, 4, 1], k: 3 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "length k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 10) return { error: "Use at most 10 numbers so it fits." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.nums.length) return { error: `k must be from 1 to ${raw.nums.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const sortAll: Approach<Input> = {
  id: "sort",
  name: "Sort indexes by value",
  code: `function maxSubsequence(nums, k)
    idx ← indexes 0..n-1
    sort idx by nums[i], largest first
    keep ← first k of idx, sorted by index
    return nums at each index in keep
`,
  run({ nums, k }, t) {
    const n = nums.length;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k }, message: `Any ${k} numbers in their original order form a subsequence, so pick the ${k} largest. Sort the indexes by value to find them.` });
    const idx = nums.map((_, i) => i).sort((a, b) => nums[b] - nums[a] || a - b);
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    const keep = idx.slice(0, k).sort((a, b) => a - b);
    t.step({ title: "Sort", line: 3, array: [...nums], tones: Object.fromEntries(nums.map((_, i) => [i, (keep.includes(i) ? "compare" : "discard") as Tone])), vars: { order: idx.join(" ") }, message: `The biggest sum comes from the ${k} largest numbers. Sort the indexes by value: ${idx.map((i) => nums[i]).join(", ")}. The first ${k} are at indexes ${idx.slice(0, k).join(", ")}.` });
    t.op(Math.ceil(k * Math.log2(Math.max(2, k))));
    const out = keep.map((i) => nums[i]);
    t.step({ title: "Answer", line: 5, array: [...nums], tones: Object.fromEntries(keep.map((i) => [i, "found" as Tone])), vars: { answer: JSON.stringify(out) }, done: "found", message: `Put those indexes back in order (${keep.join(", ")}) so it stays a subsequence: [${out.join(", ")}]. O(n log n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap of the k largest",
  code: `function maxSubsequence(nums, k)
    heap ← min-heap of (value, index)
    for each index i, value x in nums
        heap.push((x, i))
        if size of heap > k
            heap.popMin()  // too small to keep
    keep ← indexes left in heap, sorted
    return nums at each index in keep
`,
  run({ nums, k }, t) {
    type I = { id: string; val: number; i: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.i > b.i), () => t.op());
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `i${x.i}`])), label: `the ${k} largest so far (min on top)` }];
    t.step({ title: "Start", line: 2, array: [...nums], trees: view(), vars: { k }, message: `Keep the ${k} largest numbers seen so far in a min-heap, with their indexes. Its top is the smallest kept, the first to go when a bigger number arrives.` });
    nums.forEach((x, i) => {
      const it = { id: `n${i}`, val: x, i };
      H.push(it);
      let ask: Ask = {};
      let gone: I | undefined;
      if (H.size > k) {
        const top = H.peek()!;
        if (asked < 3) { asked++; const other = H.items.reduce((a, b) => (b.val > a.val ? b : a)); if (other !== top) { const opts = [String(top.val), String(other.val)], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Kept: ${H.items.map((y) => y.val).join(", ")}, one too many. Which goes?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
        gone = H.pop();
      }
      t.step({ ...ask, title: `Add ${x}`, line: gone ? 6 : 4, array: [...nums], tones: { [i]: gone?.id === it.id ? "discard" : "active", ...(gone && gone.id !== it.id ? { [gone.i]: "discard" } : {}) }, trees: view(H.items.includes(it) ? { [it.id]: "found" } : {}), vars: { x },
        message: gone ? (gone.id === it.id ? `Push ${x}, then pop the smallest: ${x} itself. It can't be among the ${k} largest.` : `Push ${x}, then pop the smallest, ${gone.val} (index ${gone.i}).`) : `Push ${x}. The heap holds ${H.size} of ${k}.` });
    });
    const keep = H.items.map((y) => y.i).sort((a, b) => a - b), out = keep.map((i) => nums[i]);
    t.op(Math.ceil(k * Math.log2(Math.max(2, k))));
    t.step({ title: "Answer", line: 8, array: [...nums], tones: Object.fromEntries(keep.map((i) => [i, "found" as Tone])), trees: view(), vars: { answer: JSON.stringify(out) }, done: "found", message: `Sort the kept indexes (${keep.join(", ")}) and read them off: [${out.join(", ")}]. O(n log k + k log k), O(k) space.` });
  },
};

export const approaches = { sort: sortAll, heap };

export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 37) % 101), k: 3 }),
  [8, 16, 32, 64],
);
