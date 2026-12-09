import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

/** 1 = a cherry, 0 = empty, -1 = a thorn; rows split by "/". */
export type Input = { grid: string };
export const example: Input = { grid: "1 1 -1 / 1 1 1 / 1 0 1" };
export const fields: InputField[] = [{ key: "grid", label: "grid (1 cherry, 0 empty, -1 thorn; rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 4, true);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== -1 && v !== 0 && v !== 1)) return { error: "Use 1 for a cherry, 0 for empty and -1 for a thorn." };
  const n = g.length;
  if (g[0][0] === -1 || g[n - 1][n - 1] === -1) return { error: "The top-left and bottom-right cells can't be thorns." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const order = (right: string, wrong: string, k: number) => { if (wrong === right) wrong = String(Number(right) + 1); const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
type Cell = [number, number];
/** The grid as drawn: thorns as ✕. */
const rowsOf = (g: number[][]) => g.map((r) => r.map((v) => (v === -1 ? "✕" : v)));
const thornTones = (g: number[][]) => {
  const t: Record<string, Tone> = {};
  g.forEach((r, i) => r.forEach((v, j) => { if (v === -1) t[`${i},${j}`] = "discard"; }));
  return t;
};
/** Tones for two routes: walker 1's cells, walker 2's cells, and shared cells. */
const routes = (g: number[][], A: Cell[], B: Cell[]) => {
  const t = thornTones(g);
  for (const [r, c] of A) t[`${r},${c}`] = "side-a";
  for (const [r, c] of B) t[`${r},${c}`] = t[`${r},${c}`] === "side-a" ? "found" : "side-b";
  return t;
};
const cherries = (g: number[][], A: Cell[], B: Cell[]) => {
  const seen = new Set<string>();
  let s = 0;
  for (const [r, c] of [...A, ...B]) { const k = `${r},${c}`; if (!seen.has(k)) { seen.add(k); s += g[r][c]; } }
  return s;
};
const steps = (p: Cell[]) => p.slice(1).map(([r], k) => (r > p[k][0] ? "D" : "R")).join("");

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Every pair of paths",
  code: `function cherryPickup(grid)
    // every right/down path from the top-left
    // to the bottom-right that avoids thorns:
    paths ← all such paths
    if paths is empty
        return 0
    best ← 0
    for each pair (A, B) of paths  // there, back
        total ← cherries on A and B, shared once
        best ← max(best, total)
    return best
`,
  run({ grid }, t) {
    const g = parseGrid(grid), n = g.length;
    const all: Cell[][] = [];
    const go = (r: number, c: number, p: Cell[]) => {
      if (g[r][c] === -1) return;
      const q: Cell[] = [...p, [r, c]];
      if (r === n - 1 && c === n - 1) { all.push(q); return; }
      if (r + 1 < n) go(r + 1, c, q);
      if (c + 1 < n) go(r, c + 1, q);
    };
    go(0, 0, []);
    const board = (tones: Record<string, Tone> = thornTones(g)) => ({ array: [], board: { rows: rowsOf(g), tones, labels: true } });
    if (!all.length) {
      t.step({ title: "No path", line: 6, ...board(), vars: { paths: 0, answer: 0 }, done: "found",
        message: "Thorns block every right/down path from the top-left to the bottom-right, so the trip can't be made: 0 cherries." });
      return;
    }
    const total = (all.length * (all.length + 1)) / 2;
    if (t.record) t.step({ title: "Start", line: 4, ...board(), vars: { paths: all.length, pairs: total },
      message: `Going back from the bottom-right moving left/up is the same as another right/down path, walked backwards. So the trip is two right/down paths, A there and B back. There are ${all.length} such paths that avoid the thorns, so ${total} pairs (A with B is the same trip as B with A). A cell on both paths gives its cherry once.` });
    let best = -1, tried = 0, asked = 0;
    for (let a = 0; a < all.length; a++) for (let b = a; b < all.length; b++) {
      tried++;
      for (let k = 0; k < 2 * (2 * n - 1); k++) t.op();
      const s = cherries(g, all[a], all[b]);
      if (s <= best) continue;
      const prev = best;
      best = s;
      if (!t.record) continue;
      let ask: Ask = {};
      if (asked < 2 && prev >= 0) { asked++; ask = { ask: { q: `Path A goes ${steps(all[a])} and path B ${steps(all[b])} (R = right, D = down). How many cherries do they collect together?`, ...order(String(s), String(cherries(g, all[a], []) + cherries(g, all[b], [])), asked) } }; }
      t.step({ ...ask, title: `Best ${best}`, key: true, line: 10, ...board(routes(g, all[a], all[b])), vars: { A: steps(all[a]), B: steps(all[b]), tried, best },
        message: `A goes ${steps(all[a])} and B goes ${steps(all[b])} (R = right, D = down): ${best} cherries counting shared cells once, the best so far (pair ${tried} of ${total}).` });
    }
    t.step({ title: `Answer ${best}`, line: 11, ...board(), vars: { answer: best, tried }, done: "found",
      message: `${best} cherries, after all ${total} pairs. The number of paths grows like 4ⁿ, so the pairs grow like 16ⁿ: hopeless past a small grid.` });
  },
};

const walkers: Approach<Input> = {
  id: "walkers",
  name: "Two walkers at once",
  code: `function cherryPickup(grid)
    n ← length(grid)
    // two walkers go right/down together. After t
    // moves each is at (r, t - r), so (r1, r2)
    // places both
    dp ← table over (r1, r2), all -∞  // impossible
    dp[0][0] ← grid[0][0]
    for t ← 1 to 2n - 2
        new ← table over (r1, r2), all -∞
        for each r1 ≤ r2 where both cells are open
            // each came from above or the left:
            from ← best dp of the 4 ways both arrive
            here ← both cherries, a shared cell once
            new[r1][r2] ← from + here
        dp ← new
    return max(0, dp[n - 1][n - 1])
`,
  run({ grid }, t) {
    const g = parseGrid(grid), n = g.length, NEG = -Infinity;
    const open = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && g[r][c] !== -1;
    const key = (tt: number, r1: number, r2: number) => `${tt},${r1},${r2}`;
    const val = new Map<string, number>(), from = new Map<string, [number, number] | null>();
    const get = (tt: number, r1: number, r2: number) => { const [a, b] = r1 <= r2 ? [r1, r2] : [r2, r1]; return val.get(key(tt, a, b)) ?? NEG; };
    val.set(key(0, 0, 0), g[0][0]); from.set(key(0, 0, 0), null);
    const table = (tt: number, hl: Record<string, Tone> = {}) => ({
      title: `dp after ${tt} move${tt === 1 ? "" : "s"} (row r1 × row r2)`,
      rows: Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => { if (a > b) return ""; const v = val.get(key(tt, a, b)); return v === undefined || v === NEG ? "–" : v; })),
      rowLabels: Array.from({ length: n }, (_, i) => i), colLabels: Array.from({ length: n }, (_, i) => i), tones: hl,
    });
    const board = (tones: Record<string, Tone>) => ({ array: [], board: { rows: rowsOf(g), tones, labels: true } });
    const pos = (tt: number, r1: number, r2: number) => {
      const t0 = thornTones(g);
      t0[`${r1},${tt - r1}`] = "side-a";
      t0[`${r2},${tt - r2}`] = r1 === r2 ? "found" : "side-b";
      return t0;
    };
    if (t.record) t.step({ title: "Start", line: 7, ...board(pos(0, 0, 0)), grid: table(0, { "0,0": "found" }), vars: { t: 0, "dp[0][0]": g[0][0] },
      message: `Instead of there and back, send two walkers from the top-left at the same time, both moving right or down. After t moves a walker in row r is in column t − r, so the two rows (r1, r2) say where both are, and they meet on a cell only at the same moment: shared cherries are easy to count once. Swapping the walkers changes nothing, so keep r1 ≤ r2. Both start on the top-left: dp = ${g[0][0]}.` });
    let asked = 0;
    for (let tt = 1; tt <= 2 * n - 2; tt++) {
      for (let r1 = 0; r1 < n; r1++) for (let r2 = r1; r2 < n; r2++) {
        const c1 = tt - r1, c2 = tt - r2;
        if (c1 < 0 || c1 >= n || c2 < 0 || c2 >= n) continue;
        if (!open(r1, c1) || !open(r2, c2)) continue;
        const prevs: [number, number][] = [[r1, r2], [r1 - 1, r2], [r1, r2 - 1], [r1 - 1, r2 - 1]];
        let best = NEG, bp: [number, number] | null = null;
        for (const [a, b] of prevs) { t.op(); if (a < 0 || b < 0) continue; const v = get(tt - 1, a, b); if (v > best) { best = v; bp = [a, b]; } }
        const here = r1 === r2 ? g[r1][c1] : g[r1][c1] + g[r2][c2];
        const v = best === NEG ? NEG : best + here;
        val.set(key(tt, r1, r2), v); from.set(key(tt, r1, r2), bp);
        if (!t.record) continue;
        let ask: Ask = {};
        if (asked < 3 && v !== NEG && here > 0 && best > 0) { asked++; ask = { ask: { q: `The best way both walkers arrive gives ${best} cherr${best === 1 ? "y" : "ies"}, and their cells hold ${r1 === r2 ? `${here} (the same cell)` : `${g[r1][c1]} + ${g[r2][c2]}`}. What is dp for (${r1}, ${r2})?`, ...order(String(v), String(r1 === r2 ? best + 2 * here : best), asked) } }; }
        const where = r1 === r2 ? `both on (${r1}, ${c1})` : `walker 1 on (${r1}, ${c1}) and walker 2 on (${r2}, ${c2})`;
        t.step({ ...ask, title: `t ${tt}: (${r1}, ${r2}) = ${v === NEG ? "–" : v}`, line: v === NEG ? 12 : 14, ...board(pos(tt, r1, r2)), grid: table(tt, { [`${r1},${r2}`]: v === NEG ? "miss" : "found" }), vars: { t: tt, r1, r2, from: best === NEG ? "−∞" : best, here },
          message: v === NEG ? `After ${tt} move${tt === 1 ? "" : "s"}, ${where}: no earlier pair of cells leads here, so this can't happen.` : `After ${tt} move${tt === 1 ? "" : "s"}, ${where}. The best earlier pair gave ${best}; ${r1 === r2 ? `one shared cell adds ${here}` : `the two cells add ${g[r1][c1]} + ${g[r2][c2]}`}: ${v}.` });
      }
    }
    const last = val.get(key(2 * n - 2, n - 1, n - 1)) ?? NEG;
    const ans = last === NEG ? 0 : last;
    if (last === NEG || !t.record) {
      t.step({ title: `Answer ${ans}`, line: 16, ...board(thornTones(g)), grid: table(2 * n - 2), vars: { answer: ans }, done: "found",
        message: last === NEG ? "The walkers can never both reach the bottom-right: thorns block the way. 0 cherries." : `${ans} cherries.` });
      return;
    }
    // Walk the choices back to draw both routes.
    const A: Cell[] = [], B: Cell[] = [];
    let cur: [number, number] | null = [n - 1, n - 1];
    for (let tt = 2 * n - 2; tt >= 0 && cur; tt--) {
      A.unshift([cur[0], tt - cur[0]]); B.unshift([cur[1], tt - cur[1]]);
      const p: [number, number] | null | undefined = from.get(key(tt, cur[0], cur[1]));
      cur = p ? (p[0] <= p[1] ? p : [p[1], p[0]]) : null;
    }
    t.step({ title: `Answer ${ans}`, line: 16, ...board(routes(g, A, B)), grid: table(2 * n - 2, { [`${n - 1},${n - 1}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `dp for both walkers on the bottom-right is ${ans}. Following the best choices back: one goes ${steps(A)}, the other ${steps(B)} (walk it backwards for the return trip). 2n − 1 moves × n² pairs of rows × 4 ways in: O(n³) time.` });
  },
};

export const approaches = { pairs, walkers };

/** All cherries: no thorns, so every path counts. */
export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: walkers, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, () => Array(n).fill(1))) }),
  [2, 3, 4, 5, 6],
);
