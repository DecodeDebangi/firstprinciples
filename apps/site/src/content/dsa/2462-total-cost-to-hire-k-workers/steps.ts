import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { costs: number[]; k: number; candidates: number };
export const example: Input = { costs: [10, 2, 7, 4, 9, 3, 8, 6], k: 3, candidates: 2 };
export const fields: InputField[] = [{ key: "costs", label: "costs", kind: "numbers" }, { key: "k", label: "k (hires)", kind: "number" }, { key: "candidates", label: "candidates", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!raw.costs.length || raw.costs.length > 12 || raw.costs.some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Give 1 to 12 costs from 1 to 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.costs.length) return { error: "Use k from 1 to the number of workers." };
  if (!Number.isInteger(raw.candidates) || raw.candidates < 1 || raw.candidates > raw.costs.length) return { error: "Use candidates from 1 to the number of workers." };
  return { input: raw };
}

const scan: Approach<Input> = {
  id: "scan", name: "Each session, scan both ends",
  code: `function totalCost(costs, k, candidates)
    total ← 0
    repeat k times
        pool ← candidates from each end, still left
        cheapest ← pool's lowest cost (lower index)
        total ← total + its cost; remove it
    return total
`,
  run({ costs, k, candidates: c }, t) {
    const left = costs.map((x, i) => ({ x, i }));
    let total = 0; const hired: number[] = [];
    if (t.record) t.step({ line: 2, array: costs, vars: { total }, message: `${k} hiring sessions. In each, only the first ${c} and the last ${c} workers still available are candidates (all of them, if that covers everyone). Hire the cheapest, the lower position on a tie.` });
    for (let s = 0; s < k; s++) {
      const pool = left.length <= 2 * c ? left : [...left.slice(0, c), ...left.slice(-c)];
      let b = pool[0]; for (const p of pool) { t.op(); if (p.x < b.x || (p.x === b.x && p.i < b.i)) b = p; }
      total += b.x; hired.push(b.i); left.splice(left.indexOf(b), 1);
      if (t.record) t.step({ line: 6, array: costs, tones: { ...Object.fromEntries(pool.map((p) => [p.i, "compare" as Tone])), ...Object.fromEntries(hired.map((i) => [i, "settled" as Tone])), [b.i]: "found" }, vars: { session: s + 1, hired: `${b.x} (position ${b.i})`, total }, message: `Session ${s + 1}: scan the ${pool.length} candidates; hire position ${b.i} for ${b.x}.` });
    }
    if (t.record) t.step({ line: 7, array: costs, tones: Object.fromEntries(hired.map((i) => [i, "found" as Tone])), vars: { answer: total }, done: "found", message: `Total ${total}. Every session scanned up to 2 · candidates workers: O(k · candidates).` });
  },
};

const heaps: Approach<Input> = {
  id: "heaps", name: "Two heaps, one for each end",
  code: `function totalCost(costs, k, candidates)
    lo, hi ← 0, length(costs) − 1
    left, right ← empty min-heaps
    total ← 0
    repeat k times
        while size(left) < candidates and lo ≤ hi
            push costs[lo] onto left; lo ← lo + 1
        while size(right) < candidates and lo ≤ hi
            push costs[hi] onto right; hi ← hi − 1
        if right is empty or (left not empty
                and top(left) ≤ top(right))
            total ← total + pop left
        else
            total ← total + pop right
    return total
`,
  run({ costs, k, candidates: c }, t) {
    type I = { id: string; val: number; i: number };
    const by = (a: I, b: I) => a.val < b.val || (a.val === b.val && a.i < b.i);
    const L = new Heap<I>(by, () => t.op()), R = new Heap<I>(by, () => t.op());
    let lo = 0, hi = costs.length - 1, total = 0, asked = 0; const hired: number[] = [];
    const view = (): TreeData[] => [{ label: "left", ...heapTree(L.items) }, { label: "right", ...heapTree(R.items) }];
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(L.items.map((x) => [x.i, "side-a" as Tone])), ...Object.fromEntries(R.items.map((x) => [x.i, "side-b" as Tone])), ...Object.fromEntries(hired.map((i) => [i, "settled" as Tone])), ...extra });
    if (t.record) t.step({ line: 4, array: costs, trees: view(), vars: { total }, message: `Keep the candidates from the front in one min-heap and those from the back in another. Each session compares the two tops, hires the cheaper (the front one on a tie, since its position is lower), and refills that side from the middle.` });
    for (let s = 0; s < k; s++) {
      while (L.size < c && lo <= hi) { L.push({ id: `w${lo}`, val: costs[lo], i: lo }); lo++; }
      while (R.size < c && lo <= hi) { R.push({ id: `w${hi}`, val: costs[hi], i: hi }); hi--; }
      const fromL = !R.size || (L.size > 0 && L.peek()!.val <= R.peek()!.val);
      const ask = t.record && asked < 2 && L.size && R.size ? (asked++, { ask: { q: `The front's cheapest is ${L.peek()!.val} and the back's is ${R.peek()!.val}. Who is hired?`, options: [`${fromL ? L.peek()!.val : R.peek()!.val}, from the ${fromL ? "front" : "back"}`, `${fromL ? R.peek()!.val : L.peek()!.val}, from the ${fromL ? "back" : "front"}`].filter((x, i, a) => a.indexOf(x) === i), answer: 0 } }) : {};
      const x = (fromL ? L : R).pop()!; total += x.val; hired.push(x.i);
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: fromL ? 12 : 14, array: costs, tones: tones({ [x.i]: "found" }), trees: view(), vars: { session: s + 1, hired: `${x.val} (position ${x.i})`, total }, message: `Session ${s + 1}: hire ${x.val} from the ${fromL ? "front" : "back"} (position ${x.i}). Its side will refill from the middle.` });
    }
    if (t.record) t.step({ line: 15, array: costs, tones: tones(), trees: view(), vars: { answer: total }, done: "found", message: `Total ${total}. Each worker enters a heap at most once: O((k + candidates) · log candidates).` });
  },
};

export const approaches = { scan, heaps };
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heaps, slot: 3 }],
  (n) => ({ costs: Array.from({ length: 4 * n }, (_, i) => 1 + ((i * 37) % 97)), k: n, candidates: n }),
  [4, 8, 16, 32, 64],
);
