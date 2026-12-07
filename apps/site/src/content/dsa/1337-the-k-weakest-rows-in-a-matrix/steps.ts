import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";
import { parseGrid, gridText, gridError, key } from "../../concepts/35-grids/steps";

export type Input = { grid: string; k: number };
export const example: Input = { grid: "1 1 1 0 / 1 0 0 0 / 1 1 0 0 / 1 1 1 1 / 1 0 0 0", k: 3 };
export const fields: InputField[] = [
  { key: "grid", label: "rows of 1s then 0s (split by /)", kind: "raw" },
  { key: "k", label: "k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 6, 6);
  if (e) return { error: e };
  if (g.some((r) => r.some((x) => x !== 0 && x !== 1))) return { error: "Use only 1s and 0s." };
  if (g.some((r) => r.some((x, i) => i > 0 && x === 1 && r[i - 1] === 0))) return { error: "In each row, all 1s must come before all 0s." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > g.length) return { error: `k must be from 1 to ${g.length}.` };
  return { input: { grid: gridText(g), k: raw.k } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
function board(g: number[][], tones: Record<string, Tone> = {}) { return { rows: g.map((r) => r.map(String)), tones, labels: true }; }
const rowTones = (g: number[][], r: number, upto: number, tn: Tone) => Object.fromEntries(Array.from({ length: upto }, (_, c) => [key(r, c), tn]));

const sortAll: Approach<Input> = {
  id: "sort",
  name: "Count every row, then sort",
  code: `function kWeakestRows(mat, k)
    rows ← []
    for each index r, row in mat
        rows.push((count of 1s in row, r))
    sort rows  // by count, then by index
    return the indexes of the first k
`,
  run({ grid, k }, t) {
    const g = parseGrid(grid), m = g.length;
    const rows: [number, number][] = [];
    t.step({ title: "Start", line: 2, array: [], board: board(g), vars: { k }, message: "A row's strength is its number of 1s (soldiers). Count every row, sort by (strength, index), and take the first k." });
    g.forEach((row, r) => {
      let c = 0;
      for (const x of row) { t.op(); if (x === 1) c++; }
      rows.push([c, r]);
      t.step({ title: `Row ${r}: ${c}`, line: 4, array: [], board: board(g, rowTones(g, r, row.length, "compare")), vars: { row: r, ones: c }, message: `Walk row ${r} cell by cell: ${c} one${c === 1 ? "" : "s"}.` });
    });
    rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    t.op(Math.ceil(m * Math.log2(Math.max(2, m))));
    const ans = rows.slice(0, k).map((x) => x[1]);
    t.step({ title: "Sort", line: 6, array: rows.map(([c, r]) => `${r}:${c}`), tones: Object.fromEntries(rows.map((_, i) => [i, (i < k ? "found" : "discard") as Tone])), vars: { answer: JSON.stringify(ans) }, done: "found", message: `Sorted (row: ones): the first ${k} rows are [${ans.join(", ")}]. O(m·n) to count plus O(m log m) to sort.` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Binary search counts, keep k in a heap",
  code: `function kWeakestRows(mat, k)
    heap ← max-heap of (count, index)  // size ≤ k
    for each index r, row in mat
        count ← first index of 0 in row
            (binary search: 1s come first)
        heap.push((count, r))
        if size of heap > k
            heap.popMax()  // the strongest goes
    pop everything, reverse: weakest first
`,
  run({ grid, k }, t) {
    const g = parseGrid(grid), n = g[0].length;
    type I = { id: string; val: string; c: number; r: number };
    const H = new Heap<I>((a, b) => a.c > b.c || (a.c === b.c && a.r > b.r), () => t.op());
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: `the ${k} weakest so far (max on top)` }];
    t.step({ title: "Start", line: 2, array: [], board: board(g), trees: view(), vars: { k }, message: `Since each row's 1s come first, binary search finds where they end. Keep the ${k} weakest rows in a max-heap: its top is the strongest of them, the first to drop.` });
    g.forEach((row, r) => {
      let lo = 0, hi = n;
      while (lo < hi) { t.op(); const mid = (lo + hi) >> 1; if (row[mid] === 1) lo = mid + 1; else hi = mid; }
      const it = { id: `r${r}`, val: `${r}:${lo}`, c: lo, r };
      H.push(it);
      let gone: I | undefined;
      let ask: Ask = {};
      if (H.size > k) {
        const top = H.peek()!;
        if (asked < 3) { asked++; const other = H.items.find((x) => x !== top)!; const opts = [`row ${top.r}`, `row ${other.r}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The heap holds ${H.items.map((x) => `row ${x.r} (${x.c})`).join(", ")}: one too many. Which row leaves?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
        gone = H.pop();
      }
      t.step({ ...ask, title: `Row ${r}: ${lo}`, line: gone ? 8 : 6, array: [], board: board(g, { ...rowTones(g, r, n, "compare"), ...(lo < n ? { [key(r, lo)]: "active" } : {}) }), trees: view(gone || H.items.includes(it) ? { [it.id]: "found" } : {}), vars: { row: r, ones: lo, ...(gone ? { dropped: `row ${gone.r}` } : {}) },
        message: `Binary search: row ${r}'s first 0 is at ${lo}, so it has ${lo} one${lo === 1 ? "" : "s"}.${gone ? ` The heap has ${k + 1}; pop the strongest, row ${gone.r} (${gone.c}).` : ` Push it.`}` });
    });
    const out: number[] = [];
    while (H.size) out.push(H.pop()!.r);
    out.reverse();
    t.step({ title: "Answer", line: 9, array: out.map(String), board: board(g, Object.assign({}, ...out.map((r) => rowTones(g, r, n, "found")))), vars: { answer: JSON.stringify(out) }, done: "found", message: `Pop all ${k} and reverse: [${out.join(", ")}]. O(m log n) for the searches plus O(m log k) for the heap.` });
  },
};

export const approaches = { sort: sortAll, heap };

export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (c < (r * 7) % n ? 1 : 0)))), k: 2 }),
  [4, 8, 16, 32],
);
