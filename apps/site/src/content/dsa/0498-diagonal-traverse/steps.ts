import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, key, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string };
export const example: Input = { grid: "1 2 3 4 / 5 6 7 8 / 9 10 11 12" };
export const fields: InputField[] = [{ key: "grid", label: "grid (rows split by /)", kind: "text" }];
export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 5, 6);
  return e ? { error: e } : { input: { grid: gridText(g) } };
}

const resultPanel = (res: number[]) => ({ grid: { title: "result", rows: [res.length ? res : [""]], dense: true } });

const perDiagonal: Approach<Input> = {
  id: "lists",
  name: "Collect each diagonal, flip every other",
  code: `function findDiagonalOrder(grid)
    m, n ← length(grid), length(grid[0])
    result ← empty list
    for d ← 0 to m + n - 2  // d = r + c
        diag ← empty list
        for r ← max(0, d - n + 1) to min(d, m - 1)
            diag.push(grid[r][d - r])  // down-left
        if d is even
            reverse diag  // even ones go up-right
        append diag to result
    return result
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const res: number[] = [], done: Record<string, Tone> = {};
    let asked = false;
    t.step({ title: "Start", line: 3, array: [], board: { rows: g, labels: true }, ...resultPanel(res), vars: { m, n },
      message: "Every cell on one diagonal has the same r + c. Diagonal d = r + c runs from the top row down to the left. The answer zigzags: even diagonals are read going up-right, odd ones down-left." });
    for (let d = 0; d <= m + n - 2; d++) {
      const diag: number[] = [], cells: string[] = [];
      for (let r = Math.max(0, d - n + 1); r <= Math.min(d, m - 1); r++) { t.op(); diag.push(g[r][d - r]); cells.push(key(r, d - r)); }
      const flip = d % 2 === 0;
      if (flip) { diag.reverse(); t.op(diag.length); }
      res.push(...diag);
      const tones: Record<string, Tone> = { ...done };
      for (const c of cells) tones[c] = "found";
      const askNow = !asked && flip && diag.length > 1;
      if (askNow) asked = true;
      t.step({ ask: askNow ? { q: `Diagonal ${d} collected top to bottom is [${[...diag].reverse().join(", ")}]. Which order goes in the result?`, options: [`[${diag.join(", ")}]`, `[${[...diag].reverse().join(", ")}]`].filter((o, k, a) => a.indexOf(o) === k), answer: 0 } : undefined,
        title: `Diagonal ${d}`, line: flip ? 9 : 10, array: [], board: { rows: g, labels: true, tones }, ...resultPanel(res), vars: { d, flip },
        message: `Diagonal ${d} (r + c = ${d}), read top to bottom: [${flip ? [...diag].reverse().join(", ") : diag.join(", ")}].${flip ? ` d is even, so reverse it to [${diag.join(", ")}].` : ""} Append it.` });
      for (const c of cells) done[c] = "visited";
    }
    t.step({ title: "Answer", line: 11, array: [], board: { rows: g, labels: true, tones: done }, ...resultPanel(res), vars: { answer: JSON.stringify(res) }, done: "found",
      message: `[${res.join(", ")}]. Simple, but each diagonal is built in a temporary list and some are reversed.` });
  },
};

const bounce: Approach<Input> = {
  id: "bounce",
  name: "Walk and bounce off the edges",
  code: `function findDiagonalOrder(grid)
    m, n ← length(grid), length(grid[0])
    r, c, up ← 0, 0, true
    result ← empty list
    repeat m · n times
        result.push(grid[r][c])
        if up
            if c = n - 1  // right edge
                r += 1; up ← false
            else if r = 0  // top edge
                c += 1; up ← false
            else
                r -= 1; c += 1
        else
            if r = m - 1  // bottom edge
                c += 1; up ← true
            else if c = 0  // left edge
                r += 1; up ← true
            else
                r += 1; c -= 1
    return result
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const res: number[] = [], seen: Record<string, Tone> = {};
    let r = 0, c = 0, up = true, asked = 0;
    t.step({ title: "Start", line: 4, array: [], board: { rows: g, labels: true }, ...resultPanel(res), vars: { r, c, up },
      message: "Walk the zigzag directly. Going up-right means r − 1, c + 1; going down-left means r + 1, c − 1. When the next move would leave the grid, step to the next diagonal and turn around." });
    for (let k = 0; k < m * n; k++) {
      t.op();
      res.push(g[r][c]);
      const [pr, pc, pu] = [r, c, up];
      let line: number, how: string;
      if (up) {
        if (c === n - 1) { r++; up = false; line = 9; how = "right edge: step down and turn to go down-left"; }
        else if (r === 0) { c++; up = false; line = 11; how = "top edge: step right and turn to go down-left"; }
        else { r--; c++; line = 13; how = "keep going up-right"; }
      } else {
        if (r === m - 1) { c++; up = true; line = 16; how = "bottom edge: step right and turn to go up-right"; }
        else if (c === 0) { r++; up = true; line = 18; how = "left edge: step down and turn to go up-right"; }
        else { r++; c--; line = 20; how = "keep going down-left"; }
      }
      const turned = pu !== up;
      const ask = turned && asked < 3 && k < m * n - 1 ? (asked++, { ask: { q: `At (${pr}, ${pc}) going ${pu ? "up-right" : "down-left"}. Where next?`, options: [`(${r}, ${c})`, `(${pr + (pu ? -1 : 1)}, ${pc + (pu ? 1 : -1)})`].filter((o, q, a) => a.indexOf(o) === q), answer: 0 } }) : {};
      const last = k === m * n - 1;
      t.step({ ...ask, title: `Take ${g[pr][pc]}`, line: last ? 6 : line, array: [], board: { rows: g, labels: true, tones: { ...seen, [key(pr, pc)]: "found", ...(last ? {} : { [key(r, c)]: "compare" }) } }, ...resultPanel(res), vars: { r: pr, c: pc, up: pu },
        message: last ? `Take ${g[pr][pc]}, the last cell.` : `Take ${g[pr][pc]} at (${pr}, ${pc}). ${how[0].toUpperCase()}${how.slice(1)}, to (${r}, ${c}).` });
      seen[key(pr, pc)] = "visited";
    }
    t.step({ title: "Answer", line: 21, array: [], board: { rows: g, labels: true, tones: seen }, ...resultPanel(res), vars: { answer: JSON.stringify(res) }, done: "found",
      message: `[${res.join(", ")}], with only r, c and a direction: no temporary lists.` });
  },
};

export const approaches = { lists: perDiagonal, bounce };

export const growth = measureGrowth(
  [{ approach: perDiagonal, slot: 1 }, { approach: bounce, slot: 2 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c))) }),
  [2, 4, 6, 8, 10, 12],
);
