import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { m: number; n: number; values: number[] };
export const example: Input = { m: 3, n: 4, values: [3, 0, 2, 6, 8, 1, 7, 9, 4] };
export const fields: InputField[] = [
  { key: "m", label: "rows m", kind: "number" },
  { key: "n", label: "columns n", kind: "number" },
  { key: "values", label: "list values", kind: "numbers", max: 30 },
];

export function prepare(raw: Input): Prepared<Input> {
  const { m, n, values } = raw;
  if (![m, n].every((x) => Number.isInteger(x) && x >= 1 && x <= 6)) return { error: "Rows and columns must be whole numbers from 1 to 6." };
  if (!values.length) return { error: "Give the list at least one value." };
  if (values.length > m * n) return { error: `The list can hold at most ${m * n} values for a ${m} × ${n} grid.` };
  if (values.some((v) => v < 0)) return { error: "Use values 0 or more, so the empty -1 cells stand out." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const board = (g: number[][], tones: Record<string, Tone>) => ({ rows: g.map((r) => r.map(String)), tones, labels: true });
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const NAMES = ["right", "down", "left", "up"];

const layers: Approach<Input> = {
  id: "layers",
  name: "Copy the list, fill layer by layer",
  code: `function spiralMatrix(m, n, head)
    vals ← the list's values
    grid ← m × n, all -1, k ← 0
    top ← 0, bottom ← m - 1
    left ← 0, right ← n - 1
    while top ≤ bottom and left ≤ right
        fill top row left→right, top += 1
        fill right column top→bottom, right -= 1
        fill bottom row right→left, bottom -= 1
        fill left column bottom→top, left += 1
    return grid  // each fill stops when k = length
`,
  run({ m, n, values }, t) {
    const g = Array.from({ length: m }, () => Array(n).fill(-1));
    let k = 0, top = 0, bottom = m - 1, left = 0, right = n - 1;
    t.op(values.length);
    t.step({ title: "Copy", line: 3, array: [], board: board(g, {}), vars: { values: values.length }, message: `Copy the ${values.length} values into an array, then fill the ${m} × ${n} grid one side of the ring at a time. Cells left over stay -1.` });
    const put = (cells: [number, number][], name: string, line: number) => {
      const tones: Record<string, Tone> = {};
      for (const [r, c] of cells) { t.op(); if (k < values.length) { g[r][c] = values[k++]; tones[`${r},${c}`] = "found"; } else tones[`${r},${c}`] = "discard"; }
      if (cells.length) t.step({ title: name, line, array: [], board: board(g, tones), vars: { top, bottom, left, right, placed: k }, message: `Fill the ${name} (${cells.length} cell${cells.length === 1 ? "" : "s"}).${k >= values.length ? " The list has run out, so the rest stay -1." : ""}` });
    };
    while (top <= bottom && left <= right) {
      put(Array.from({ length: right - left + 1 }, (_, i) => [top, left + i] as [number, number]), "top row", 7); top++;
      put(Array.from({ length: Math.max(0, bottom - top + 1) }, (_, i) => [top + i, right] as [number, number]), "right column", 8); right--;
      if (top <= bottom) { put(Array.from({ length: Math.max(0, right - left + 1) }, (_, i) => [bottom, right - i] as [number, number]), "bottom row", 9); bottom--; }
      if (left <= right) { put(Array.from({ length: Math.max(0, bottom - top + 1) }, (_, i) => [bottom - i, left] as [number, number]), "left column", 10); left++; }
    }
    t.step({ title: "Answer", line: 11, array: [], board: board(g, {}), vars: { answer: JSON.stringify(g) }, done: "found", message: `Every cell is visited once: O(m·n), plus O(L) extra space for the copied list.` });
  },
};

const turning: Approach<Input> = {
  id: "turn",
  name: "Walk the list, turn when blocked",
  code: `function spiralMatrix(m, n, head)
    grid ← m × n, all -1
    r ← 0, c ← 0, d ← 0  // right, down, left, up
    curr ← head
    while curr ≠ none
        grid[r][c] ← curr.val, curr ← curr.next
        nr, nc ← r + dr[d], c + dc[d]
        if outside the grid or grid[nr][nc] ≠ -1
            d ← (d + 1) mod 4  // turn right
        r, c ← r + dr[d], c + dc[d]
    return grid
`,
  run({ m, n, values }, t) {
    const g = Array.from({ length: m }, () => Array(n).fill(-1));
    let r = 0, c = 0, d = 0, asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: board(g, { "0,0": "active" }), vars: { dir: "right" }, message: "Walk the list and the grid together. Keep moving in one direction; when the next cell is outside the grid or already filled, turn right." });
    values.forEach((v, i) => {
      t.op();
      g[r][c] = v;
      const nr = r + DIRS[d][0], nc = c + DIRS[d][1];
      const blocked = nr < 0 || nr >= m || nc < 0 || nc >= n || g[nr][nc] !== -1;
      const last = i === values.length - 1;
      let ask: Ask = {};
      if (!last && asked < 3 && blocked) { asked++; const opts = [`Keep going ${NAMES[d]}`, `Turn to ${NAMES[(d + 1) % 4]}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${v} placed at (${r}, ${c}), heading ${NAMES[d]}. Next move?`, options: o2, answer: o2.indexOf(opts[1]) } }; }
      const tones: Record<string, Tone> = { [`${r},${c}`]: "found" };
      const turned = !last && blocked;
      if (turned) d = (d + 1) % 4;
      const pr = r, pc = c;
      if (!last) { r += DIRS[d][0]; c += DIRS[d][1]; tones[`${r},${c}`] = "active"; }
      t.step({ ...ask, title: `Place ${v}`, line: turned ? 9 : 10, array: [], board: board(g, tones), vars: { row: pr, col: pc, dir: NAMES[d] },
        message: last ? `Place ${v} at (${pr}, ${pc}). The list ends here.` : `Place ${v} at (${pr}, ${pc}).${turned ? ` The next cell ${NAMES[(d + 3) % 4]} is ${nr < 0 || nr >= m || nc < 0 || nc >= n ? "outside" : "filled"}, so turn ${NAMES[d]}.` : ""}` });
    });
    t.step({ title: "Answer", line: 11, array: [], board: board(g, {}), vars: { answer: JSON.stringify(g) }, done: "found", message: `${m * n - values.length} cell${m * n - values.length === 1 ? "" : "s"} stay -1. O(m·n) for the grid, and no copy of the list.` });
  },
};

export const approaches = { layers, turn: turning };

export const growth = measureGrowth(
  [{ approach: layers, slot: 1 }, { approach: turning, slot: 2 }],
  (n) => ({ m: n, n: n, values: Array.from({ length: n * n }, (_, i) => i) }),
  [2, 4, 6, 8],
);
