import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { lists: string };
export const example: Input = { lists: "3 10 15, 2 7 14, 5 9 20" };
export const fields: InputField[] = [{ key: "lists", label: "sorted lists", kind: "raw" }];
export const parseL = (s: string) => s.split(/[,;\n]+/).map((r) => r.trim().split(/\s+/).filter(Boolean).map(Number)).filter((r) => r.length);
export function prepare(raw: Input): Prepared<Input> {
  const L = parseL(raw.lists);
  if (L.length < 1 || L.length > 4) return { error: "Give 1 to 4 lists separated by commas, numbers by spaces." };
  if (L.some((r) => r.length > 5 || r.some((x, i) => !Number.isInteger(x) || Math.abs(x) > 99 || (i && r[i - 1] > x)))) return { error: "Each list: up to 5 whole numbers in increasing order." };
  return { input: raw };
}
const grid = (L: number[][], tones: Record<string, Tone> = {}) => ({ title: "lists", rows: L, rowLabels: L.map((_, k) => `list ${k}`), tones });

const merged: Approach<Input> = {
  id: "window", name: "Merge everything, then slide a window",
  code: `function smallestRange(lists)
    all ← every (value, list) pair, sorted by value
    best ← none
    lo ← 0
    for hi from 0 to length(all) − 1
        add all[hi]'s list to the window counts
        while every list is in the window
            cand ← [all[lo], all[hi]]
            best ← cand if it's tighter than best
            drop all[lo]; lo ← lo + 1
    return best
`,
  run({ lists }, t) {
    const L = parseL(lists), k = L.length;
    const all = L.flatMap((r, li) => r.map((v) => ({ v, li }))).sort((a, b) => { t.op(); return a.v - b.v || a.li - b.li; });
    const cnt = Array(k).fill(0); let have = 0, lo = 0, best: [number, number] | null = null;
    if (t.record) t.step({ line: 2, array: all.map((x) => `${x.v}·${x.li}`), grid: grid(L), vars: {}, message: "Merge all the numbers into one sorted list, remembering which list each came from. A range that covers every list is a window of that merged list holding at least one value from each, so slide a window over it." });
    for (let hi = 0; hi < all.length; hi++) {
      t.op(); if (cnt[all[hi].li]++ === 0) have++;
      while (have === k) {
        t.op();
        const cand: [number, number] = [all[lo].v, all[hi].v];
        if (!best || cand[1] - cand[0] < best[1] - best[0] || (cand[1] - cand[0] === best[1] - best[0] && cand[0] < best[0])) best = cand;
        if (--cnt[all[lo].li] === 0) have--; lo++;
      }
      if (t.record && have === k - 1 && best) t.step({ title: `Window to ${all[hi].v}`, line: 9, array: all.map((x) => `${x.v}·${x.li}`), range: [Math.max(0, lo - 1), hi], vars: { best: `[${best[0]}, ${best[1]}]` }, message: `Up to ${all[hi].v}, the window covers every list; shrinking from the left, the tightest is [${best[0]}, ${best[1]}] so far.` });
    }
    if (t.record) t.step({ line: 11, array: all.map((x) => `${x.v}·${x.li}`), vars: { answer: `[${best![0]}, ${best![1]}]` }, done: "found", message: `[${best![0]}, ${best![1]}]. Sorting all N values dominates: O(N log N).` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "A heap of one value per list, tracking the max",
  code: `function smallestRange(lists)
    heap ← min-heap of (lists[j][0], j, 0), all j
    hi ← the largest of those first values
    best ← none
    loop
        (lo, j, i) ← pop heap  // the smallest
        best ← the smaller of best, (lo, hi)
        if i + 1 = length(lists[j])
            return best  // list j has nothing left
        x ← lists[j][i + 1]
        push (x, j, i + 1) onto heap
        hi ← max(hi, x)
`,
  run({ lists }, t) {
    const L = parseL(lists);
    type I = { id: string; val: number; j: number; i: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.j < b.j), () => t.op());
    L.forEach((r, j) => H.push({ id: `c${j}-0`, val: r[0], j, i: 0 }));
    let hi = Math.max(...L.map((r) => r[0])), best: [number, number] | null = null, asked = 0;
    const cur = () => Object.fromEntries(H.items.map((x) => [`${x.j},${x.i}`, "found" as Tone]));
    const view = (): TreeData[] => [{ ...heapTree(H.items) }];
    if (t.record) t.step({ line: 3, array: [], grid: grid(L, cur()), trees: view(), vars: { hi }, message: "Hold one value from each list: the range from the smallest held to the largest held covers every list. To find a tighter one, the only move that can help is to replace the smallest held value with the next one from its list. A min-heap gives the smallest, and a variable tracks the largest." });
    for (;;) {
      const top = H.peek()!;
      const lo = top.val;
      if (!best || hi - lo < best[1] - best[0] || (hi - lo === best[1] - best[0] && lo < best[0])) best = [lo, hi];
      const x = H.pop()!;
      if (x.i + 1 === L[x.j].length) { if (t.record) t.step({ line: 9, array: [], grid: grid(L, { ...cur(), [`${x.j},${x.i}`]: "miss" }), trees: view(), vars: { best: `[${best[0]}, ${best[1]}]` }, done: "found", message: `Held values span [${lo}, ${hi}]. The smallest, ${lo}, is the last of list ${x.j}: nothing can replace it, so no tighter range exists. Answer [${best[0]}, ${best[1]}]. Every value enters the heap once: O(N log k).` }); return; }
      const nx = L[x.j][x.i + 1]; H.push({ id: `c${x.j}-${x.i + 1}`, val: nx, j: x.j, i: x.i + 1 }); const oldHi = hi; hi = Math.max(hi, nx);
      const ask = t.record && asked < 1 ? (asked++, { ask: { q: `The held values span [${lo}, ${oldHi}]. Which value should be replaced to look for a tighter range?`, options: [...new Set([`${lo}, the smallest`, `${oldHi}, the largest`])], answer: 0 } }) : {};
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 12, array: [], grid: grid(L, cur()), trees: view(), vars: { range: `[${lo}, ${oldHi}]`, best: `[${best[0]}, ${best[1]}]`, hi }, message: `Held values span [${lo}, ${oldHi}]${best[0] === lo && best[1] === oldHi ? ", the best so far" : ""}. Replace the smallest, ${lo}, with the next from list ${x.j}: ${nx}.${nx > oldHi ? ` The largest held is now ${nx}.` : ""}` });
    }
  },
};

export const approaches = { window: merged, heap };
export const growth = measureGrowth(
  [{ approach: merged, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ lists: Array.from({ length: 3 }, (_, j) => Array.from({ length: n }, (_, i) => i * 3 + j).join(" ")).join(", ") }),
  [8, 16, 32, 64, 128, 256],
);
