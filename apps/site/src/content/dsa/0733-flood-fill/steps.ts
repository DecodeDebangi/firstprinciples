import type { Approach, InputField, Prepared, Tone } from "@firstprinciples/ui";
import { parseGrid, gridText, gridError } from "../../concepts/35-grids/steps";

export type Input = { image: string; sr: number; sc: number; color: number };
export const example: Input = { image: "2 2 0 1 / 2 0 2 2 / 2 2 2 0 / 1 0 2 1", sr: 2, sc: 1, color: 7 };
export const fields: InputField[] = [
  { key: "image", label: "image (rows split by /)", kind: "raw" },
  { key: "sr", label: "start row", kind: "number" },
  { key: "sc", label: "start column", kind: "number" },
  { key: "color", label: "new colour", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.image);
  const e = gridError(g, 5, 6);
  if (e) return { error: e };
  if ([...g.flat(), raw.color].some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return { error: "Use colours 0 to 9." };
  if (!Number.isInteger(raw.sr) || !Number.isInteger(raw.sc) || raw.sr < 0 || raw.sc < 0 || raw.sr >= g.length || raw.sc >= g[0].length) return { error: `The start must be inside the image: row 0 to ${g.length - 1}, column 0 to ${g[0].length - 1}.` };
  return { input: { ...raw, image: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const k = (r: number, c: number) => `${r},${c}`;
const board = (g: number[][], tones: Record<string, Tone> = {}) => ({ rows: g.map((r) => r.map(String)), tones, labels: true });
const text = (g: number[][]) => g.map((r) => r.join(" ")).join(" / ");

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Depth-first",
  code: `DIRS ← [(1, 0), (-1, 0), (0, 1), (0, -1)]
function floodFill(image, sr, sc, color)
    old ← image[sr][sc]
    if old = color
        return image  // nothing would change
    function fill(r, c)
        if (r, c) is off image or image[r][c] ≠ old
            return
        image[r][c] ← color
        for each (dr, dc) in DIRS
            fill(r + dr, c + dc)
    fill(sr, sc)
    return image
`,
  run({ image, sr, sc, color }, t) {
    const g = parseGrid(image), R = g.length, C = g[0].length, old = g[sr][sc];
    const painted: Record<string, Tone> = {};
    const stack: string[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: board(g, { [k(sr, sc)]: "compare" }), vars: { old, color }, message: `The start pixel has colour ${old}. Repaint it, and every pixel of colour ${old} joined to it up, down, left or right, with ${color}.` });
    if (old === color) { t.step({ title: "No change", line: 5, array: [], board: board(g), vars: { answer: text(g) }, done: "found", message: `The new colour is already ${color}: nothing changes. (Without this check, the fill would never stop.)` }); return; }
    const fill = (r: number, c: number) => {
      t.op();
      if (r < 0 || c < 0 || r >= R || c >= C || g[r][c] !== old) return;
      let ask: Ask = {};
      if (asked < 2 && stack.length > 1) { asked++; const nb = DIRS.map(([dr, dc]) => [r + dr, c + dc]).filter(([x, y]) => x >= 0 && y >= 0 && x < R && y < C && g[x][y] === old).length; const opts = [`${nb}`, `${nb + 1}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Pixel (${r}, ${c}) is about to be painted. How many of its neighbours still have colour ${old}?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      g[r][c] = color; painted[k(r, c)] = "settled";
      stack.push(`fill(${r}, ${c})`);
      t.step({ ...ask, title: `Paint (${r}, ${c})`, line: 9, array: [], board: board(g, { ...painted, [k(r, c)]: "found" }), stack: [...stack], vars: { row: r, col: c }, message: `(${r}, ${c}) had colour ${old}: paint it ${color}, then try its four neighbours.` });
      for (const [dr, dc] of DIRS) fill(r + dr, c + dc);
      stack.pop();
    };
    fill(sr, sc);
    t.step({ title: "Answer", line: 13, array: [], board: board(g, painted), stack: [], vars: { answer: text(g) }, done: "found", message: `${Object.keys(painted).length} pixels repainted. Each pixel is painted at most once and checked from its four neighbours: O(rows × cols).` });
  },
};

const bfs: Approach<Input> = {
  id: "bfs",
  name: "Breadth-first",
  code: `function floodFill(image, sr, sc, color)
    old ← image[sr][sc]
    if old = color
        return image
    image[sr][sc] ← color, queue ← [(sr, sc)]
    while queue not empty
        (r, c) ← queue.popFront()
        for each neighbour (x, y) inside the image
            if image[x][y] = old
                image[x][y] ← color  // paint now
                queue.push((x, y))
    return image
`,
  run({ image, sr, sc, color }, t) {
    const g = parseGrid(image), R = g.length, C = g[0].length, old = g[sr][sc];
    const painted: Record<string, Tone> = {};
    t.step({ title: "Start", line: 2, array: [], board: board(g, { [k(sr, sc)]: "compare" }), vars: { old, color }, message: `Spread out from the start in rings: paint a pixel when it joins the queue, so it's never queued twice.` });
    if (old === color) { t.step({ title: "No change", line: 4, array: [], board: board(g), vars: { answer: text(g) }, done: "found", message: `The new colour is already ${color}: nothing changes.` }); return; }
    g[sr][sc] = color; painted[k(sr, sc)] = "settled";
    const q: [number, number][] = [[sr, sc]];
    const qv = () => [...q].reverse().map(([a, b]) => `(${a}, ${b})`);
    t.step({ title: `Paint (${sr}, ${sc})`, line: 5, array: [], board: board(g, { ...painted, [k(sr, sc)]: "found" }), stack: qv(), stackTitle: "Queue, front on top", vars: {}, message: `Paint the start ${color} and queue it.` });
    while (q.length) {
      const [r, c] = q.shift()!;
      const fresh: string[] = [];
      for (const [dr, dc] of DIRS) { const x = r + dr, y = c + dc; t.op(); if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] === old) { g[x][y] = color; painted[k(x, y)] = "settled"; q.push([x, y]); fresh.push(k(x, y)); } }
      t.step({ title: `From (${r}, ${c})`, line: fresh.length ? 10 : 7, array: [], board: board(g, { ...painted, [k(r, c)]: "compare", ...Object.fromEntries(fresh.map((x) => [x, "found" as Tone])) }), stack: qv(), stackTitle: "Queue, front on top", vars: { row: r, col: c },
        message: fresh.length ? `From (${r}, ${c}): ${fresh.map((x) => `(${x.replace(",", ", ")})`).join(", ")} had colour ${old}. Paint and queue them.` : `(${r}, ${c}) has no unpainted neighbours of colour ${old}.` });
    }
    t.step({ title: "Answer", line: 12, array: [], board: board(g, painted), vars: { answer: text(g) }, done: "found", message: `${Object.keys(painted).length} pixels repainted: O(rows × cols), the same work as depth-first, without deep recursion.` });
  },
};

export const approaches = { dfs, bfs };
