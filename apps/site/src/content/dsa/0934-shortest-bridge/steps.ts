import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string };
export const example: Input = { grid: "1 1 0 0 0 / 1 0 0 0 0 / 0 0 0 0 1 / 0 0 0 1 1 / 0 0 0 0 0" };
export const fields: InputField[] = [{ key: "grid", label: "1s (land) and 0s (water), rows split by /", kind: "raw" }];

type Cell = [number, number];
const DIRS: Cell[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** The islands (groups of 1s joined up, down, left or right), each in flood order from its first cell. */
function islands(g: number[][]): Cell[][] {
  const m = g.length, n = g[0].length, seen = g.map((r) => r.map(() => false)), out: Cell[][] = [];
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
    if (!g[r][c] || seen[r][c]) continue;
    const cells: Cell[] = [], stack: Cell[] = [[r, c]];
    seen[r][c] = true;
    while (stack.length) {
      const [a, b] = stack.pop()!;
      cells.push([a, b]);
      for (const [dr, dc] of DIRS) {
        const x = a + dr, y = b + dc;
        if (x >= 0 && y >= 0 && x < m && y < n && g[x][y] && !seen[x][y]) { seen[x][y] = true; stack.push([x, y]); }
      }
    }
    out.push(cells);
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 7, 7);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== 0 && v !== 1)) return { error: "Use only 0s and 1s." };
  const k = islands(g).length;
  if (k !== 2) return { error: `There must be exactly two islands (groups of 1s joined up, down, left or right); this grid has ${k}.` };
  return { input: { grid: gridText(g) } };
}

const at = ([r, c]: Cell) => `(${r}, ${c})`;
/** Land as A or B, water as a dot, unless `rings` gives a number for it. */
function rowsOf(g: number[][], A: Set<string>, rings: Map<string, number> = new Map()) {
  return g.map((row, r) => row.map((v, c) => (v ? (A.has(`${r},${c}`) ? "A" : "B") : rings.has(`${r},${c}`) ? rings.get(`${r},${c}`)! : "·")));
}
function islandTones(g: number[][], A: Set<string>): Record<string, Tone> {
  const t: Record<string, Tone> = {};
  g.forEach((row, r) => row.forEach((v, c) => { if (v) t[`${r},${c}`] = A.has(`${r},${c}`) ? "side-a" : "side-b"; }));
  return t;
}
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Every pair of cells",
  code: `function shortestBridge(g)
    A, B ← the cells of each island
    best ← ∞
    for each cell a in A
        for each cell b in B
            gap ← |a.r - b.r| + |a.c - b.c| - 1
            best ← min(best, gap)
    return best
`,
  run({ grid }, t) {
    const g = parseGrid(grid);
    const [A, B] = islands(g), aSet = new Set(A.map(([r, c]) => `${r},${c}`));
    const rows = rowsOf(g, aSet), base = islandTones(g, aSet);
    t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: {} }, vars: { "A cells": A.length, "B cells": B.length },
      message: `Flood each island to list its cells: A has ${A.length}, B has ${B.length}. Between cells a and b, a walk needs at least (rows apart + columns apart) steps, and every cell it passes between them is water to flip: that's the gap minus 1. Try every pair and keep the smallest.` });
    let best = Infinity, asked = 0;
    for (const a of A) for (const b of B) {
      t.op();
      const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), gap = d - 1, better = gap < best;
      if (better) best = gap;
      const ask = asked < 1 && a[0] !== b[0] && a[1] !== b[1] ? (asked++, { ask: { q: `a = ${at(a)}, b = ${at(b)}. How many water cells lie on the shortest walk between them?`, ...pick(`${gap}`, `${d}`, 1) } }) : {};
      t.step({ ...ask, title: `${at(a)} to ${at(b)}: ${gap}`, key: better, line: 7, array: [], board: { rows, tones: { ...base, [`${a[0]},${a[1]}`]: "found", [`${b[0]},${b[1]}`]: "compare" } }, vars: { gap, best },
        message: `${Math.abs(a[0] - b[0])} row${Math.abs(a[0] - b[0]) === 1 ? "" : "s"} + ${Math.abs(a[1] - b[1])} column${Math.abs(a[1] - b[1]) === 1 ? "" : "s"} apart = ${d} steps, so ${gap} water cell${gap === 1 ? "" : "s"} in between.${better ? ` The smallest so far: best = ${best}.` : ` Not better than ${best}.`}` });
    }
    t.step({ title: "Answer", line: 8, array: [], board: { rows, tones: base }, vars: { answer: best }, done: "found",
      message: `Flip ${best}. Every one of the ${A.length} × ${B.length} pairs was measured: with up to n² cells in each island, that's O(n⁴) time.` });
  },
};

