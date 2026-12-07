import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string };
export const example: Input = { grid: "1 1 0 1 / 1 1 1 1 / 1 0 1 1" };
export const fields: InputField[] = [{ key: "grid", label: "0s and 1s (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 5);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== 0 && v !== 1)) return { error: "Use only 0s and 1s." };
  if (!g.flat().includes(0)) return { error: "Include at least one 0, so every cell has a nearest 0." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const inf = (v: number) => (v === Infinity ? "∞" : v);
const zeroTones = (g: number[][]): Record<string, Tone> => Object.fromEntries(g.flatMap((row, r) => row.flatMap((v, c) => (v ? [] : [[`${r},${c}`, "settled" as Tone]]))));

const each: Approach<Input> = {
  id: "each",
  name: "Every 0 for every cell",
  code: `function updateMatrix(g)
    for each cell (r, c)
        best ← ∞
        for each cell (zr, zc) holding 0
            best ← min(best, |r - zr| + |c - zc|)
        d[r][c] ← best
    return d
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const zeros = g.flatMap((row, r) => row.flatMap((v, c) => (v ? [] : [[r, c] as const])));
    const d: (number | string)[][] = g.map((row) => row.map(() => ""));
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: zeroTones(g) }, vars: { zeros: zeros.length },
      message: `With steps up, down, left and right and no walls, the distance between two cells is the rows apart plus the columns apart. So for each cell, measure that to every 0 and keep the smallest.` });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      let best = Infinity, at = zeros[0];
      for (const z of zeros) { t.op(); const dist = Math.abs(r - z[0]) + Math.abs(c - z[1]); if (dist < best) { best = dist; at = z; } }
      d[r][c] = best;
      if (!g[r][c]) continue;
      let ask: Ask = {};
      if (asked < 1 && r !== at[0] && c !== at[1]) { asked++; ask = { ask: { q: `The nearest 0 to (${r}, ${c}) is at (${at[0]}, ${at[1]}). How far is it?`, ...pick(`${best}`, `${Math.max(Math.abs(r - at[0]), Math.abs(c - at[1]))}`, asked) } }; }
      t.step({ ...ask, title: `(${r}, ${c}): ${best}`, line: 6, array: [], board: { rows: g.map((row, i) => row.map((v, j) => (d[i][j] === "" ? v : d[i][j]))), tones: { ...zeroTones(g), [`${r},${c}`]: "found", [`${at[0]},${at[1]}`]: "compare" } }, vars: { r, c, best },
        message: `Checked all ${zeros.length} zeros. The nearest is (${at[0]}, ${at[1]}): ${Math.abs(r - at[0])} row${Math.abs(r - at[0]) === 1 ? "" : "s"} + ${Math.abs(c - at[1])} column${Math.abs(c - at[1]) === 1 ? "" : "s"} = ${best}.` });
    }
    t.step({ title: "Answer", line: 7, array: [], board: { rows: d.map((x) => [...x]), tones: zeroTones(g) }, vars: { answer: JSON.stringify(d) }, done: "found",
      message: `Every cell's distance to its nearest 0. Each of the m · n cells looked at every 0: O((m · n)²) time in the worst case.` });
  },
};

const passes: Approach<Input> = {
  id: "passes",
  name: "Two passes",
  code: `function updateMatrix(g)
    // up, left, down, right: ∞ off the grid
    d ← m × n grid, all ∞
    for r ← 0 to m - 1  // pass 1: from up and left
        for c ← 0 to n - 1
            if g[r][c] = 0
                d[r][c] ← 0
            else
                d[r][c] ← 1 + min(up, left)
    for r ← m - 1 down to 0  // pass 2: down, right
        for c ← n - 1 down to 0
            near ← 1 + min(down, right)
            d[r][c] ← min(d[r][c], near)
    return d
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const d: number[][] = g.map((row) => row.map(() => Infinity));
    const shown: (number | string)[][] = g.map((row) => row.map(() => ""));
    const at = (r: number, c: number) => (r < 0 || c < 0 || r >= m || c >= n ? Infinity : d[r][c]);
    const rest: Record<string, Tone> = {};
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: { rows: g.map((r) => [...r]), tones: zeroTones(g) }, vars: {},
      message: `The nearest 0 is reached by a path that ends coming from one of four neighbours. Pass 1 goes top-left to bottom-right and only looks up and left; pass 2 goes back and looks down and right. Together they cover every direction.` });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      t.op();
      if (!g[r][c]) { d[r][c] = 0; shown[r][c] = 0; rest[`${r},${c}`] = "settled"; continue; }
      const up = at(r - 1, c), left = at(r, c - 1);
      d[r][c] = 1 + Math.min(up, left); shown[r][c] = inf(d[r][c]);
      t.step({ title: `Pass 1 (${r}, ${c}): ${inf(d[r][c])}`, line: 9, array: [], board: { rows: shown.map((x, i) => x.map((v, j) => (v === "" ? g[i][j] : v))), tones: { ...rest, [`${r},${c}`]: "found", ...(r > 0 ? { [`${r - 1},${c}`]: "compare" as Tone } : {}), ...(c > 0 ? { [`${r},${c - 1}`]: "compare" as Tone } : {}) } }, vars: { r, c },
        message: d[r][c] === Infinity ? `Up is ${inf(up)} and left is ${inf(left)}: no 0 is known yet from these sides, so ∞ for now. Pass 2 will fix it.` : `1 + min(up ${inf(up)}, left ${inf(left)}) = ${d[r][c]}, counting only 0s above or to the left.` });
      rest[`${r},${c}`] = "visited";
    }
    for (let r = m - 1; r >= 0; r--) for (let c = n - 1; c >= 0; c--) {
      t.op();
      if (!g[r][c]) continue;
      const down = at(r + 1, c), right = at(r, c + 1), before = d[r][c];
      d[r][c] = Math.min(before, 1 + Math.min(down, right)); shown[r][c] = d[r][c];
      let ask: Ask = {};
      if (asked < 2 && d[r][c] !== before) { asked++; ask = { ask: { q: `(${r}, ${c}) holds ${inf(before)} from pass 1. Down is ${inf(down)}, right is ${inf(right)}. New value?`, ...pick(`${d[r][c]}`, `${inf(before)}`, asked) } }; }
      t.step({ ...ask, title: `Pass 2 (${r}, ${c}): ${d[r][c]}`, key: d[r][c] !== before, line: 13, array: [], board: { rows: shown.map((x) => [...x]), tones: { ...rest, [`${r},${c}`]: "found", ...(r < m - 1 ? { [`${r + 1},${c}`]: "compare" as Tone } : {}), ...(c < n - 1 ? { [`${r},${c + 1}`]: "compare" as Tone } : {}) } }, vars: { r, c },
        message: d[r][c] < before ? `Down ${inf(down)}, right ${inf(right)}: 1 + ${Math.min(down, right)} = ${d[r][c]} beats ${inf(before)}. A nearer 0 is below or to the right.` : `Down ${inf(down)}, right ${inf(right)}: nothing better than ${before}, so it stays.` });
      rest[`${r},${c}`] = "settled";
    }
    t.step({ title: "Answer", line: 14, array: [], board: { rows: d.map((x) => [...x]), tones: zeroTones(g) }, vars: { answer: JSON.stringify(d) }, done: "found",
      message: `Every cell's distance to its nearest 0. Two passes, O(1) per cell each: O(m · n) time, and the answer grid is the only extra space.` });
  },
};

export const approaches = { each, passes };

/** An n × n grid with zeros only on the left column: many zeros to compare against. */
export const growth = measureGrowth(
  [{ approach: each, slot: 1 }, { approach: passes, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r + c) % 3 === 0 ? 0 : 1)))) }),
  [2, 4, 6, 8, 10, 12],
);
