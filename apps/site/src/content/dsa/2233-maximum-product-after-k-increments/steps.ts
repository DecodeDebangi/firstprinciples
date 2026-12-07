import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [2, 5, 3], k: 4 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "increments k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the heap fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Use whole numbers from 0 to 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 10) return { error: "k must be from 1 to 10." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const MOD = 1_000_000_007n;
const product = (xs: number[]) => Number(xs.reduce((p, x) => (p * BigInt(x)) % MOD, 1n));

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the smallest each time",
  code: `function maximumProduct(nums, k)
    repeat k times
        i ← index of the smallest value
        nums[i] += 1
    return product of nums mod 1000000007
`,
  run({ nums: input, k }, t) {
    const nums = [...input], n = nums.length;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k }, message: `Add 1 to a number ${k} times to make the product as big as possible. Adding 1 to the smallest number grows the product the most, so always raise the smallest.` });
    for (let r = 1; r <= k; r++) {
      let i = 0;
      for (let j = 1; j < n; j++) { t.op(); if (nums[j] < nums[i]) i = j; }
      nums[i]++;
      t.step({ title: `+1 #${r}`, line: 4, array: [...nums], tones: { [i]: "found" }, badge: { at: i, text: `${nums[i] - 1} → ${nums[i]}` }, vars: { done: r }, message: `Scan all ${n}: the smallest is ${nums[i] - 1}. Raise it to ${nums[i]}.` });
    }
    const p = product(nums);
    t.step({ title: "Answer", line: 5, array: [...nums], vars: { answer: p }, done: "found", message: `${nums.join(" × ")} = ${p}. Each increment scans every number: O(k·n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap",
  code: `function maximumProduct(nums, k)
    heap ← min-heap of nums
    repeat k times
        heap.push(heap.popMin() + 1)
    result ← 1
    for each x in heap
        result ← result × x mod 1000000007
    return result
`,
  run({ nums, k }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val < b.val, () => t.op());
    H.heapify(nums.map((v, i) => ({ id: `n${i}`, val: v })));
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: "min-heap" }];
    t.step({ title: "Build heap", line: 2, array: [...nums], trees: view({ [H.items[0].id]: "compare" }), vars: { k }, message: `Raising the smallest number grows the product most (a × (b + 1) beats (a + 1) × b when a > b). A min-heap keeps the smallest on top.` });
    for (let r = 1; r <= k; r++) {
      const top = H.pop()!;
      let ask: Ask = {};
      if (asked < 3 && H.size) { asked++; const big = Math.max(...H.items.map((x) => x.val)); if (big !== top.val) { const opts = [String(top.val), String(big)], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The heap holds ${[top, ...H.items].map((x) => x.val).join(", ")}. Which number gets the +1?`, options: o2, answer: o2.indexOf(String(top.val)) } }; } }
      const it = { id: top.id, val: top.val + 1 };
      H.push(it);
      t.step({ ...ask, title: `+1 #${r}`, line: 4, array: H.items.map((x) => x.val), trees: view({ [it.id]: "found" }), vars: { done: r }, message: `Pop ${top.val}, push ${it.val}. The smallest is now ${H.items[0].val}.` });
    }
    const vals = H.items.map((x) => x.val), p = product(vals);
    t.op(vals.length);
    t.step({ title: "Answer", line: 8, array: vals, trees: view(), vars: { answer: p }, done: "found", message: `Multiply what's left, taking mod 10⁹ + 7 as you go: ${p}. O(n + k log n).` });
  },
};

export const approaches = { scan, heap };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i % 10), k: n }),
  [8, 16, 32, 64],
);
