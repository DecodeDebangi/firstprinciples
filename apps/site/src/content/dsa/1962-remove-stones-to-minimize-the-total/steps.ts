import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { piles: number[]; k: number };
export const example: Input = { piles: [9, 4, 7], k: 3 };
export const fields: InputField[] = [{ key: "piles", label: "piles", kind: "numbers" }, { key: "k", label: "k (moves)", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!raw.piles.length || raw.piles.length > 8 || raw.piles.some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Give 1 to 8 piles of 1 to 99 stones." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 10) return { error: "Use k from 1 to 10." };
  return { input: raw };
}
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

const scan: Approach<Input> = {
  id: "scan", name: "Each move, scan for the largest pile",
  code: `function minStoneSum(piles, k)
    repeat k times
        i ← position of the largest pile
        piles[i] ← piles[i] − floor(piles[i] / 2)
    return the sum of piles
`,
  run({ piles: p0, k }, t) {
    const p = [...p0];
    if (t.record) t.step({ line: 2, array: [...p], vars: { total: sum(p) }, message: "Each move removes half of one pile, rounded down. Halving the biggest pile removes the most, so every move should take the current largest." });
    for (let m = 0; m < k; m++) {
      let i = 0; for (let j = 1; j < p.length; j++) { t.op(); if (p[j] > p[i]) i = j; }
      const r = Math.floor(p[i] / 2); p[i] -= r; t.op();
      if (t.record) t.step({ line: 4, array: [...p], tones: { [i]: "found" }, vars: { move: m + 1, removed: r, total: sum(p) }, message: `Move ${m + 1}: scan for the largest pile, ${p[i] + r}; remove ${r}, leaving ${p[i]}.` });
    }
    if (t.record) t.step({ line: 5, array: [...p], vars: { answer: sum(p) }, done: "found", message: `${sum(p)} stones left. Every move scanned all n piles: O(k · n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "A max-heap of piles",
  code: `function minStoneSum(piles, k)
    heap ← max-heap of piles
    repeat k times
        p ← pop heap
        push p − floor(p / 2) onto heap
    return the sum of heap
`,
  run({ piles: p0, k }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val > b.val, () => t.op());
    H.heapify(p0.map((v, i) => ({ id: `p${i}`, val: v })));
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    let asked = 0;
    if (t.record) t.step({ line: 2, array: [], trees: view(), vars: { total: sum(p0) }, message: "Build a max-heap of the piles in O(n). Each move pops the largest, halves it, and pushes what's left back." });
    for (let m = 0; m < k; m++) {
      const top = H.peek()!;
      const ask = t.record && asked < 1 ? (asked++, { ask: { q: `The largest pile has ${top.val} stones. How many are left after this move?`, options: [...new Set([String(top.val - Math.floor(top.val / 2)), String(Math.floor(top.val / 2)), String(top.val - 1)])], answer: 0 } }) : {};
      const x = H.pop()!; const r = Math.floor(x.val / 2); x.val -= r; H.push(x);
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 5, array: [], trees: view({ [x.id]: "found" }), vars: { move: m + 1, removed: r, total: sum(H.items.map((i) => i.val)) }, message: `Move ${m + 1}: pop ${x.val + r}, remove ${r}, push ${x.val} back.` });
    }
    const total = sum(H.items.map((i) => i.val));
    if (t.record) t.step({ line: 6, array: [], trees: view(), vars: { answer: total }, done: "found", message: `${total} stones left. Building is O(n), each move O(log n): O(n + k log n).` });
  },
};

export const approaches = { scan, heap };
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ piles: Array.from({ length: n }, (_, i) => 1 + (i * 37) % 97), k: n }),
  [8, 16, 32, 64, 128, 256],
);
