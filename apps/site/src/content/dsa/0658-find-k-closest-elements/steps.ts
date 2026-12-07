import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { arr: number[]; k: number; x: number };
export const example: Input = { arr: [1, 3, 4, 7, 9, 12, 15], k: 3, x: 8 };
export const fields: InputField[] = [
  { key: "arr", label: "arr (sorted)", kind: "numbers" },
  { key: "k", label: "k", kind: "number" },
  { key: "x", label: "x", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.arr.length) return { error: "Give at least one number." };
  if (raw.arr.length > 10) return { error: "Use at most 10 numbers so it fits." };
  if (raw.arr.some((v, i) => i > 0 && raw.arr[i - 1] > v)) return { error: "arr must be sorted, smallest first." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.arr.length) return { error: `k must be from 1 to ${raw.arr.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));

const heap: Approach<Input> = {
  id: "heap",
  name: "Max-heap of the k closest",
  code: `function findClosestElements(arr, k, x)
    heap ← max-heap by (|a - x|, a)  // farthest up
    for each a in arr
        heap.push(a)
        if size of heap > k
            heap.popMax()
    return the heap's values, sorted
`,
  run({ arr, k, x }, t) {
    type I = { id: string; val: number; d: number };
    const H = new Heap<I>((p, q) => p.d > q.d || (p.d === q.d && p.val > q.val), () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((y) => [y.id, `d${y.d}`])), label: `the ${k} closest so far (farthest on top)` }];
    t.step({ title: "Start", line: 2, array: [...arr], trees: view(), vars: { x, k }, message: `Keep the ${k} closest numbers to ${x} in a max-heap by distance (ties: the larger number counts as farther). Its top is the first to drop.` });
    arr.forEach((a, i) => {
      const it = { id: `n${i}`, val: a, d: Math.abs(a - x) };
      H.push(it);
      const gone = H.size > k ? H.pop() : undefined;
      t.step({ title: `Add ${a}`, line: gone ? 6 : 4, array: [...arr], tones: { [i]: gone?.id === it.id ? "discard" : "active" }, trees: view(H.items.includes(it) ? { [it.id]: "found" } : {}), vars: { distance: it.d },
        message: `${a} is ${it.d} from ${x}.${gone ? ` Pop the farthest kept: ${gone.val} (${gone.d})${gone.id === it.id ? ", the new one itself" : ""}.` : ""}` });
    });
    const out = H.items.map((y) => y.val).sort((p, q) => p - q);
    t.op(Math.ceil(k * Math.log2(Math.max(2, k))));
    t.step({ title: "Answer", line: 7, array: [...arr], tones: Object.fromEntries(arr.map((v, i) => [i, (H.items.some((y) => y.id === `n${i}`) ? "found" : "discard") as Tone])), trees: view(), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. O(n log k): it never uses the fact that arr is sorted.` });
  },
};

const search: Approach<Input> = {
  id: "search",
  name: "Binary search the window's start",
  code: `function findClosestElements(arr, k, x)
    lo ← 0, hi ← n - k  // possible window starts
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if x - arr[mid] > arr[mid + k] - x
            lo ← mid + 1  // arr[mid] is worse
        else
            hi ← mid
    return arr[lo..lo + k - 1]
`,
  run({ arr, k, x }, t) {
    const n = arr.length;
    let lo = 0, hi = n - k, asked = 0;
    t.step({ title: "Start", line: 2, array: [...arr], range: [lo, hi + k - 1], pointers: { lo, hi }, vars: { lo, hi }, message: `The answer is ${k} neighbours in the sorted array: a window. Binary search its start among 0..${n - k} by comparing the two ends of a window one place too long.` });
    while (lo < hi) {
      t.op();
      const mid = (lo + hi) >> 1, dl = x - arr[mid], dr = arr[mid + k] - x, right = dl > dr;
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = ["Start after mid", "Start at mid or before"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Window ${arr.slice(mid, mid + k + 1).join(", ")}: drop ${arr[mid]} (gap ${dl}) or ${arr[mid + k]} (gap ${dr})?`, options: o2, answer: o2.indexOf(opts[right ? 0 : 1]) } }; }
      const tones = { ...span(mid, mid + k, "compare"), [right ? mid : mid + k]: "miss" as Tone };
      if (right) lo = mid + 1; else hi = mid;
      t.step({ ...ask, title: `mid ${mid}`, line: right ? 6 : 8, array: [...arr], tones, range: [lo, hi + k - 1], pointers: { lo, hi, mid }, badge: { at: mid, text: `${dl} vs ${dr}` }, vars: { lo, hi, mid },
        message: right ? `${x} - ${arr[mid]} = ${dl} > ${arr[mid + k]} - ${x} = ${dr}: ${arr[mid]} is farther, so the window starts after ${mid}. lo = ${lo}.` : `${dl} ≤ ${dr}: ${arr[mid + k]} is no closer (ties keep the smaller), so the window starts at ${mid} or earlier. hi = ${hi}.` });
    }
    const out = arr.slice(lo, lo + k);
    t.op(k);
    t.step({ title: "Answer", line: 9, array: [...arr], tones: span(lo, lo + k - 1, "found"), range: [lo, lo + k - 1], vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. O(log(n - k)) to search plus O(k) to copy.` });
  },
};

export const approaches = { heap, search };

export const growth = measureGrowth(
  [{ approach: heap, slot: 1 }, { approach: search, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => i * 2), k: 4, x: n }),
  [8, 16, 32, 64],
);
