import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums1: number[]; nums2: number[]; k: number };
export const example: Input = { nums1: [1, 4, 6], nums2: [2, 3, 8], k: 4 };
export const fields: InputField[] = [{ key: "nums1", label: "nums1 (sorted)", kind: "numbers" }, { key: "nums2", label: "nums2 (sorted)", kind: "numbers" }, { key: "k", label: "k", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  for (const a of [raw.nums1, raw.nums2]) {
    if (!a.length || a.length > 5) return { error: "Give 1 to 5 numbers in each list." };
    if (a.some((x, i) => !Number.isInteger(x) || (i && a[i - 1] > x))) return { error: "Each list must be whole numbers in increasing order." };
  }
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.nums1.length * raw.nums2.length) return { error: `Use k from 1 to ${raw.nums1.length * raw.nums2.length}.` };
  return { input: raw };
}
const sums = (a: number[], b: number[], tones: Record<string, Tone> = {}) => ({ title: "sums: row from nums1, column from nums2", rows: a.map((x) => b.map((y) => x + y)), rowLabels: a, colLabels: b, tones });
const pairsText = (p: [number, number][]) => p.map(([x, y]) => `[${x},${y}]`).join(" ");

const all: Approach<Input> = {
  id: "all", name: "Make every pair and sort by sum",
  code: `function kSmallestPairs(nums1, nums2, k)
    pairs ← every (a, b) with a in nums1, b in nums2
    sort pairs by a + b
    return the first k of pairs
`,
  run({ nums1, nums2, k }, t) {
    const p: [number, number][] = []; for (const a of nums1) for (const b of nums2) { t.op(); p.push([a, b]); }
    if (t.record) t.step({ line: 2, array: [], grid: sums(nums1, nums2), vars: { pairs: p.length }, message: `Make all ${p.length} pairs and sort them by their sum.` });
    p.sort((x, y) => { t.op(); return x[0] + x[1] - (y[0] + y[1]); });
    const out = p.slice(0, k);
    const idx = (x: number, y: number) => `${nums1.indexOf(x)},${nums2.indexOf(y)}`;
    if (t.record) t.step({ line: 4, array: [], grid: sums(nums1, nums2, Object.fromEntries(out.map(([x, y]) => [idx(x, y), "found" as Tone]))), vars: { out: pairsText(out) }, done: "found", message: `The first ${k}: ${pairsText(out)}. Making and sorting m · n pairs costs O(m · n · log(m · n)), even when k is tiny.` });
  },
};

const frontier: Approach<Input> = {
  id: "heap", name: "Grow a frontier of candidates with a heap",
  code: `function kSmallestPairs(nums1, nums2, k)
    heap ← empty min-heap
    for i from 0 to min(k, m) − 1
        push (nums1[i] + nums2[0], i, 0) onto heap
    out ← []
    while length(out) < k
        (s, i, j) ← pop heap
        out.push((nums1[i], nums2[j]))
        if j + 1 < n
            push (nums1[i] + nums2[j + 1], i, j + 1)
    return out
`,
  run({ nums1, nums2, k }, t) {
    type I = { id: string; val: number; i: number; j: number };
    const H = new Heap<I>((p, q) => p.val < q.val || (p.val === q.val && p.i < q.i), () => t.op());
    const out: [number, number][] = [], taken: string[] = [];
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    const tones = (extra: Record<string, Tone> = {}) => ({ ...Object.fromEntries(taken.map((x) => [x, "settled" as Tone])), ...Object.fromEntries(H.items.map((x) => [`${x.i},${x.j}`, "side-a" as Tone])), ...extra });
    for (let i = 0; i < Math.min(k, nums1.length); i++) H.push({ id: `p${i}-0`, val: nums1[i] + nums2[0], i, j: 0 });
    let asked = 0;
    if (t.record) t.step({ line: 4, array: [], grid: sums(nums1, nums2, tones()), trees: view(), vars: { k }, message: "In the table of sums, every row and every column increases. So the smallest sum not yet taken is always just right of something taken, or at the start of a row. Start a heap with the first column, and after taking a pair, add the pair to its right." });
    while (out.length < k) {
      const x = H.pop()!; out.push([nums1[x.i], nums2[x.j]]); taken.push(`${x.i},${x.j}`);
      const nxt = x.j + 1 < nums2.length ? { id: `p${x.i}-${x.j + 1}`, val: nums1[x.i] + nums2[x.j + 1], i: x.i, j: x.j + 1 } : null;
      const ask = t.record && asked < 2 && nxt ? (asked++, { ask: { q: `[${nums1[x.i]},${nums2[x.j]}] (sum ${x.val}) was taken. Which pair becomes a candidate?`, options: [...new Set([`[${nums1[x.i]},${nums2[x.j + 1]}]`, ...(x.i + 1 < nums1.length ? [`[${nums1[x.i + 1]},${nums2[x.j]}]`] : []), `[${nums1[0]},${nums2[nums2.length - 1]}]`])].slice(0, 3), answer: 0 } }) : {};
      if (nxt) H.push(nxt);
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: nxt ? 10 : 8, array: [], grid: sums(nums1, nums2, tones({ [`${x.i},${x.j}`]: "found" })), trees: view(nxt ? { [nxt.id]: "found" } : {}), vars: { out: pairsText(out) },
        message: `Take [${nums1[x.i]},${nums2[x.j]}] (sum ${x.val}).${nxt ? ` The pair to its right, [${nums1[x.i]},${nums2[x.j + 1]}] (sum ${nxt.val}), becomes a candidate.` : " Its row is used up."}` });
    }
    if (t.record) t.step({ line: 11, array: [], grid: sums(nums1, nums2, tones()), trees: view(), vars: { out: pairsText(out) }, done: "found", message: `${pairsText(out)}. The heap never holds more than min(k, m) candidates: O(k log k), whatever the lists' lengths.` });
  },
};

export const approaches = { all, heap: frontier };
/** Two lists of n and k = n. */
export const growth = measureGrowth(
  [{ approach: all, slot: 1 }, { approach: frontier, slot: 3 }],
  (n) => ({ nums1: Array.from({ length: n }, (_, i) => 2 * i), nums2: Array.from({ length: n }, (_, i) => 3 * i), k: n }),
  [4, 8, 16, 32, 64],
);
