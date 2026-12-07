import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows of 0s and 1s separated by spaces; the grid is square. */
export type Input = { map: string };
export const example: Input = { map: "1100 1001 0011 0100" };
export const fields: InputField[] = [{ key: "map", label: "square map (rows of 0/1)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const rows = raw.map.trim().split(/[\s/]+/).map((r) => r.replace(/,/g, "")).filter(Boolean);
  if (!rows.length) return { error: "Type at least one row, like 10." };
  if (rows.some((r) => !/^[01]+$/.test(r))) return { error: "Rows may only contain 0 (water) and 1 (land)." };
  if (rows.some((r) => r.length !== rows.length)) return { error: "The map must be square: as many rows as columns." };
  if (rows.length > 5) return { error: "Use at most 5 × 5 so the map fits." };
  return { input: { map: rows.join(" ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const parse = (m: string) => m.split(" ").map((r) => r.split("").map(Number));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const k = (r: number, c: number) => `${r},${c}`;
function boardOf(g: number[][], extra: Record<string, Tone> = {}, show?: (r: number, c: number) => string) {
  const tones: Record<string, Tone> = {};
  g.forEach((row, r) => row.forEach((v, c) => { if (!v) tones[k(r, c)] = "discard"; }));
  return { rows: g.map((row, r) => row.map((v, c) => (show ? show(r, c) : String(v)))), tones: { ...tones, ...extra }, labels: true };
}
function flood(g: number[][], r0: number, c0: number, op: () => void) {
  const n = g.length, seen = new Set([k(r0, c0)]), q: [number, number][] = [[r0, c0]];
  while (q.length) { const [r, c] = q.shift()!; op(); for (const [dr, dc] of DIRS) { const x = r + dr, y = c + dc; if (x >= 0 && y >= 0 && x < n && y < n && g[x][y] && !seen.has(k(x, y))) { seen.add(k(x, y)); q.push([x, y]); } } }
  return seen;
}

const each: Approach<Input> = {
  id: "each",
  name: "Flip each 0 and measure",
  code: `function largestIsland(grid)
    best ← size of the largest island as it is
    for each cell (r, c) holding 0
        grid[r][c] ← 1
        best ← max(best, size of island at (r, c))
        grid[r][c] ← 0
    return best
`,
  run({ map }, t) {
    const g = parse(map), n = g.length;
    let best = 0;
    const done = new Set<string>();
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (g[r][c] && !done.has(k(r, c))) { const s = flood(g, r, c, () => t.op()); s.forEach((x) => done.add(x)); best = Math.max(best, s.size); }
    t.step({ title: "As it is", line: 2, array: [], board: boardOf(g), vars: { best }, message: `Without flipping anything, the largest island has ${best} cell${best === 1 ? "" : "s"}. Now try turning each 0 into land and measure the island it makes.` });
    let asked = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (g[r][c]) continue;
      g[r][c] = 1;
      const s = flood(g, r, c, () => t.op());
      g[r][c] = 0;
      let ask: Ask = {};
      if (asked < 2 && s.size > 2) { asked++; const opts = [`${s.size}`, `${s.size - 1}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Flip (${r}, ${c}) to land. How big is its island?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      const was = best; best = Math.max(best, s.size);
      t.step({ ...ask, title: `Flip (${r}, ${c})`, line: 5, array: [], board: boardOf(g, { ...Object.fromEntries([...s].map((x) => [x, "compare" as Tone])), [k(r, c)]: "found" }), vars: { size: s.size, best }, message: `Flipping (${r}, ${c}) makes an island of ${s.size}${s.size > was ? ", a new best" : ""}. The whole island was measured again from scratch.` });
    }
    t.step({ title: "Answer", line: 7, array: [], board: boardOf(g), vars: { answer: best }, done: "found", message: `The largest possible island has ${best} cells. Each of up to n² zeros re-measured an island of up to n² cells: O(n⁴).` });
  },
};

const label: Approach<Input> = {
  id: "label",
  name: "Label islands, then check each 0",
  code: `function largestIsland(grid)
    size ← empty map, id ← 2
    for each land cell (r, c) not yet labelled
        size[id] ← flood (r, c), writing id into it
        id += 1
    best ← max of size, or 0 if there's no land
    for each cell (r, c) holding 0
        ids ← distinct labels of its 4 neighbours
        best ← max(best, 1 + total size of ids)
    return best
`,
  run({ map }, t) {
    const g = parse(map), n = g.length;
    const lab = g.map((row) => row.map(() => 0));
    const size = new Map<number, number>();
    let id = 2;
    const shown = (r: number, c: number) => (lab[r][c] ? String.fromCharCode(63 + lab[r][c]) : g[r][c] ? "1" : "0");
    const tone = (i: number): Tone => (i % 2 ? "settled" : "side-a");
    const tones = () => { const o: Record<string, Tone> = {}; lab.forEach((row, r) => row.forEach((v, c) => { if (v) o[k(r, c)] = tone(v); })); return o; };
    const sizes = () => ({ title: "island sizes", entries: [...size].map(([i, s]) => [String.fromCharCode(63 + i), String(s)] as [string, string]) });
    t.step({ title: "Plan", line: 2, array: [], board: boardOf(g), map: sizes(), vars: {}, message: `First give every island a letter and remember its size. Then a 0 that's flipped joins exactly the islands touching it, so its new size is 1 plus their sizes, with no re-measuring.` });
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (g[r][c] && !lab[r][c]) {
      const s = flood(g, r, c, () => t.op());
      s.forEach((x) => { const [a, b] = x.split(",").map(Number); lab[a][b] = id; });
      size.set(id, s.size);
      t.step({ title: `Island ${String.fromCharCode(63 + id)}`, line: 4, array: [], board: boardOf(g, tones(), shown), map: { ...sizes(), highlight: String.fromCharCode(63 + id) }, vars: { size: s.size }, message: `Flood from (${r}, ${c}): island ${String.fromCharCode(63 + id)} has ${s.size} cell${s.size === 1 ? "" : "s"}.` });
      id++;
    }
    let best = Math.max(0, ...size.values()), asked = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (g[r][c]) continue;
      const ids = new Set<number>();
      for (const [dr, dc] of DIRS) { t.op(); const x = r + dr, y = c + dc; if (x >= 0 && y >= 0 && x < n && y < n && lab[x][y]) ids.add(lab[x][y]); }
      const total = 1 + [...ids].reduce((a, i) => a + size.get(i)!, 0);
      let ask: Ask = {};
      if (asked < 3 && ids.size >= 2) { asked++; const wrong = 1 + [...ids].reduce((a, i) => a + size.get(i)!, 0) - size.get([...ids][0])!; const opts = [`${total}`, `${wrong}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `(${r}, ${c}) touches islands ${[...ids].map((i) => String.fromCharCode(63 + i)).join(" and ")}. How big is the island if it's flipped?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      const was = best; best = Math.max(best, total);
      t.step({ ...ask, title: `Try (${r}, ${c})`, line: 9, array: [], board: boardOf(g, { ...tones(), [k(r, c)]: "found" }, shown), map: sizes(), vars: { size: total, best },
        message: ids.size ? `(${r}, ${c}) touches ${[...ids].map((i) => `${String.fromCharCode(63 + i)} (${size.get(i)})`).join(" and ")}: 1 + ${[...ids].map((i) => size.get(i)).join(" + ")} = ${total}${total > was ? ", a new best" : ""}.` : `(${r}, ${c}) touches no island: just 1.` });
    }
    t.step({ title: "Answer", line: 10, array: [], board: boardOf(g, tones(), shown), map: sizes(), vars: { answer: best }, done: "found", message: `The largest possible island has ${best} cells. One flood over the map, then four lookups per 0: O(n²).` });
  },
};

export const approaches = { each, label };

export const growth = measureGrowth(
  [{ approach: each, slot: 1 }, { approach: label, slot: 2 }],
  (n) => ({ map: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r + c) % 3 ? "1" : "0")).join("")).join(" ") }),
  [4, 6, 8, 10],
);
