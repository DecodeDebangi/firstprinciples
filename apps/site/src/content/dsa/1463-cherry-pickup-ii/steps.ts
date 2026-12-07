import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string };
export const example: Input = { grid: "2 1 1 3 / 1 5 1 1 / 1 1 4 2" };
export const fields: InputField[] = [{ key: "grid", label: "cherries (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 5);
  if (e) return { error: e };
  if (g[0].length < 2) return { error: "Use at least 2 columns, one for each robot." };
  if (g.flat().some((v) => !Number.isInteger(v) || v < 0 || v > 9)) return { error: "Use cherry counts from 0 to 9." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, k: number) => { if (wrong === right) wrong = String(Number(right) + 1); const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
/** Grid tones for robot A's and robot B's columns, row by row. */
const paths = (A: number[], B: number[]): Record<string, Tone> => {
  const t: Record<string, Tone> = {};
  A.forEach((c, r) => { t[`${r},${c}`] = "side-a"; });
  B.forEach((c, r) => { t[`${r},${c}`] = t[`${r},${c}`] ? "found" : "side-b"; });
  return t;
};
const score = (g: number[][], A: number[], B: number[]) => g.reduce((s, row, r) => s + row[A[r]] + (A[r] !== B[r] ? row[B[r]] : 0), 0);

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Every pair of paths",
  code: `function cherryPickup(g)
    best ← 0
    for each path A from (0, 0) down to row m - 1
        for each path B from (0, n - 1) down
            total ← cherries on A and B, shared once
            best ← max(best, total)
    return best
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const all = (start: number) => {
      const out: number[][] = [];
      const go = (p: number[]) => { if (p.length === m) { out.push(p); return; } const c = p[p.length - 1]; for (const d of [-1, 0, 1]) if (c + d >= 0 && c + d < n) go([...p, c + d]); };
      go([start]);
      return out;
    };
    const PA = all(0), PB = all(n - 1);
    let best = -1, tried = 0;
    if (t.record) t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: { "0,0": "side-a", [`0,${n - 1}`]: "side-b" } }, vars: { paths: PA.length },
      message: `Robot A starts top-left and robot B top-right. Each moves down a row at a time, to the column below-left, below or below-right. Each robot has ${PA.length} possible paths, so try all ${PA.length} × ${PB.length} = ${PA.length * PB.length} pairs. A cell both robots visit gives its cherries once.` });
    for (const A of PA) for (const B of PB) {
      tried++;
      for (let r = 0; r < m; r++) t.op();
      const s = score(g, A, B);
      if (s <= best) continue;
      best = s;
      if (t.record) t.step({ title: `Best ${best}`, line: 6, array: [], board: { rows: g.map((r) => [...r]), tones: paths(A, B) }, vars: { tried, best },
        message: `A goes down columns ${A.join(", ")} and B down ${B.join(", ")}: ${best} cherries, the best so far (pair ${tried}).` });
    }
    if (t.record) t.step({ title: `Answer ${best}`, line: 7, array: [], board: { rows: g.map((r) => [...r]) }, vars: { answer: best, tried }, done: "found",
      message: `The most is ${best}, after ${tried} pairs. Each robot has up to 3 choices per row, so the pairs number up to 9 per row: O(9^m · m).` });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table of column pairs",
  code: `function cherryPickup(g)
    // next[a][b]: best below, robots at a and b
    next ← n × n grid, all 0
    for r ← m - 1 down to 0
        cur ← n × n grid
        for a ← 0 to n - 1
            for b ← 0 to n - 1
                here ← g[r][a]
                if b ≠ a then here += g[r][b]
                // a2, b2: a or b moved −1, 0 or +1
                below ← max of next[a2][b2]
                cur[a][b] ← here + below
        next ← cur
    return next[0][n - 1]
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const tables: number[][][] = Array(m);
    let next: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    let asked = 0;
    const panel = (tb: number[][] | null, hl: Record<string, Tone> = {}) => ({ title: "row: A col, column: B col", dense: true, rows: tb ? tb.map((x) => [...x]) : [Array(n).fill("")], tones: hl });
    if (t.record) t.step({ title: "Start", line: 3, array: [], board: { rows: g.map((r) => [...r]), tones: { "0,0": "side-a", [`0,${n - 1}`]: "side-b" } }, grid: panel(null), vars: { m, n },
      message: `The robots always share a row, so the state is just (row, A's column, B's column). For each row from the bottom up, build a table: entry [a][b] is the most cherries from this row down with A in column a and B in column b.` });
    for (let r = m - 1; r >= 0; r--) {
      const cur = Array.from({ length: n }, () => Array(n).fill(0));
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        let below = 0;
        if (r < m - 1) for (const da of [-1, 0, 1]) for (const db of [-1, 0, 1]) { const x = a + da, y = b + db; if (x >= 0 && y >= 0 && x < n && y < n) { t.op(); below = Math.max(below, next[x][y]); } }
        else t.op();
        cur[a][b] = g[r][a] + (a !== b ? g[r][b] : 0) + below;
      }
      tables[r] = cur;
      const rowTones: Record<string, Tone> = Object.fromEntries(g[r].map((_, c) => [`${r},${c}`, "active" as Tone]));
      let ask: Ask = {};
      if (t.record && r === 0 && asked < 2) { asked++; const here = g[0][0] + (n > 1 ? g[0][n - 1] : 0); ask = { ask: { q: `In row 0 the robots pick ${g[0][0]} + ${g[0][n - 1]} = ${here}. The best entry they can step to in row 1's table is ${cur[0][n - 1] - here}. Answer?`, ...pick(`${cur[0][n - 1]}`, `${here}`, asked) } }; }
      else if (t.record && r === m - 2 && asked < 2 && n > 2) { asked++; const a = 1, b = n - 1, here = g[r][a] + (a !== b ? g[r][b] : 0); ask = { ask: { q: `Row ${r}, A in column ${a}, B in column ${b}: they pick ${here} here, and the best reachable entry below is ${cur[a][b] - here}. Entry [${a}][${b}]?`, ...pick(`${cur[a][b]}`, `${here}`, asked) } }; }
      if (t.record) t.step({ ...ask, title: `Row ${r}`, key: r === 0, line: r === 0 ? 13 : 12, array: [], board: { rows: g.map((x) => [...x]), tones: rowTones }, grid: panel(cur, r === 0 ? { [`0,${n - 1}`]: "found" } : {}), vars: { r },
        message: r === m - 1 ? `Bottom row: nothing below, so [a][b] is just the cherries at columns a and b (counted once if a = b).` : `Row ${r}: [a][b] = cherries at a and b, plus the best of the up to 9 row-${r + 1} entries the robots can step to.${r === 0 ? ` Only [0][${n - 1}] matters, where the robots start: ${cur[0][n - 1]}.` : ""}` });
      next = cur;
    }
    const A = [0], B = [n - 1];
    for (let r = 1; r < m; r++) {
      let bx = 0, by = 0, bv = -1;
      for (const da of [-1, 0, 1]) for (const db of [-1, 0, 1]) { const x = A[r - 1] + da, y = B[r - 1] + db; if (x >= 0 && y >= 0 && x < n && y < n && tables[r][x][y] > bv) { bv = tables[r][x][y]; bx = x; by = y; } }
      A.push(bx); B.push(by);
    }
    const ans = tables[0][0][n - 1];
    if (t.record) t.step({ title: `Answer ${ans}`, line: 14, array: [], board: { rows: g.map((x) => [...x]), tones: paths(A, B) }, grid: panel(tables[0], { [`0,${n - 1}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `${ans} cherries: following the best entries down, A takes columns ${A.join(", ")} and B takes ${B.join(", ")}. m rows × n² pairs × 9 moves: O(m · n²) time, and two row tables: O(n²) space.` });
  },
};

export const approaches = { pairs, table };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: table, slot: 3 }],
  (m) => ({ grid: gridText(Array.from({ length: m }, (_, r) => Array.from({ length: 4 }, (_, c) => (r * 3 + c * 5) % 7))) }),
  [2, 3, 4, 5, 6, 7],
);
