import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { matrix: string; k: number };
export const example: Input = { matrix: "2 4 9, 3 8 10, 7 11 14", k: 5 };
export const fields: InputField[] = [{ key: "matrix", label: "matrix (rows)", kind: "raw" }, { key: "k", label: "k", kind: "number" }];
export const parseM = (s: string) => s.split(/[,;\n]+/).map((r) => r.trim().split(/\s+/).filter(Boolean).map(Number)).filter((r) => r.length);
export function prepare(raw: Input): Prepared<Input> {
  const m = parseM(raw.matrix), n = m.length;
  if (n < 1 || n > 5 || m.some((r) => r.length !== n)) return { error: "Give a square matrix of 1 to 5 rows, like: 2 4 9, 3 8 10, 7 11 14." };
  if (m.flat().some((x) => !Number.isInteger(x))) return { error: "Use whole numbers." };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if ((c && m[r][c - 1] > m[r][c]) || (r && m[r - 1][c] > m[r][c])) return { error: "Every row and every column must be in increasing order (repeats allowed)." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > n * n) return { error: `Use k from 1 to ${n * n}.` };
  return { input: raw };
}
const grid = (m: number[][], tones: Record<string, Tone> = {}) => ({ title: "matrix", rows: m, tones });

const sortAll: Approach<Input> = {
  id: "sort", name: "Put every value in one list and sort it",
  code: `function kthSmallest(matrix, k)
    all ← every value in matrix
    sort all
    return all[k − 1]
`,
  run({ matrix, k }, t) {
    const m = parseM(matrix), all = m.flat(); t.op(all.length);
    if (t.record) t.step({ line: 2, array: all, grid: grid(m), vars: { k }, message: "Ignore the matrix's order: copy out all n² values and sort them." });
    const s = [...all].sort((a, b) => { t.op(); return a - b; });
    if (t.record) t.step({ line: 4, array: s, tones: { [k - 1]: "found" }, grid: grid(m), vars: { answer: s[k - 1] }, done: "found", message: `Position ${k} of the sorted list: ${s[k - 1]}. Sorting n² values costs O(n² log n), and it uses none of the order the rows already have.` });
  },
};

const heads: Approach<Input> = {
  id: "heap", name: "A heap of row heads, popped k − 1 times",
  code: `function kthSmallest(matrix, k)
    heap ← empty min-heap
    for each row r  // start with the row heads
        push (matrix[r][0], r, 0) onto heap
    repeat k − 1 times
        (v, r, c) ← pop heap
        if c + 1 < n
            push (matrix[r][c + 1], r, c + 1)
    return the value on top of heap
`,
  run({ matrix, k }, t) {
    const m = parseM(matrix), n = m.length;
    type I = { id: string; val: number; r: number; c: number };
    const H = new Heap<I>((p, q) => p.val < q.val || (p.val === q.val && p.r < q.r), () => t.op());
    const done: string[] = [];
    const tones = () => ({ ...Object.fromEntries(done.map((x) => [x, "settled" as Tone])), ...Object.fromEntries(H.items.map((i) => [`${i.r},${i.c}`, "side-a" as Tone])) });
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    for (let r = 0; r < n; r++) H.push({ id: `m${r}-0`, val: m[r][0], r, c: 0 });
    let asked = 0;
    if (t.record) t.step({ line: 4, array: [], grid: grid(m, tones()), trees: view(), vars: { k }, message: "Each row is a sorted list, so this is merging n sorted lists. Start a min-heap with each row's first value. The smallest value left is always on top; after taking it, its row's next value joins." });
    for (let s = 1; s < k; s++) {
      const x = H.pop()!; done.push(`${x.r},${x.c}`);
      const nxt = x.c + 1 < n ? { id: `m${x.r}-${x.c + 1}`, val: m[x.r][x.c + 1], r: x.r, c: x.c + 1 } : null;
      const ask = t.record && asked < 2 && nxt ? (asked++, { ask: { q: `${x.val} was popped (row ${x.r}). Which value joins the heap?`, options: [...new Set([String(nxt.val), ...(x.r + 1 < n ? [String(m[x.r + 1][x.c])] : []), String(m[x.r][0])])].slice(0, 3), answer: 0 } }) : {};
      if (nxt) H.push(nxt);
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: nxt ? 8 : 6, array: [], grid: grid(m, { ...tones(), [`${x.r},${x.c}`]: "active" }), trees: view(nxt ? { [nxt.id]: "found" } : {}), vars: { popped: x.val, "popped so far": s },
        message: `Pop ${x.val}, the ${s}${s === 1 ? "st" : s === 2 ? "nd" : s === 3 ? "rd" : "th"} smallest. ${nxt ? `Its row's next value, ${nxt.val}, joins the heap.` : "Its row is used up."}` });
    }
    const top = H.peek()!;
    if (t.record) t.step({ line: 9, array: [], grid: grid(m, { ...tones(), [`${top.r},${top.c}`]: "found" }), trees: view({ [top.id]: "found" }), vars: { answer: top.val }, done: "found", message: `After ${k - 1} pops, the top of the heap, ${top.val}, is the ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"} smallest. The heap holds at most n items: O(n + k log n).` });
  },
};

export const approaches = { sort: sortAll, heap: heads };
/** An n × n matrix with k = n. */
export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heads, slot: 3 }],
  (n) => ({ matrix: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r + 2 * c).join(" ")).join(", "), k: n }),
  [4, 8, 16, 32, 64],
);
