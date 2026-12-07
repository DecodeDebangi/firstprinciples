import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: string; k: number };
export const example: Input = { nums: "7 213 45 9 1000 45", k: 3 };
export const fields: InputField[] = [
  { key: "nums", label: "numbers as text (split by spaces)", kind: "raw" },
  { key: "k", label: "k", kind: "number" },
];

const split = (s: string) => s.split(/[\s,]+/).filter(Boolean);
export function prepare(raw: Input): Prepared<Input> {
  const xs = split(raw.nums);
  if (!xs.length) return { error: "Give at least one number." };
  if (xs.length > 8) return { error: "Use at most 8 numbers so the heap fits." };
  if (xs.some((x) => !/^(0|[1-9][0-9]*)$/.test(x) || x.length > 12)) return { error: "Use whole numbers without leading zeros, up to 12 digits." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > xs.length) return { error: `k must be from 1 to ${xs.length}.` };
  return { input: { nums: xs.join(" "), k: raw.k } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
/** Compare digit strings as numbers: more digits wins, then the first different digit. */
const less = (a: string, b: string) => a.length < b.length || (a.length === b.length && a < b);

const sortAll: Approach<Input> = {
  id: "sort",
  name: "Sort all as numbers",
  code: `function kthLargestNumber(nums, k)
    // compare: more digits is bigger,
    // same length: compare digit by digit
    sort nums from largest to smallest
    return nums[k - 1]
`,
  run({ nums: text, k }, t) {
    const xs = split(text);
    t.step({ title: "Start", line: 2, array: [...xs], vars: { k }, message: "The numbers are text and may be too big for an integer type. Compare as text: a longer number (no leading zeros) is bigger; equal lengths compare digit by digit." });
    const sorted = [...xs].sort((a, b) => { t.op(); return less(a, b) ? 1 : less(b, a) ? -1 : 0; });
    t.step({ title: "Answer", line: 5, array: sorted, tones: { [k - 1]: "found" }, pointers: { k: k - 1 }, vars: { answer: sorted[k - 1] }, done: "found", message: `Sorted: ${sorted.join(", ")}. Position ${k} holds ${sorted[k - 1]}. O(n log n) comparisons.` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap of the k largest",
  code: `function kthLargestNumber(nums, k)
    heap ← min-heap (compare as numbers)
    for each x in nums
        heap.push(x)
        if size of heap > k
            heap.popMin()
    return heap.min()
`,
  run({ nums: text, k }, t) {
    const xs = split(text);
    type I = { id: string; val: string };
    const H = new Heap<I>((a, b) => less(a.val, b.val), () => t.op());
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: `the ${k} largest so far (min on top)` }];
    t.step({ title: "Start", line: 2, array: [...xs], trees: view(), vars: { k }, message: `Keep the ${k} largest seen so far in a min-heap that compares by length, then digits. Its top is the ${k}th largest so far.` });
    xs.forEach((x, i) => {
      const it = { id: `n${i}`, val: x };
      H.push(it);
      let ask: Ask = {}, gone: I | undefined;
      if (H.size > k) {
        const top = H.peek()!;
        if (asked < 3) { asked++; const other = H.items.find((y) => y !== top && y.val !== top.val); if (other) { const opts = [top.val, other.val], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Kept: ${H.items.map((y) => y.val).join(", ")}, one too many. Which is smallest, and leaves?`, options: o2, answer: o2.indexOf(top.val) } }; } }
        gone = H.pop();
      }
      t.step({ ...ask, title: `Add ${x}`, line: gone ? 6 : 4, array: [...xs], tones: { [i]: gone?.id === it.id ? "discard" : "active" }, trees: view(H.items.includes(it) ? { [it.id]: "found" } : {}), vars: { x },
        message: gone ? `Push ${x}, pop the smallest: ${gone.val}${gone.val.length !== x.length ? ` (fewer digits)` : ""}.` : `Push ${x}. ${H.size} of ${k} kept.` });
    });
    const top = H.peek()!;
    t.step({ title: "Answer", line: 7, array: [...xs], trees: view({ [top.id]: "found" }), vars: { answer: top.val }, done: "found", message: `The top, ${top.val}, is the ${k}th largest. O(n log k) comparisons, O(k) space.` });
  },
};

export const approaches = { sort: sortAll, heap };

export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => String((i * 7919) % 100003)).join(" "), k: 2 }),
  [8, 16, 32, 64],
);
