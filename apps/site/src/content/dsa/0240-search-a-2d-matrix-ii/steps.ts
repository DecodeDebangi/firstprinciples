import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, key, parseGrid } from "../../concepts/35-grids/steps";

export type Input = { grid: string; target: number };

export const example: Input = { grid: "1 4 7 11 / 2 5 8 12 / 3 6 9 16 / 10 13 14 17", target: 13 };

export const fields: InputField[] = [
  { key: "grid", label: "grid (rows split by /)", kind: "raw" },
  { key: "target", label: "target", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 5, 5);
  if (e) return { error: e };
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) {
    if (c && g[r][c] <= g[r][c - 1]) return { error: "Each row must increase from left to right." };
    if (r && g[r][c] <= g[r - 1][c]) return { error: "Each column must increase from top to bottom." };
  }
  return { input: { grid: gridText(g), target: raw.target } };
}

const scan: Approach<Input> = {
  id: "scan",
  name: "Check every cell",
  code: `function searchMatrix(grid, target)
    for each row in grid
        for each v in row
            if v = target
                return true
    return false
`,
  run({ grid, target }, t) {
    const g = parseGrid(grid);
    const seen: Record<string, Tone> = {};
    t.step({ title: "Start", line: 2, array: [], board: { rows: g, labels: true }, vars: { target }, message: `Ignore the order and compare every cell with ${target}, row by row.` });
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[0].length; c++) {
        t.op();
        if (g[r][c] === target) { t.step({ title: `Found (${r}, ${c})`, line: 5, array: [], board: { rows: g, labels: true, tones: { ...seen, [key(r, c)]: "found" } }, vars: { r, c, answer: true }, done: "found", message: `${target} is at row ${r}, column ${c}: true, after ${Object.keys(seen).length + 1} cells. O(m·n) in the worst case.` }); return; }
        seen[key(r, c)] = "visited";
      }
      t.step({ title: `Row ${r}`, line: 3, array: [], board: { rows: g, labels: true, tones: { ...seen } }, vars: { r }, message: `Row ${r} doesn't hold ${target}.` });
    }
    t.step({ title: "Answer", line: 6, array: [], board: { rows: g, labels: true, tones: seen }, vars: { answer: false }, done: "notfound", message: `false: ${target} isn't in the grid. All ${g.length * g[0].length} cells checked.` });
  },
};

const staircase: Approach<Input> = {
  id: "stairs",
  name: "Start top-right, step left or down",
  code: `function searchMatrix(grid, target)
    r ← 0, c ← cols - 1  // top-right corner
    while r < rows and c ≥ 0
        v ← grid[r][c]
        if v = target
            return true
        else if v > target
            c -= 1  // the whole column is too big
        else
            r += 1  // the whole row is too small
    return false
`,
  run({ grid, target }, t) {
    const g = parseGrid(grid), R = g.length, C = g[0].length;
    let r = 0, c = C - 1, asked = 0;
    const gone: Record<string, Tone> = {};
    t.step({ title: "Start", line: 2, array: [], board: { rows: g, labels: true, tones: { [key(r, c)]: "active" } }, vars: { r, c, target },
      message: "From the top-right corner, left is smaller and down is bigger. So one comparison rules out a whole column or a whole row." });
    while (r < R && c >= 0) {
      t.op();
      const v = g[r][c];
      if (v === target) { t.step({ title: `Found (${r}, ${c})`, line: 6, array: [], board: { rows: g, labels: true, tones: { ...gone, [key(r, c)]: "found" } }, vars: { r, c, answer: true }, done: "found", message: `grid[${r}][${c}] = ${target}: true. At most rows + columns steps: O(m + n).` }); return; }
      const big = v > target;
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `grid[${r}][${c}] = ${v}, target ${target}. What can you rule out?`, options: [`Column ${c}: step left`, `Row ${r}: step down`], answer: big ? 0 : 1 } }; }
      if (big) for (let k = r; k < R; k++) gone[key(k, c)] = "discard"; else for (let k = 0; k <= c; k++) gone[key(r, k)] = "discard";
      t.step({ ...ask, title: big ? `Drop col ${c}` : `Drop row ${r}`, line: big ? 8 : 10, array: [], board: { rows: g, labels: true, tones: { ...gone, [key(r, c)]: "miss" } }, vars: { r: big ? r : r + 1, c: big ? c - 1 : c },
        message: big ? `${v} > ${target}. Everything below ${v} in column ${c} is even bigger, so the column is out. Step left.` : `${v} < ${target}. Everything left of ${v} in row ${r} is even smaller, so the row is out. Step down.` });
      if (big) c--; else r++;
    }
    t.step({ title: "Answer", line: 11, array: [], board: { rows: g, labels: true, tones: gone }, vars: { answer: false }, done: "notfound", message: `Walked off the grid: ${target} isn't there. false.` });
  },
};

export const approaches = { scan, stairs: staircase };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: staircase, slot: 2 }],
  (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c).join(" ")).join(" / "), target: -1 }),
  [4, 8, 16, 32],
);
