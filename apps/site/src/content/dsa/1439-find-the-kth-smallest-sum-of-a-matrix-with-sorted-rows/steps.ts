import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";
import { parseGrid, gridText, gridError, key } from "../../concepts/35-grids/steps";

export type Input = { grid: string; k: number };
export const example: Input = { grid: "1 4 9 / 2 3 7 / 1 6 8", k: 5 };
export const fields: InputField[] = [
  { key: "grid", label: "rows, each sorted (split by /)", kind: "raw" },
  { key: "k", label: "k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 5);
  if (e) return { error: e };
  if (g.some((r) => r.some((x) => !Number.isInteger(x) || x < 1 || x > 50))) return { error: "Use whole numbers from 1 to 50." };
  if (g.some((r) => r.some((x, i) => i > 0 && x < r[i - 1]))) return { error: "Each row must be sorted from smallest to largest." };
  const total = g[0].length ** g.length;
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > Math.min(12, total)) return { error: `k must be from 1 to ${Math.min(12, total)}.` };
  return { input: { grid: gridText(g), k: raw.k } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const board = (g: number[][], tones: Record<string, Tone> = {}) => ({ rows: g.map((r) => r.map(String)), tones, labels: true });
const rowTone = (g: number[][], r: number, tn: Tone) => Object.fromEntries(g[r].map((_, c) => [key(r, c), tn]));
const SHOW = 12;

const all: Approach<Input> = {
  id: "all",
  name: "Every combination",
  code: `function kthSmallest(mat, k)
    sums ← [0]
    for each row in mat
        sums ← every s + x for s in sums, x in row
    sort sums
    return sums[k - 1]
`,
  run({ grid, k }, t) {
    const g = parseGrid(grid);
    let sums = [0];
    t.step({ title: "Start", line: 2, array: [...sums], board: board(g), vars: { k }, message: `Pick one number from each row. Build every possible sum, row by row, then sort them.` });
    g.forEach((row, r) => {
      const next: number[] = [];
      for (const s of sums) for (const x of row) { next.push(s + x); t.op(); }
      sums = next;
      t.step({ title: `Row ${r}`, line: 4, array: sums.slice(0, SHOW), board: board(g, rowTone(g, r, "compare")), vars: { sums: sums.length }, message: `Add each of row ${r}'s ${row.length} numbers to each sum so far: ${sums.length} sums${sums.length > SHOW ? ` (the first ${SHOW} shown)` : ""}.` });
    });
    sums.sort((a, b) => { t.op(); return a - b; });
    const ans = sums[k - 1];
    t.step({ title: "Sort", line: 5, array: sums.slice(0, SHOW), board: board(g), tones: k <= SHOW ? { [k - 1]: "found" } : {}, vars: { sums: sums.length }, message: `Sort all ${sums.length} sums; the smallest ones come first.` });
    t.step({ title: "Answer", line: 6, array: sums.slice(0, SHOW), board: board(g), tones: { [k - 1]: "found" }, vars: { answer: ans }, done: "found", message: `The ${k}th smallest sum is ${ans}. But it built all n^m = ${sums.length} sums, though only ${k} matter.` });
  },
};

const keep: Approach<Input> = {
  id: "keep",
  name: "Keep the k smallest, row by row",
  code: `function kthSmallest(mat, k)
    sums ← first k values of mat[0]
    for each next row in mat
        all ← every s + x for s in sums, x in row
        sort all
        sums ← first k values of all
    return sums[k - 1]
`,
  run({ grid, k }, t) {
    const g = parseGrid(grid);
    let sums = g[0].slice(0, k);
    t.step({ title: "Row 0", line: 2, array: [...sums], board: board(g, rowTone(g, 0, "compare")), vars: { k }, message: `Only the ${k} smallest sums can ever lead to the answer: a bigger partial sum only grows. Start with row 0's first ${sums.length}.` });
    let asked = 0;
    for (let r = 1; r < g.length; r++) {
      const cand: number[] = [];
      for (const s of sums) for (const x of g[r]) { cand.push(s + x); t.op(); }
      cand.sort((a, b) => { t.op(); return a - b; });
      const prev = sums;
      sums = cand.slice(0, k);
      let ask: Ask = {};
      if (asked < 2 && sums.length > 1) { asked++; const right = `${sums[0]}`, alt = prev[0] + g[r][g[r].length - 1], wrong = `${alt === sums[0] ? sums[0] + 1 : alt}`; const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The smallest sums so far start at ${prev[0]}; row ${r} starts at ${g[r][0]}. What is the new smallest sum?`, options: o2, answer: o2.indexOf(right) } }; }
      t.step({ ...ask, title: `Row ${r}`, line: 6, array: [...sums], tones: Object.fromEntries(sums.map((_, i) => [i, "found"])), board: board(g, rowTone(g, r, "compare")), vars: { tried: cand.length },
        message: `Combine the ${prev.length} kept sums with row ${r}'s ${g[r].length} numbers: ${cand.length} sums. Sort and keep the ${sums.length} smallest: ${sums.join(", ")}.` });
    }
    const ans = sums[k - 1];
    t.step({ title: "Answer", line: 7, array: [...sums], tones: { [k - 1]: "found" }, board: board(g), vars: { answer: ans }, done: "found", message: `The ${k}th smallest sum is ${ans}. Each row tried k·n sums and sorted them: O(m · k·n log(k·n)).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap merge, row by row",
  code: `function kthSmallest(mat, k)
    sums ← first k values of mat[0]
    for each next row in mat
        heap ← min-heap of (sums[i] + row[0], i, 0)
        next ← empty list
        while length(next) < k and heap not empty
            (s, i, j) ← heap.popMin()
            add s to next
            if j + 1 < length(row)
                push (i, j + 1) with its sum
        sums ← next
    return sums[k - 1]
`,
  run({ grid, k }, t) {
    const g = parseGrid(grid);
    let sums = g[0].slice(0, k);
    t.step({ title: "Row 0", line: 2, array: [...sums], board: board(g, rowTone(g, 0, "compare")), vars: { k }, message: `Keep only the ${k} smallest sums so far, starting with row 0's first ${sums.length}. Each next row is merged in with a heap, popping just ${k} sums.` });
    let asked = 0;
    for (let r = 1; r < g.length; r++) {
      const row = g[r];
      type I = { id: string; val: number; i: number; j: number };
      const mk = (i: number, j: number): I => ({ id: `${i}-${j}`, val: sums[i] + row[j], i, j });
      const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.id < b.id), () => t.op());
      H.heapify(sums.map((_, i) => mk(i, 0)));
      const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `${sums[x.i]}+${row[x.j]}`])), label: `merging row ${r}: min-heap of sums` }];
      const next: number[] = [];
      t.step({ title: `Seed row ${r}`, line: 4, array: [...sums], board: board(g, rowTone(g, r, "compare")), trees: view(), vars: { row: r }, message: `Each kept sum plus row ${r}'s smallest, ${row[0]}, goes in the heap. The smallest new sum is on top.` });
      while (next.length < k && H.size) {
        const top = H.peek()!;
        let ask: Ask = {};
        const second = H.items.length > 1 ? Math.min(...H.items.slice(1, 3).map((x) => x.val)) : null;
        if (asked < 3 && next.length > 0 && second !== null && second !== top.val) { asked++; const opts = [`${top.val}`, `${second}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Which sum comes out of the heap next?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
        H.pop(); next.push(top.val);
        let pushed: I | null = null;
        if (top.j + 1 < row.length) { pushed = mk(top.i, top.j + 1); H.push(pushed); }
        t.step({ ...ask, title: `Take ${top.val}`, line: pushed ? 10 : 8, array: [...next], tones: { [next.length - 1]: "found" }, board: board(g, { ...rowTone(g, r, "compare"), [key(r, top.j)]: "found" }), trees: view(pushed ? { [pushed.id]: "found" } : {}), vars: { taken: next.length },
          message: `Pop ${sums[top.i]} + ${row[top.j]} = ${top.val}, sum ${next.length} of ${k}.${pushed ? ` Push its neighbour, ${sums[top.i]} + ${row[pushed.j]} = ${pushed.val}.` : ""}` });
      }
      sums = next;
    }
    const ans = sums[k - 1];
    t.step({ title: "Answer", line: 12, array: [...sums], tones: { [k - 1]: "found" }, board: board(g), vars: { answer: ans }, done: "found", message: `The ${k}th smallest sum is ${ans}. Each row costs k pops and pushes on a heap of at most k: O(m · k log k).` });
  },
};

export const approaches = { all, keep, heap };

export const growth = measureGrowth(
  [{ approach: all, slot: 1 }, { approach: keep, slot: 2 }, { approach: heap, slot: 3 }],
  (n) => ({ grid: Array.from({ length: 3 }, (_, r) => Array.from({ length: n }, (_, c) => c * 3 + r + 1).join(" ")).join(" / "), k: n }),
  [4, 8, 16, 32],
);