const rings: Approach<Input> = {
  id: "rings",
  name: "Flood, then grow rings",
  code: `function shortestBridge(g)
    find a 1 and flood its island, A
    queue ← every cell of A
    seen ← every cell of A
    flips ← 0
    while queue not empty
        repeat length(queue) times
            (r, c) ← queue.popFront()
            for each neighbour (x, y) not in seen
                if g[x][y] = 1
                    return flips
                seen.add((x, y))
                queue.push((x, y))
        flips += 1
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const [A] = islands(g), aSet = new Set<string>();
    const rk = new Map<string, number>();
    const tones = (extra: Record<string, Tone> = {}) => {
      const o: Record<string, Tone> = {};
      g.forEach((row, r) => row.forEach((v, c) => { if (v && aSet.size === A.length && !aSet.has(`${r},${c}`)) o[`${r},${c}`] = "side-b"; }));
      aSet.forEach((k) => (o[k] = "side-a"));
      rk.forEach((_, k) => (o[k] = "visited"));
      return { ...o, ...extra };
    };
    const view = () => g.map((row, r) => row.map((v, c) => (v ? (aSet.has(`${r},${c}`) ? "A" : aSet.size === A.length ? "B" : 1) : rk.has(`${r},${c}`) ? rk.get(`${r},${c}`)! : 0)));
    t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: {} }, vars: {},
      message: `Mark one whole island as A. Then grow outwards from all of A at once, one ring of water at a time. Ring 1 is the water 1 flip away, ring 2 the water 2 flips away, and so on. The first ring that touches the other island tells you how many flips are needed.` });
    for (const [r, c] of A) {
      t.op();
      aSet.add(`${r},${c}`);
      t.step({ title: `Flood ${at([r, c])}`, line: 2, array: [], board: { rows: view(), tones: tones({ [`${r},${c}`]: "active" }) }, vars: { "A cells": aSet.size },
        message: aSet.size === 1 ? `The first 1 found reading row by row is ${at([r, c])}. Mark it A and follow its land neighbours.` : `${at([r, c])} is land joined to A: mark it A too.` });
    }
    let queue: Cell[] = [...A], flips = 0;
    t.step({ title: "Queue all of A", line: 5, array: [], board: { rows: view(), tones: tones() }, vars: { queue: queue.length, flips },
      message: `A is ${A.length} cell${A.length === 1 ? "" : "s"}, and all of them go in the queue together. flips = 0: nothing has been crossed yet.` });
    while (queue.length) {
      const next: Cell[] = [];
      for (const [r, c] of queue) {
        for (const [dr, dc] of DIRS) {
          const x = r + dr, y = c + dc, k = `${x},${y}`;
          if (x < 0 || y < 0 || x >= m || y >= n || aSet.has(k) || rk.has(k)) continue;
          t.op();
          if (g[x][y]) {
            const ask = flips > 0 ? { ask: { q: `A cell of ring ${flips} has a land neighbour that isn't A. What does the function return?`, ...pick(`${flips}`, `${flips + 1}`, flips) } } : {};
            t.step({ ...ask, title: `Touch B: return ${flips}`, line: 11, array: [], board: { rows: view(), tones: tones({ [`${r},${c}`]: "compare", [k]: "found" }) }, vars: { flips, answer: flips }, done: "found",
              message: `${at([r, c])}${flips ? `, in ring ${flips},` : ""} sits next to ${at([x, y])}, which is land but not A: the other island. Flipping the ${flips} ring cell${flips === 1 ? "" : "s"} on the way joins them. Return ${flips}. Every cell entered the queue at most once: O(n²) time and space.` });
            return;
          }
          rk.set(k, flips + 1);
          next.push([x, y]);
        }
      }
      flips++;
      queue = next;
      t.step({ title: `Ring ${flips}: ${next.length} cells`, key: true, line: 14, array: [], board: { rows: view(), tones: tones(Object.fromEntries(next.map(([x, y]) => [`${x},${y}`, "active" as Tone]))) }, vars: { queue: next.length, flips },
        message: `Every cell of ${flips === 1 ? "A" : `ring ${flips - 1}`} looked at its four neighbours. The ${next.length} unseen water cell${next.length === 1 ? "" : "s"} it found form ring ${flips}: each is ${flips} flip${flips === 1 ? "" : "s"} from A. None of the neighbours was the other island, so flips = ${flips}.` });
    }
  },
};

export const approaches = { pairs, rings };

/** An n × n grid: land on the top half of the rows (island A) and the bottom row (island B). */
export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: rings, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, () => (r < Math.floor(n / 2) || r === n - 1 ? 1 : 0)))) }),
  [3, 4, 6, 8, 10, 12],
);
