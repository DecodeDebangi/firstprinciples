import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [3, 10, 4, 7], k: 4 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "operations k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the heap fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 1)) return { error: "Use whole numbers, 1 or more." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 10) return { error: "k must be from 1 to 10." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const third = (x: number) => Math.ceil(x / 3);

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the largest each time",
  code: `function maxKelements(nums, k)
    score ← 0
    repeat k times
        i ← index of the largest value
        score += nums[i]
        nums[i] ← ceil(nums[i] / 3)
    return score
`,
  run({ nums: input, k }, t) {
    const nums = [...input], n = nums.length;
    let score = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { score }, message: `${k} times, take the largest number into the score, then shrink it to a third (rounded up). Taking the largest each time is best: every number only gets smaller.` });
    for (let r = 1; r <= k; r++) {
      let i = 0;
      for (let j = 1; j < n; j++) { t.op(); if (nums[j] > nums[i]) i = j; }
      const v = nums[i];
      score += v; nums[i] = third(v);
      t.step({ title: `Op ${r}: take ${v}`, line: 6, array: [...nums], tones: { [i]: "found" }, badge: { at: i, text: `+${v}` }, vars: { score }, message: `Scan all ${n}: the largest is ${v}. Score ${score}; it becomes ceil(${v} / 3) = ${nums[i]}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...nums], vars: { answer: score }, done: "found", message: `${score}. Each operation scans every number: O(k·n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Max-heap",
  code: `function maxKelements(nums, k)
    heap ← max-heap of nums, score ← 0
    repeat k times
        x ← heap.popMax()
        score += x
        heap.push(ceil(x / 3))
    return score
`,
  run({ nums, k }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val > b.val, () => t.op());
    H.heapify(nums.map((v, i) => ({ id: `n${i}`, val: v })));
    let score = 0, asked = 0, nid = nums.length;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: "max-heap" }];
    t.step({ title: "Build heap", line: 2, array: [...nums], trees: view({ [H.items[0].id]: "compare" }), vars: { score }, message: `Put every number in a max-heap. Its top is always the best number to take next.` });
    for (let r = 1; r <= k; r++) {
      const top = H.pop()!;
      let ask: Ask = {};
      if (asked < 3) { asked++; const v = third(top.val), opts = [String(v), String(Math.floor(top.val / 3)), String(v + 1)].filter((x, i, a) => a.indexOf(x) === i), o2 = asked % 2 ? opts : [...opts].reverse(); if (opts.length > 1) ask = { ask: { q: `Take ${top.val}. What goes back into the heap?`, options: o2, answer: o2.indexOf(String(v)) } }; }
      score += top.val;
      const it = { id: `m${nid++}`, val: third(top.val) };
      H.push(it);
      t.step({ ...ask, title: `Op ${r}: take ${top.val}`, line: 6, array: H.items.map((x) => x.val), trees: view({ [it.id]: "found", [H.items[0].id]: "compare" }), vars: { score }, message: `Pop ${top.val}: score ${score}. Push ceil(${top.val} / 3) = ${it.val}. The new top is ${H.items[0].val}.` });
    }
    t.step({ title: "Answer", line: 7, array: H.items.map((x) => x.val), trees: view(), vars: { answer: score }, done: "found", message: `${score}. Heapify O(n), then k pops and pushes: O(n + k log n).` });
  },
};

export const approaches = { scan, heap };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i * 3 + 1), k: n }),
  [8, 16, 32, 64],
);
