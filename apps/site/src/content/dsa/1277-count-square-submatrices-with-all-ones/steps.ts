import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string };
export const example: Input = { grid: "1 1 0 1 / 1 1 1 1 / 0 1 1 1" };
export const fields: InputField[] = [{ key: "grid", label: "0s and 1s (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 5);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== 0 && v !== 1)) return { error: "Use only 0s and 1s." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const zeros = (g: number[][]): Record<string, Tone> => Object.fromEntries(g.flatMap((row, r) => row.flatMap((v, c) => (v ? [] : [[`${r},${c}`, "discard" as Tone]]))));

const grow: Approach<Input> = {
  id: "grow",
  name: "Grow each square",
  code: `function countSquares(g)
    count ← 0
    for r ← 0 to m - 1
        for c ← 0 to n - 1
            k ← 0  // size that is all 1s
            while r + k < m and c + k < n
                if new edge of size k + 1 has a 0
                    break
                k ← k + 1
                count += 1
    return count
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    let count = 0, asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: zeros(g) }, vars: { count },
      message: "Every square has a top-left corner. From each cell, grow a square one size at a time: size k + 1 adds a new bottom row and right column. Stop at the first 0 or at the edge of the grid." });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      let k = 0, stop: string | null = null;
      while (r + k < m && c + k < n) {
        let bad: string | null = null;
        for (let x = 0; x <= k && !bad; x++) {
          t.op(); if (!g[r + k][c + x]) bad = `${r + k},${c + x}`;
          t.op(); if (!bad && !g[r + x][c + k]) bad = `${r + x},${c + k}`;
        }
        if (bad) { stop = bad; break; }
        k++; count++;
      }
      const tones: Record<string, Tone> = zeros(g);
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) tones[`${r + a},${c + b}`] = "active";
      tones[`${r},${c}`] = k ? "found" : "miss";
      if (stop) tones[stop] = "miss";
      let ask: Ask = {};
      if (asked < 1 && k >= 2) { asked++; ask = { ask: { q: `The biggest all-1 square with its corner at (${r}, ${c}) has size ${k}. How many squares does this corner add?`, ...pick(`${k}`, `${k * k}`, asked) } }; }
      t.step({ ...ask, title: `(${r}, ${c}): +${k}`, line: k ? 10 : 8, array: [], board: { rows: g.map((x) => [...x]), tones }, vars: { r, c, k, count },
        message: !g[r][c] ? `(${r}, ${c}) is 0: no square starts here.`
          : `Sizes 1 to ${k} are all 1s here${stop ? `; size ${k + 1} hits the 0 at (${stop.replace(",", ", ")})` : `; size ${k + 1} would leave the grid`}. ${k} square${k === 1 ? "" : "s"} start here, ${count} so far.` });
    }
    t.step({ title: `Answer ${count}`, line: 11, array: [], board: { rows: g.map((x) => [...x]), tones: zeros(g) }, vars: { answer: count }, done: "found",
      message: `${count} squares. Each corner regrows its square from scratch, checking every new edge: up to O(m · n · min(m, n)²) work.` });
  },
};

const sizes: Approach<Input> = {
  id: "sizes",
  name: "Biggest square per corner",
  code: `function countSquares(g)
    count ← 0
    for r ← 0 to m - 1
        for c ← 0 to n - 1
            if g[r][c] = 1 and r > 0 and c > 0
                u, l, d ← above, left, diagonal
                g[r][c] ← 1 + min(u, l, d)
            count += g[r][c]
    return count
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length, s = g.map((r) => [...r]);
    const shown: (number | string)[][] = g.map((r) => r.map(() => ""));
    const rest: Record<string, Tone> = {};
    let count = 0, asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: { rows: g.map((r) => [...r]), tones: zeros(g) }, vars: { count },
      message: "Turn it around: let each cell be the bottom-right corner. If the biggest all-1 square ending at a cell has size k, it holds exactly k squares ending there (sizes 1 to k). That size is 1 + the smallest of the sizes above, to the left and diagonally up-left." });
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      t.op();
      let msg: string, line = 8, ask: Ask = {};
      if (s[r][c] && r > 0 && c > 0) {
        const u = s[r - 1][c], l = s[r][c - 1], d = s[r - 1][c - 1];
        s[r][c] = 1 + Math.min(u, l, d); line = 7;
        if (asked < 2 && !(u === l && l === d)) { asked++; ask = { ask: { q: `Above is ${u}, left is ${l}, diagonal is ${d}. Biggest square ending at (${r}, ${c})?`, ...pick(`${s[r][c]}`, `${1 + Math.max(u, l, d)}`, asked) } }; }
        msg = `1 + min(${u}, ${l}, ${d}) = ${s[r][c]}: ${s[r][c]} square${s[r][c] === 1 ? "" : "s"} end here.`;
      } else msg = !s[r][c] ? `(${r}, ${c}) is 0: no square ends here.` : `(${r}, ${c}) is on the ${r === 0 ? "top row" : "left column"}: only the 1×1 square ends here.`;
      count += s[r][c];
      shown[r][c] = s[r][c];
      const tones: Record<string, Tone> = { ...rest, [`${r},${c}`]: s[r][c] ? "found" : "miss" };
      if (line === 7) for (const k of [`${r - 1},${c}`, `${r},${c - 1}`, `${r - 1},${c - 1}`]) tones[k] = "compare";
      t.step({ ...ask, title: `(${r}, ${c}): ${s[r][c]}`, line, array: [], board: { rows: shown.map((x, i) => x.map((v, j) => (v === "" ? g[i][j] : v))), tones }, vars: { r, c, count }, message: `${msg} Count ${count}.` });
      rest[`${r},${c}`] = s[r][c] ? "settled" : "discard";
    }
    t.step({ title: `Answer ${count}`, line: 9, key: true, array: [], board: { rows: s.map((x) => [...x]), tones: rest }, vars: { answer: count }, done: "found",
      message: `${count} squares: the sum of every cell's biggest size. One pass, O(1) per cell: O(m · n) time, and no extra space when the grid is reused.` });
  },
};

export const approaches = { grow, sizes };

/** An all-1 n × n grid: every corner grows as far as it can. */
export const growth = measureGrowth(
  [{ approach: grow, slot: 1 }, { approach: sizes, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, () => Array(n).fill(1))) }),
  [2, 4, 6, 8, 10, 12],
);
