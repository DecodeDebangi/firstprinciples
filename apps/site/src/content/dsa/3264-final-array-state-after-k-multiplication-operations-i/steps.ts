import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number; multiplier: number };
export const example: Input = { nums: [4, 2, 5, 3, 1], k: 4, multiplier: 3 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "operations k", kind: "number" },
  { key: "multiplier", label: "multiplier", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the heap fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 1)) return { error: "Use whole numbers, 1 or more." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 10) return { error: "k must be from 1 to 10." };
  if (!Number.isInteger(raw.multiplier) || raw.multiplier < 1 || raw.multiplier > 5) return { error: "multiplier must be from 1 to 5." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the minimum each time",
  code: `function getFinalState(nums, k, multiplier)
    repeat k times
        i ← index of the smallest value
            (the first one if there are ties)
        nums[i] ← nums[i] × multiplier
    return nums
`,
  run({ nums: input, k, multiplier }, t) {
    const nums = [...input], n = nums.length;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k, multiplier }, message: `${k} times: find the smallest value (the leftmost if tied) and multiply it by ${multiplier}.` });
    for (let r = 1; r <= k; r++) {
      let i = 0;
      for (let j = 1; j < n; j++) { t.op(); if (nums[j] < nums[i]) i = j; }
      const old = nums[i];
      nums[i] *= multiplier;
      t.step({ title: `Op ${r}`, line: 5, array: [...nums], tones: { [i]: "found" }, badge: { at: i, text: `${old} × ${multiplier}` }, vars: { op: r }, message: `Scan all ${n}: the smallest is ${old} at index ${i}. It becomes ${nums[i]}.` });
    }
    t.step({ title: "Answer", line: 6, array: [...nums], vars: { answer: JSON.stringify(nums) }, done: "found", message: `[${nums.join(", ")}]. Each operation scans every number: O(k·n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap of (value, index)",
  code: `function getFinalState(nums, k, multiplier)
    heap ← min-heap of (nums[i], i)  // ties: low i
    repeat k times
        (v, i) ← heap.popMin()
        nums[i] ← v × multiplier
        heap.push((nums[i], i))
    return nums
`,
  run({ nums: input, k, multiplier }, t) {
    const nums = [...input];
    type I = { id: string; val: number; i: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.i < b.i), () => t.op());
    H.heapify(nums.map((v, i) => ({ id: `n${i}`, val: v, i })));
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `i${x.i}`])), label: "min-heap (value, index)" }];
    t.step({ title: "Build heap", line: 2, array: [...nums], trees: view({ [H.items[0].id]: "compare" }), vars: { k }, message: `Put every (value, index) pair in a min-heap, smaller index first on ties. Its top is always the next number to multiply.` });
    for (let r = 1; r <= k; r++) {
      const top = H.peek()!;
      const ties = H.items.filter((x) => x.val === top.val && x !== top);
      let ask: Ask = {};
      if (asked < 3) { asked++; const other = ties[0] ?? H.items.find((x) => x !== top); if (other) { const opts = [`${top.val} at index ${top.i}`, `${other.val} at index ${other.i}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Which number gets multiplied next?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
      H.pop();
      nums[top.i] = top.val * multiplier;
      const it = { id: top.id, val: nums[top.i], i: top.i };
      H.push(it);
      t.step({ ...ask, title: `Op ${r}`, line: 6, array: [...nums], tones: { [top.i]: "found" }, badge: { at: top.i, text: `${top.val} × ${multiplier}` }, trees: view({ [it.id]: "found" }), vars: { op: r },
        message: `Pop ${top.val} (index ${top.i})${ties.length ? `; it beats the other ${top.val} by its smaller index` : ""}. Push back ${nums[top.i]}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...nums], trees: view(), vars: { answer: JSON.stringify(nums) }, done: "found", message: `[${nums.join(", ")}]. Building the heap is O(n), each operation O(log n): O(n + k log n).` });
  },
};

export const approaches = { scan, heap };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 7) + 1), k: n, multiplier: 2 }),
  [8, 16, 32, 64],
);
