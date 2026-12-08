import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 3 };
export const fields: InputField[] = [{ key: "n", label: "n (1 to 3)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 3) return { error: "Use n from 1 to 3: n = 4 already makes placing pieces 42 calls." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

type Cell = [number, number];
/** Every piece that could cover a cell in column c: two dominoes upright or flat, and four L shapes in columns c and c + 1. */
const shapes = (c: number): { name: string; mark: string; cells: Cell[] }[] => [
  { name: "an upright domino", mark: "|", cells: [[0, c], [1, c]] },
  { name: "a flat domino on top", mark: "=", cells: [[0, c], [0, c + 1]] },
  { name: "a flat domino below", mark: "=", cells: [[1, c], [1, c + 1]] },
  { name: "an L missing the bottom right", mark: "◤", cells: [[0, c], [1, c], [0, c + 1]] },
  { name: "an L missing the top right", mark: "◣", cells: [[0, c], [1, c], [1, c + 1]] },
  { name: "an L missing the bottom left", mark: "◥", cells: [[0, c], [0, c + 1], [1, c + 1]] },
  { name: "an L missing the top left", mark: "◢", cells: [[1, c], [0, c + 1], [1, c + 1]] },
];

const place: Approach<Input> = {
  id: "place",
  name: "Place pieces one by one",
  code: `function numTilings(n)
    return fill(empty 2 × n board)
function fill(board)
    if board is full
        return 1
    cell ← first empty cell, column by column
    ways ← 0
    for each piece shape covering cell
        if it fits on empty cells
            place it
            ways ← ways + fill(board)
            remove it
    return ways
`,
  run({ n }, t) {
    const g: (number | string)[][] = [Array(n).fill(""), Array(n).fill("")];
    const tree = new CallTree(), label = new Map<string, string>();
    let found = 0, calls = 0, pieces = 0;
    const view = (hl: Record<string, Tone>) => {
      const tones: Record<string, Tone> = {};
      for (let r = 0; r < 2; r++) for (let c = 0; c < n; c++) if (g[r][c] !== "") tones[`${r},${c}`] = "settled";
      return { title: "the 2 × n board (numbers are pieces)", rows: g.map((r) => [...r]), colLabels: Array.from({ length: n }, (_, c) => c), tones: { ...tones, ...hl } };
    };
    const go = (parent: string | null, mark: string, what: string, last: Cell[]): void => {
      calls++;
      const id = tree.add(parent, mark);
      label.set(id, parent === null ? "fill(empty)" : `fill(+${mark})`);
      const lastHl = Object.fromEntries(last.map(([r, c]) => [`${r},${c}`, "found" as Tone]));
      let first: Cell | null = null;
      for (let c = 0; c < n && !first; c++) for (let r = 0; r < 2; r++) if (g[r][c] === "") { first = [r, c]; break; }
      if (!first) {
        found++;
        tree.log({ id, kind: "solution", line: 5, title: `Tiling ${found}`, note: "✓", grid: view(lastHl), vars: { found },
          message: `${what}The board is full: tiling number ${found}.` });
        return;
      }
      const [fr, fc] = first;
      const fits = shapes(fc).filter((s) => s.cells.some(([r, c]) => r === fr && c === fc) && s.cells.every(([r, c]) => c < n && g[r][c] === ""));
      t.op();
      if (!fits.length) {
        tree.log({ id, kind: "prune", line: 9, title: "Stuck", note: "✗", grid: view({ ...lastHl, [`${fr},${fc}`]: "miss" }), vars: { found },
          message: `${what}The first empty cell, row ${fr} column ${fc}, can't be covered by any piece: dead end, 0 tilings this way.` });
        return;
      }
      tree.log({ id, kind: "call", line: 8, title: parent === null ? "Empty board" : `Place ${mark}`, grid: view({ ...lastHl, [`${fr},${fc}`]: "active" }), vars: { found },
        message: `${what}The first empty cell is row ${fr}, column ${fc}. ${fits.length} piece${fits.length > 1 ? "s fit" : " fits"} there: ${fits.map((s) => s.name).join("; ")}. Try each.` });
      for (const s of fits) {
        pieces++;
        for (const [r, c] of s.cells) g[r][c] = pieces;
        go(id, s.mark, `Place ${s.name} as piece ${pieces}. `, s.cells);
        for (const [r, c] of s.cells) g[r][c] = "";
        pieces--;
      }
    };
    go(null, "start", "", []);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: view({}), vars: { n },
        message: `Fill a 2 × ${n} board with dominoes (2 cells) and L-shaped trominoes (3 cells). Always cover the first empty cell, column by column, with every piece that fits there. Each node is the piece just placed; green leaves are finished tilings, red ones dead ends.` },
      finish: (gr) => ({ line: 2, title: `Answer ${found}`, grid: gr, vars: { answer: found, calls }, done: "found",
        message: `${found} tilings, found one at a time in ${calls} calls. The number of tilings more than doubles with each column, and so do the calls.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const states: Approach<Input> = {
  id: "states",
  name: "Flat or jagged edge",
  code: `function numTilings(n)
    full ← array of n + 1, all 0  // flat edge
    jag ← array of n + 1, all 0  // + 1 cell
    full[0] ← 1
    for i ← 1 to n
        full[i] ← full[i - 1]  // upright domino
        jag[i] ← full[i - 1]  // an L sticks out
        if i ≥ 2
            full[i] += full[i - 2]  // two flat ones
            full[i] += 2 * jag[i - 2]  // an L
            jag[i] += jag[i - 1]  // a flat one
    return full[n]
`,
  run({ n }, t) {
    const full: (number | string)[] = Array(n + 1).fill(""), jag: (number | string)[] = Array(n + 1).fill("");
    const F = (i: number) => full[i] as number, J = (i: number) => jag[i] as number;
    full[0] = 1; jag[0] = 0;
    const grid = (hl: Record<string, Tone> = {}) => ({ title: "counts for the first i columns", rows: [full.slice(), jag.slice()], rowLabels: ["full", "jag"], colLabels: full.map((_, i) => i), tones: hl });
    /** The shape the count is for: the first i columns filled, plus the top cell of column i if jagged. */
    const shape = (i: number, jagged: boolean) => {
      const w = n + 1, tones: Record<string, Tone> = {};
      for (let c = 0; c < i; c++) { tones[`0,${c}`] = "settled"; tones[`1,${c}`] = "settled"; }
      if (jagged && i < w) tones[`0,${i}`] = "found";
      return { rows: [Array(w).fill("·"), Array(w).fill("·")], tones };
    };
    let asked = 0;
    t.step({ title: "Start", line: 4, array: [], board: shape(0, false), grid: grid({ "0,0": "found" }), vars: { n },
      message: `Two kinds of edge can appear while filling from the left. full[i]: the first i columns filled, a flat edge. jag[i]: the same plus one extra cell sticking out of column i (top; the bottom version is a mirror image with the same count). An empty board is one way: full[0] = 1.` });
    for (let i = 1; i <= n; i++) {
      t.op();
      const f = F(i - 1) + (i >= 2 ? F(i - 2) + 2 * J(i - 2) : 0);
      let ask: Ask = {};
      if (asked < 2 && i >= 2) { asked++; ask = { ask: { q: `full[${i - 1}] = ${F(i - 1)}, full[${i - 2}] = ${F(i - 2)}, jag[${i - 2}] = ${J(i - 2)}. What is full[${i}]?`, ...pick(f, F(i - 1) + F(i - 2), asked) } }; }
      full[i] = f;
      const hlF: Record<string, Tone> = { [`0,${i}`]: "found", [`0,${i - 1}`]: "compare" };
      if (i >= 2) { hlF[`0,${i - 2}`] = "compare"; hlF[`1,${i - 2}`] = "compare"; }
      t.step({ ...ask, title: `full[${i}] = ${f}`, line: i >= 2 ? 10 : 6, array: [], board: shape(i, false), grid: grid(hlF), vars: { i, "full[i]": f },
        message: i >= 2
          ? `A flat edge at ${i} ends with one of: an upright domino on full[${i - 1}] (${F(i - 1)}), two flat dominoes on full[${i - 2}] (${F(i - 2)}), or an L filling a jagged edge, top or bottom: 2 × jag[${i - 2}] = ${2 * J(i - 2)}. Total ${f}.`
          : `One column can only be filled by an upright domino: full[1] = full[0] = 1.` });
      t.op();
      const j = F(i - 1) + (i >= 2 ? J(i - 1) : 0);
      jag[i] = j;
      t.step({ title: `jag[${i}] = ${j}`, line: i >= 2 ? 11 : 7, array: [], board: shape(i, true), grid: grid({ [`1,${i}`]: "found", [`0,${i - 1}`]: "compare", ...(i >= 2 ? { [`1,${i - 1}`]: "compare" } : {}) }), vars: { i, "jag[i]": j },
        message: i >= 2
          ? `A cell sticking out of column ${i} comes from an L placed on a flat edge, full[${i - 1}] (${F(i - 1)}), or a flat domino placed on the opposite jagged edge, jag[${i - 1}] (${J(i - 1)}). Total ${j}.`
          : `The only way to stick one cell out of column 1: an L over column 0 and the top of column 1. jag[1] = 1.` });
    }
    const ans = F(n);
    t.step({ title: `Answer ${ans}`, line: 12, array: [], board: shape(n, false), grid: grid({ [`0,${n}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `full[${n}] = ${ans} ways to tile a 2 × ${n} board. Two numbers per column: O(n) time; keeping only the last few makes it O(1) space.` });
  },
};

export const approaches = { place, states };

export const growth = measureGrowth(
  [{ approach: place, slot: 1 }, { approach: states, slot: 3 }],
  (n) => ({ n }),
  [1, 2, 3, 4, 5, 6, 7],
);
