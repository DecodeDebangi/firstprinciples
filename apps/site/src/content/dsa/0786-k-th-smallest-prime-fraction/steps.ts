import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { arr: number[]; k: number };
export const example: Input = { arr: [1, 2, 3, 5, 7], k: 5 };
export const fields: InputField[] = [
  { key: "arr", label: "arr (1, then primes, sorted)", kind: "numbers" },
  { key: "k", label: "k", kind: "number" },
];

const isPrime = (x: number) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.arr, n = a.length;
  if (n < 2 || n > 7) return { error: "Give 2 to 7 numbers so the heap fits." };
  if (a[0] !== 1 || a.slice(1).some((x) => !Number.isInteger(x) || !isPrime(x))) return { error: "Start with 1, then use only primes (2, 3, 5, 7, 11, …)." };
  if (a.some((x, i) => i && x <= a[i - 1])) return { error: "Sort the numbers from smallest to largest, with no repeats." };
  const total = (n * (n - 1)) / 2;
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > total) return { error: `k must be from 1 to ${total}, the number of fractions.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type Fr = { i: number; j: number };

const sortAll: Approach<Input> = {
  id: "sort",
  name: "List every fraction and sort",
  code: `function kthSmallestPrimeFraction(arr, k)
    fractions ← empty list
    for i ← 0 to n - 1
        for j ← i + 1 to n - 1
            add arr[i] / arr[j] to fractions
    sort fractions from smallest to largest
    return fractions[k - 1]
`,
  run({ arr, k }, t) {
    const n = arr.length, fs: Fr[] = [];
    const show = (f: Fr) => `${arr[f.i]}/${arr[f.j]}`;
    t.step({ title: "Start", line: 2, array: [...arr], vars: { k }, message: `Every pair i < j makes a fraction arr[i] / arr[j]. List them all, sort, and pick the ${k}th.` });
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) { fs.push({ i, j }); t.op(); }
      if (i < n - 1) t.step({ title: `Over ${arr[i]}`, line: 5, array: fs.map(show), tones: Object.fromEntries(fs.map((_, x) => [x, x >= fs.length - (n - 1 - i) ? "found" : "visited"])), vars: { fractions: fs.length },
        message: `${arr[i]} over each bigger number: ${fs.slice(-(n - 1 - i)).map(show).join(", ")}. ${fs.length} fractions so far.` });
    }
    fs.sort((x, y) => { t.op(); return arr[x.i] * arr[y.j] - arr[y.i] * arr[x.j]; });
    t.step({ title: "Sort", line: 6, array: fs.map(show), labels: fs.map((_, x) => `#${x + 1}`), vars: { fractions: fs.length }, message: `Sorted, comparing a/b < c/d as a·d < c·b so no decimals are needed.` });
    const f = fs[k - 1];
    t.step({ title: "Answer", line: 7, array: fs.map(show), labels: fs.map((_, x) => `#${x + 1}`), tones: { [k - 1]: "found" }, vars: { answer: JSON.stringify([arr[f.i], arr[f.j]]) }, done: "found", message: `The ${k}th smallest is ${show(f)}. But all n² / 2 fractions were built and sorted: O(n² log n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap, one row per denominator",
  code: `function kthSmallestPrimeFraction(arr, k)
    heap ← empty min-heap of fractions
    for j ← 1 to n - 1
        heap.push(arr[0] / arr[j])  // row j starts
    repeat k - 1 times
        arr[i] / arr[j] ← heap.popMin()
        if i + 1 < j
            heap.push(arr[i + 1] / arr[j])
    return heap.top()
`,
  run({ arr, k }, t) {
    const n = arr.length;
    type I = { id: string; val: string; i: number; j: number };
    const mk = (i: number, j: number): I => ({ id: `${i}-${j}`, val: `${arr[i]}/${arr[j]}`, i, j });
    const H = new Heap<I>((x, y) => arr[x.i] * arr[y.j] < arr[y.i] * arr[x.j], () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: "min-heap of fractions" }];
    for (let j = 1; j < n; j++) H.push(mk(0, j));
    t.step({ title: "Seed", line: 4, array: [...arr], trees: view(), vars: { k }, message: `For each denominator arr[j], the smallest fraction is 1/arr[j]. Put those ${n - 1} in a min-heap: the overall smallest is on top.` });
    let asked = 0;
    for (let r = 1; r < k; r++) {
      const top = H.pop()!;
      let next: I | null = null;
      if (top.i + 1 < top.j) { next = mk(top.i + 1, top.j); H.push(next); }
      let ask: Ask = {};
      if (asked < 3 && r > 1) { asked++; const right = next ? next.val : "Nothing", wrong = next ? "Nothing" : `${arr[top.i + 1]}/${arr[top.j]}`; const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${top.val} is popped. What goes into the heap in its place?`, options: o2, answer: o2.indexOf(right) } }; }
      t.step({ ...ask, title: `Pop ${r}: ${top.val}`, line: next ? 8 : 6, array: [...arr], tones: { [top.i]: "compare", [top.j]: "found" }, trees: view(next ? { [next.id]: "found" } : {}), vars: { popped: r },
        message: `${top.val} is smallest number ${r}. ${next ? `The next fraction over ${arr[top.j]} is ${next.val}: push it.` : `Its numerator can't grow past the denominator, so nothing replaces it.`}` });
    }
    const f = H.peek()!;
    t.step({ title: "Answer", line: 9, array: [...arr], tones: { [f.i]: "compare", [f.j]: "found" }, trees: view({ [f.id]: "found" }), vars: { answer: JSON.stringify([arr[f.i], arr[f.j]]) }, done: "found", message: `After ${k - 1} pops, the top is the ${k}th smallest: ${f.val}. The heap never held more than ${n - 1} fractions: O(n + k log n).` });
  },
};

export const approaches = { sort: sortAll, heap };

const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199, 211, 223, 227, 229, 233, 239, 241, 251, 257, 263, 269, 271, 277, 281, 283, 293, 307, 311];
export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ arr: [1, ...primes.slice(0, n - 1)], k: n }),
  [8, 16, 32, 64],
);
