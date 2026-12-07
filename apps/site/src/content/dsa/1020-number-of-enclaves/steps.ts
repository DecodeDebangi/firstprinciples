import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows of 0s and 1s separated by spaces. */
export type Input = { map: string };
export const example: Input = { map: "00010 01100 01011 00000" };
export const fields: InputField[] = [{ key: "map", label: "map (rows of 0/1, space-separated)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const rows = raw.map.trim().split(/[\s/]+/).map((r) => r.replace(/,/g, "")).filter(Boolean);
  if (!rows.length) return { error: "Type at least one row, like 0110." };
  if (rows.some((r) => !/^[01]+$/.test(r))) return { error: "Rows may only contain 0 (sea) and 1 (land)." };
  if (rows.some((r) => r.length !== rows[0].length)) return { error: "Every row must be the same length." };
  if (rows.length > 5 || rows[0].length > 6) return { error: "Use at most 5 rows of 6 so the map fits." };
  return { input: { map: rows.join(" ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const parse = (map: string) => map.split(" ").map((r) => r.split("").map(Number));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const k = (r: number, c: number) => `${r},${c}`;
function boardOf(g: number[][], extra: Record<string, Tone> = {}) {
  const tones: Record<string, Tone> = {};
  g.forEach((row, r) => row.forEach((v, c) => { if (!v) tones[k(r, c)] = "discard"; }));
  return { rows: g.map((row) => row.map(String)), tones: { ...tones, ...extra }, labels: true };
}

const each: Approach<Input> = {
  id: "each",
  name: "Search from every land cell",
  code: `function numEnclaves(grid)
    count ← 0
    for each land cell (r, c)
        region ← all land reachable from (r, c)
        if no cell of region is on the border
            count += 1  // can't walk off
    return count
`,
  run({ map }, t) {
    const g = parse(map), R = g.length, C = g[0].length;
    const onEdge = (r: number, c: number) => r === 0 || c === 0 || r === R - 1 || c === C - 1;
    const kept: Record<string, Tone> = {};
    let count = 0, asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: boardOf(g), vars: { enclaves: 0 }, message: `A land cell counts if you can't walk off the map from it (moving up, down, left, right on land). Check each land cell by exploring everything it connects to.` });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (!g[r][c]) continue;
      const seen = new Set([k(r, c)]), q: [number, number][] = [[r, c]];
      let edge = false;
      while (q.length) { const [a, b] = q.shift()!; t.op(); if (onEdge(a, b)) edge = true; for (const [dr, dc] of DIRS) { const x = a + dr, y = b + dc; if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] && !seen.has(k(x, y))) { seen.add(k(x, y)); q.push([x, y]); } } }
      let ask: Ask = {};
      if (asked < 2 && count + Object.keys(kept).length > 0) { asked++; const opts = ["Yes, count it", "No, it can walk off"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Land at row ${r}, column ${c}: does it count?`, options: o2, answer: o2.indexOf(opts[edge ? 1 : 0]) } }; }
      if (!edge) count++;
      kept[k(r, c)] = edge ? "visited" : "settled";
      const region = Object.fromEntries([...seen].map((x) => [x, "compare" as Tone]));
      t.step({ ...ask, title: `(${r}, ${c})`, line: edge ? 5 : 6, array: [], board: boardOf(g, { ...kept, ...region, [k(r, c)]: edge ? "miss" : "found" }), vars: { enclaves: count, explored: seen.size },
        message: `From (${r}, ${c}) the search reaches ${seen.size} land cell${seen.size > 1 ? "s" : ""}. ${edge ? "One is on the border, so it can walk off: don't count it." : `None is on the border: count it (${count}).`}` });
    }
    t.step({ title: "Answer", line: 7, array: [], board: boardOf(g, kept), vars: { answer: count }, done: "found", message: `${count} land cell${count === 1 ? "" : "s"} can't walk off. But each land cell explored its whole region again: O((rows × cols)²).` });
  },
};

const border: Approach<Input> = {
  id: "border",
  name: "Flood from the border",
  code: `DIRS ← [(1, 0), (-1, 0), (0, 1), (0, -1)]
function numEnclaves(grid)
    function sink(r, c)
        if (r, c) is off the map or not land
            return
        grid[r][c] ← 0  // can walk off: not counted
        for each (dr, dc) in DIRS
            sink(r + dr, c + dc)
    for each cell (r, c) on the border
        sink(r, c)
    return the number of 1s left in grid
`,
  run({ map }, t) {
    const g = parse(map), R = g.length, C = g[0].length;
    const gone: Record<string, Tone> = {};
    const stack: string[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 9, array: [], board: boardOf(g), vars: {}, message: `Turn it around: anything that can walk off is connected to land on the border. Flood from every border land cell and remove what the flood reaches; whatever land is left is the answer.` });
    const sink = (r: number, c: number) => {
      t.op();
      if (r < 0 || c < 0 || r >= R || c >= C || !g[r][c] || gone[k(r, c)]) return;
      gone[k(r, c)] = "visited";
      stack.push(`sink(${r}, ${c})`);
      t.step({ title: `Sink (${r}, ${c})`, line: 6, array: [], board: boardOf(g, { ...gone, [k(r, c)]: "miss" }), stack: [...stack], vars: { row: r, col: c }, message: `(${r}, ${c}) is joined to the border, so its walkers can leave: remove it, then try its four neighbours.` });
      for (const [dr, dc] of DIRS) sink(r + dr, c + dc);
      stack.pop();
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (r !== 0 && c !== 0 && r !== R - 1 && c !== C - 1) continue;
      t.op();
      if (g[r][c] && !gone[k(r, c)]) {
        let ask: Ask = {};
        if (asked < 1 && Object.keys(gone).length) { asked++; const opts = ["Flood it: it's on the border", "Skip it: it might be enclosed"]; ask = { ask: { q: `Border cell (${r}, ${c}) is land nobody has removed. What now?`, options: opts, answer: 0 } }; }
        t.step({ ...ask, title: `Border (${r}, ${c})`, line: 10, array: [], board: boardOf(g, { ...gone, [k(r, c)]: "compare" }), stack: [], vars: { row: r, col: c }, message: `(${r}, ${c}) is land on the border: start a flood from it.` });
        sink(r, c);
      }
    }
    const left: Record<string, Tone> = {};
    let count = 0;
    g.forEach((row, r) => row.forEach((v, c) => { t.op(); if (v && !gone[k(r, c)]) { count++; left[k(r, c)] = "found"; } }));
    t.step({ title: "Answer", line: 11, array: [], board: boardOf(g, { ...gone, ...left }), vars: { answer: count }, done: "found", message: `${count} land cell${count === 1 ? " is" : "s are"} left, none reachable from the border. Every cell is visited a constant number of times: O(rows × cols).` });
  },
};

export const approaches = { each, border };

export const growth = measureGrowth(
  [{ approach: each, slot: 1 }, { approach: border, slot: 2 }],
  (n) => ({ map: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === 0 || c === 0 || r === n - 1 || c === n - 1 ? "0" : "1")).join("")).join(" ") }),
  [4, 6, 8, 10],
);
