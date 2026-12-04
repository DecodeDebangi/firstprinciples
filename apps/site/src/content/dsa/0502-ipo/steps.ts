import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { k: number; w: number; profits: number[]; capital: number[] };
export const example: Input = { k: 2, w: 1, profits: [3, 1, 4, 2], capital: [2, 0, 3, 1] };
export const fields: InputField[] = [{ key: "k", label: "k (projects)", kind: "number" }, { key: "w", label: "w (start capital)", kind: "number" }, { key: "profits", label: "profits", kind: "numbers" }, { key: "capital", label: "capital needed", kind: "numbers" }];
export function prepare(raw: Input): Prepared<Input> {
  const n = raw.profits.length;
  if (!n || n > 8 || raw.capital.length !== n) return { error: "Give 1 to 8 projects: as many profits as capital amounts." };
  if ([...raw.profits, ...raw.capital].some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Use whole numbers from 0 to 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > n) return { error: "Use k from 1 to the number of projects." };
  if (!Number.isInteger(raw.w) || raw.w < 0 || raw.w > 99) return { error: "Use a starting capital from 0 to 99." };
  return { input: raw };
}
const labels = (p: number[], c: number[]) => p.map((x, i) => `+${x} (needs ${c[i]})`);

const scan: Approach<Input> = {
  id: "scan", name: "Each round, scan for the best affordable project",
  code: `function findMaximizedCapital(k, w, profit, cost)
    repeat k times
        best ← the unused project with cost ≤ w
               and the largest profit
        if there is none
            leave this loop
        w ← w + profit[best]; mark best used
    return w
`,
  run({ k, w: w0, profits: P, capital: C }, t) {
    let w = w0; const used = new Set<number>();
    if (t.record) t.step({ line: 2, array: labels(P, C), vars: { w }, message: "You can start a project only if your capital is at least what it needs, and finishing it adds its profit (the capital isn't spent). With k projects allowed, each round take the most profitable project you can afford: more capital now can only open more doors." });
    for (let r = 0; r < k; r++) {
      let best = -1; for (let i = 0; i < P.length; i++) { t.op(); if (!used.has(i) && C[i] <= w && (best < 0 || P[i] > P[best])) best = i; }
      if (best < 0) { if (t.record) t.step({ line: 6, array: labels(P, C), tones: Object.fromEntries([...used].map((i) => [i, "settled" as Tone])), vars: { w }, message: `Nothing left is affordable with ${w}: stop early.` }); break; }
      used.add(best); w += P[best];
      if (t.record) t.step({ line: 7, array: labels(P, C), tones: { ...Object.fromEntries([...used].map((i) => [i, "settled" as Tone])), [best]: "found" }, vars: { round: r + 1, w }, message: `Round ${r + 1}: scan every project; the best affordable one gives +${P[best]}. Capital is now ${w}.` });
    }
    if (t.record) t.step({ line: 8, array: labels(P, C), tones: Object.fromEntries([...used].map((i) => [i, "found" as Tone])), vars: { answer: w }, done: "found", message: `Final capital ${w}. Each round scanned all n projects: O(k · n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Sort by cost; a heap of affordable profits",
  code: `function findMaximizedCapital(k, w, profit, cost)
    order ← projects sorted by cost
    heap ← empty max-heap  // affordable profits
    i ← 0
    repeat k times
        while i < n and cost[order[i]] ≤ w
            push profit[order[i]] onto heap
            i ← i + 1
        if heap is empty
            leave this loop  // nothing affordable
        w ← w + pop heap
    return w
`,
  run({ k, w: w0, profits: P, capital: C }, t) {
    const n = P.length, order = P.map((_, i) => i).sort((a, b) => { t.op(); return C[a] - C[b]; });
    type I = { id: string; val: number; i: number };
    const H = new Heap<I>((a, b) => a.val > b.val, () => t.op());
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    let w = w0, i = 0, asked = 0; const used: number[] = [];
    const tones = () => ({ ...Object.fromEntries(H.items.map((x) => [x.i, "side-a" as Tone])), ...Object.fromEntries(used.map((x) => [x, "settled" as Tone])) });
    if (t.record) t.step({ line: 4, array: labels(P, C), trees: view(), vars: { w }, message: "Capital only grows, so a project that becomes affordable stays affordable. Sort the projects by what they need, and as capital grows, move each newly affordable one into a max-heap of profits. Each round takes the heap's top." });
    for (let r = 0; r < k; r++) {
      const added: number[] = [];
      while (i < n && C[order[i]] <= w) { H.push({ id: `p${order[i]}`, val: P[order[i]], i: order[i] }); added.push(order[i]); i++; }
      if (!H.size) { if (t.record) t.step({ line: 10, array: labels(P, C), tones: tones(), trees: view(), vars: { w }, message: `Nothing is affordable with ${w}: stop early.` }); break; }
      const top = H.peek()!;
      const ask = t.record && asked < 1 && H.size > 1 ? (asked++, { ask: { q: `Affordable profits: ${H.items.map((x) => x.val).join(", ")}. Which project does this round take?`, options: [...new Set([String(top.val), ...H.items.map((x) => String(x.val))])].slice(0, 3).map((x) => `+${x}`), answer: 0 } }) : {};
      const x = H.pop()!; used.push(x.i); w += x.val;
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 11, array: labels(P, C), tones: { ...tones(), [x.i]: "found" }, trees: view(), vars: { round: r + 1, w }, message: `${added.length ? `Now affordable: ${added.map((a) => `+${P[a]}`).join(", ")}. ` : ""}Take the best, +${x.val}. Capital is now ${w}.` });
    }
    if (t.record) t.step({ line: 12, array: labels(P, C), tones: tones(), trees: view(), vars: { answer: w }, done: "found", message: `Final capital ${w}. Sorting, then each project enters the heap once: O(n log n + k log n).` });
  },
};

export const approaches = { scan, heap };
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ k: n, w: 1, profits: Array.from({ length: n }, (_, i) => 1 + (i * 7) % 10), capital: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64, 128, 256],
);
