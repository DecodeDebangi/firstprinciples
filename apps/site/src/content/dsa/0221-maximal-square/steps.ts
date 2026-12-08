import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";
import { tablePanel } from "../../concepts/44-dp-on-a-grid/steps";

export type Input = { grid: string };
export const example: Input = { grid: "1 1 1 0 / 1 1 1 1 / 1 1 1 1 / 0 1 1 1" };
export const fields: InputField[] = [{ key: "grid", label: "0s and 1s (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 5, 5);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== 0 && v !== 1)) return { error: "Use only 0s and 1s." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const cellsOf = (r: number, c: number, k: number) => { const o: string[] = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) o.push(`${r + i},${c + j}`); return o; };

const grow: Approach<Input> = {
  id: "grow",
  name: "Grow a square from every corner",
  code: `function maximalSquare(matrix)
    best ← 0
    for each cell (r, c)  // as the top-left corner
        k ← 0  // side of the all-1 square so far
        while the (k + 1)-square at (r, c) is all 1s
            k ← k + 1  // check only its new edge
        best ← max(best, k)
    return best · best
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    let best = 0, bestAt: [number, number] = [0, 0], asked = 0;
    const base = (): Record<string, Tone> => (best ? Object.fromEntries(cellsOf(bestAt[0], bestAt[1], best).map((x) => [x, "settled" as Tone])) : {});
    t.step({ title: "Start", line: 2, array: [], board: { rows: g, tones: {}, labels: true }, vars: { best: 0 },
      message: `Find the biggest square made only of 1s. Try every cell as the top-left corner and grow a square from it, one row and column at a time, until it would include a 0 or leave the grid.` });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      let k = 0, stop = "";
      while (true) {
        if (r + k >= m || c + k >= n) { stop = "it would leave the grid"; break; }
        let bad = "";
        for (let i = 0; i <= k && !bad; i++) { t.op(); if (g[r + k][c + i] !== 1) bad = `${r + k},${c + i}`; if (!bad) { t.op(); if (g[r + i][c + k] !== 1) bad = `${r + i},${c + k}`; } }
        if (bad) { stop = `(${bad.replace(",", ", ")}) is a 0`; break; }
        k++;
      }
      if (k === 0) continue;
      let ask: Ask = {};
      if (asked < 2 && k >= 2) {
        asked++;
        const o = [`${k}`, `${k - 1}`, `${k + 1}`];
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Starting at (${r}, ${c}) as the top-left corner, how big a square of 1s fits?`, options: opts, answer: opts.indexOf(`${k}`) } };
      }
      const better = k > best;
      if (better) { best = k; bestAt = [r, c]; }
      const tones: Record<string, Tone> = { ...base(), ...Object.fromEntries(cellsOf(r, c, k).map((x) => [x, "found" as Tone])) };
      t.step({ ...ask, title: `(${r}, ${c}): side ${k}`, key: better && k > 1, line: better ? 7 : 6, array: [], board: { rows: g, tones, labels: true }, vars: { r, c, k, best },
        message: `From (${r}, ${c}) the square grows to side ${k}; one more and ${stop}.${better ? ` That's the biggest so far.` : ` Not bigger than ${best}.`}` });
    }
    t.step({ title: `Answer ${best * best}`, line: 8, array: [], board: { rows: g, tones: base(), labels: true }, vars: { answer: best * best }, done: best ? "found" : "notfound",
      message: `The biggest square has side ${best}, so its area is ${best * best}. Every cell grows a square, and each growth checks a new edge: up to O(m · n · s²) for side s.` });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Largest square ending at each cell",
  code: `function maximalSquare(matrix)
    dp ← m × n grid, all 0  // at(r, c) is 0 outside
    best ← 0
    for r ← 0 to m - 1
        for c ← 0 to n - 1
            if matrix[r][c] = 1
                up ← at(r - 1, c)
                left ← at(r, c - 1)
                diag ← at(r - 1, c - 1)
                dp[r][c] ← 1 + min(up, left, diag)
                best ← max(best, dp[r][c])
    return best · best
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const dp: (number | string)[][] = g.map((row) => row.map(() => ""));
    const at = (r: number, c: number) => (r < 0 || c < 0 ? 0 : (dp[r][c] as number));
    let best = 0, asked = 0;
    const done: Record<string, Tone> = {};
    t.step({ title: "Start", line: 2, array: [], board: { rows: g, tones: {}, labels: true }, grid: tablePanel("dp: side of the biggest square ending here", dp), vars: { best: 0 },
      message: `dp[r][c] will be the side of the biggest all-1 square whose bottom-right corner is (r, c). A square of side k ends there only if squares of side k − 1 end just above, just left and diagonally up-left. So take the smallest of those three, plus 1.` });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      t.op();
      if (g[r][c] !== 1) {
        dp[r][c] = 0;
        t.step({ title: `(${r}, ${c}) is 0`, line: 6, array: [], board: { rows: g, tones: { [`${r},${c}`]: "miss" }, labels: true }, grid: tablePanel("dp: side of the biggest square ending here", dp, { ...done, [`${r},${c}`]: "miss" }), vars: { r, c, best },
          message: `(${r}, ${c}) is a 0, so no square ends there: 0.` });
        done[`${r},${c}`] = "settled";
        continue;
      }
      const up = at(r - 1, c), left = at(r, c - 1), diag = at(r - 1, c - 1), v = 1 + Math.min(up, left, diag);
      let ask: Ask = {};
      if (asked < 2 && r > 0 && c > 0 && v >= 2) {
        asked++;
        const o = [`${v}`, `${1 + Math.max(up, left, diag)}`, `${up + left + diag}`].filter((x, k, arr) => arr.indexOf(x) === k);
        if (o.length < 2) o.push(`${v + 1}`);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `(${r}, ${c}) is a 1. Above: ${up}, left: ${left}, up-left: ${diag}. What's dp[${r}][${c}]?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      dp[r][c] = v;
      const better = v > best;
      best = Math.max(best, v);
      const src: Record<string, Tone> = {};
      if (r > 0) src[`${r - 1},${c}`] = "compare";
      if (c > 0) src[`${r},${c - 1}`] = "compare";
      if (r > 0 && c > 0) src[`${r - 1},${c - 1}`] = "compare";
      const sq = Object.fromEntries(cellsOf(r - v + 1, c - v + 1, v).map((x) => [x, "found" as Tone]));
      t.step({ ...ask, title: `dp[${r}][${c}] = ${v}`, key: better && v > 1, line: 10, array: [], board: { rows: g, tones: sq, labels: true }, grid: tablePanel("dp: side of the biggest square ending here", dp, { ...done, ...src, [`${r},${c}`]: "found" }), vars: { r, c, best },
        message: r === 0 || c === 0 ? `(${r}, ${c}) is a 1 on the edge: only a 1 × 1 square can end there.${better ? " Biggest so far." : ""}` : `1 + min(${up} above, ${left} left, ${diag} up-left) = ${v}: a ${v} × ${v} square ends here.${better ? " Biggest so far." : ""}` });
      done[`${r},${c}`] = "settled";
    }
    t.step({ title: `Answer ${best * best}`, line: 12, array: [], board: { rows: g, tones: {}, labels: true }, grid: tablePanel("dp: side of the biggest square ending here", dp, done), vars: { answer: best * best }, done: best ? "found" : "notfound",
      message: `The biggest side is ${best}, so the area is ${best * best}. One step per cell: O(m · n) time and space (one row is enough, as each row only reads the row above).` });
  },
};

export const approaches = { grow, table };

/** An all-1 n × n grid: every corner grows as far as it can. */
export const growth = measureGrowth(
  [{ approach: grow, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, () => Array(n).fill(1))) }),
  [2, 3, 4, 5, 6, 7],
);
