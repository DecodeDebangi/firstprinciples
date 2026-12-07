import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Nine rows of nine characters, digits or "." for a blank, split by "/". */
export type Input = { board: string };
export const example: Input = { board: "136489725 / 5..61.439 / 9.4537861 / 879264513 / 653.91.48 / 24185.976 / 362.7.154 / 49512.387 / 718345692" };
export const fields: InputField[] = [{ key: "board", label: "9 rows, . for blanks (split by /)", kind: "raw" }];

type G = number[][];
const parse = (s: string): G => s.split("/").map((r) => r.trim().split("").map((ch) => (ch === "." ? 0 : Number(ch))));
const text = (g: G) => g.map((r) => r.map((x) => (x ? String(x) : ".")).join("")).join(" / ");
const fits = (g: G, r: number, c: number, d: number, op: () => void) => {
  for (let i = 0; i < 9; i++) { op(); if (g[r][i] === d || g[i][c] === d) return false; }
  const br = r - (r % 3), bc = c - (c % 3);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { op(); if (g[br + i][bc + j] === d) return false; }
  return true;
};
const allowed = (g: G, r: number, c: number, op: () => void) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => fits(g, r, c, d, op));

function solvable(g: G): boolean {
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!g[r][c]) {
    for (const d of allowed(g, r, c, () => {})) { g[r][c] = d; if (solvable(g)) return true; g[r][c] = 0; }
    return false;
  }
  return true;
}

export function prepare(raw: Input): Prepared<Input> {
  const g = parse(raw.board);
  if (g.length !== 9 || g.some((r) => r.length !== 9)) return { error: 'Type 9 rows of 9 characters, split by "/".' };
  if (g.some((r) => r.some((x) => !Number.isInteger(x) || x < 0 || x > 9))) return { error: 'Use digits 1 to 9, and "." for a blank.' };
  const blanks = g.flat().filter((x) => !x).length;
  if (!blanks || blanks > 14) return { error: "Leave 1 to 14 blanks, so the search fits on screen." };
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (g[r][c]) { const d = g[r][c]; g[r][c] = 0; const ok = fits(g, r, c, d, () => {}); g[r][c] = d; if (!ok) return { error: `The ${d} at row ${r}, column ${c} clashes with another ${d}.` }; }
  if (!solvable(g.map((r) => [...r]))) return { error: "This puzzle has no solution." };
  return { input: { board: text(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
function view(g: G, start: G, extra: Record<string, Tone> = {}) {
  const tones: Record<string, Tone> = {};
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!start[r][c] && g[r][c]) tones[`${r},${c}`] = "settled";
  return { rows: g.map((r) => r.map((x) => (x ? String(x) : ""))), tones: { ...tones, ...extra }, labels: true, dense: true };
}

const scan: Approach<Input> = {
  id: "scan",
  name: "Row by row, check by scanning",
  code: `function solve(board)
    for each cell (r, c), row by row
        if board[r][c] is empty
            for d ← 1 to 9
                if d is allowed at (r, c)
                    board[r][c] ← d
                    if solve(board)
                        return true
                    board[r][c] ← empty  // undo
            return false  // no digit fits
    return true  // no empty cell left
`,
  run({ board }, t) {
    const start = parse(board), g = start.map((r) => [...r]);
    const stack: string[] = ["solve"];
    let asked = 0, placed = 0;
    t.step({ title: "Start", line: 2, array: [], board: view(g, start), stack: [...stack], vars: { blanks: g.flat().filter((x) => !x).length }, message: `Fill the first blank with the first digit not already in its row, column or 3 × 3 box, then recurse. If a later blank has no digit left, come back and try the next one. Each check scans 27 cells.` });
    const solve = (): boolean => {
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!g[r][c]) {
        const ds = allowed(g, r, c, () => t.op());
        if (!ds.length) {
          t.step({ title: `(${r},${c}): stuck`, line: 10, array: [], board: view(g, start, { [`${r},${c}`]: "miss" }), stack: [...stack], vars: { row: r, col: c }, message: `Row ${r}, column ${c}: every digit 1 to 9 is already in its row, column or box. An earlier choice was wrong: go back.` });
          return false;
        }
        for (const d of ds) {
          let ask: Ask = {};
          if (asked < 3 && placed > 0 && d === ds[0]) { asked++; const wrong = ds[1] ?? [1, 2, 3, 4, 5, 6, 7, 8, 9].find((x) => !ds.includes(x))!; const opts = [`${d}`, `${wrong}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Row ${r}, column ${c} is the next blank. Which digit is tried first?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
          g[r][c] = d; placed++;
          stack.push(`(${r},${c}) = ${d}`);
          t.step({ ...ask, title: `(${r},${c}) = ${d}`, line: 6, array: [], board: view(g, start, { [`${r},${c}`]: "found" }), stack: [...stack], vars: { row: r, col: c, digit: d },
            message: `Row ${r}, column ${c}: ${ds.length > 1 ? `${ds.join(" and ")} fit` : `only ${d} fits`}. ${d === ds[0] ? "Try" : "That failed, so try"} ${d}.` });
          if (solve()) return true;
          g[r][c] = 0; stack.pop();
          t.step({ title: `Undo (${r},${c})`, line: 9, array: [], board: view(g, start, { [`${r},${c}`]: "discard" }), stack: [...stack], vars: { row: r, col: c }, message: `${d} at row ${r}, column ${c} led to a dead end: clear it.` });
        }
        return false;
      }
      return true;
    };
    solve();
    t.step({ title: "Solved", line: 11, array: [], board: view(g, start), stack: [], vars: { answer: text(g) }, done: "found", message: `No blanks left: solved. With b blanks the search can try up to 9 digits for each, O(9^b), and every check scans 27 cells.` });
  },
};

const fewest: Approach<Input> = {
  id: "fewest",
  name: "Fewest options first",
  code: `function solve(board)
    best ← the empty cell with fewest digits allowed
    if there is no empty cell
        return true
    if best has no digits allowed
        return false
    for each digit d allowed at best
        board[best] ← d
        if solve(board)
            return true
        board[best] ← empty  // undo
    return false
`,
  run({ board }, t) {
    const start = parse(board), g = start.map((r) => [...r]);
    const stack: string[] = ["solve"];
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: view(g, start), stack: [...stack], vars: { blanks: g.flat().filter((x) => !x).length }, message: `Before each guess, count the digits allowed in every blank and fill the one with the fewest. A blank with one option is no guess at all, and a blank with none shows a dead end right away.` });
    const solve = (): boolean => {
      let best: [number, number, number[]] | null = null;
      const counts: Record<string, Tone> = {};
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!g[r][c]) {
        const ds = allowed(g, r, c, () => t.op());
        counts[`${r},${c}`] = "compare";
        if (!best || ds.length < best[2].length) best = [r, c, ds];
      }
      if (!best) return true;
      const [r, c, ds] = best;
      if (!ds.length) {
        t.step({ title: `(${r},${c}): stuck`, line: 6, array: [], board: view(g, start, { [`${r},${c}`]: "miss" }), stack: [...stack], vars: { row: r, col: c }, message: `Row ${r}, column ${c} has no digit left: go back.` });
        return false;
      }
      for (const d of ds) {
        let ask: Ask = {};
        if (asked < 3 && stack.length > 1 && Object.keys(counts).length > 1) { asked++; const other = Object.keys(counts).find((k) => k !== `${r},${c}`)!; const opts = [`row ${r}, column ${c}`, `row ${other.split(",")[0]}, column ${other.split(",")[1]}`]; if (opts[0] !== opts[1]) { const o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Which blank is filled next?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
        g[r][c] = d;
        stack.push(`(${r},${c}) = ${d}`);
        t.step({ ...ask, title: `(${r},${c}) = ${d}`, line: 8, array: [], board: view(g, start, { ...counts, [`${r},${c}`]: "found" }), stack: [...stack], vars: { row: r, col: c, options: ds.length },
          message: `Of the ${Object.keys(counts).length} blank${Object.keys(counts).length > 1 ? "s" : ""}, row ${r}, column ${c} has the fewest options: ${ds.length === 1 ? `only ${d}` : ds.join(", ")}. Put ${d}.` });
        if (solve()) return true;
        g[r][c] = 0; stack.pop();
        t.step({ title: `Undo (${r},${c})`, line: 11, array: [], board: view(g, start, { [`${r},${c}`]: "discard" }), stack: [...stack], vars: { row: r, col: c }, message: `${d} led to a dead end: clear it.` });
      }
      return false;
    };
    solve();
    t.step({ title: "Solved", line: 4, array: [], board: view(g, start), stack: [], vars: { answer: text(g) }, done: "found", message: `No blanks left: solved without a single wrong guess here. Choosing the most constrained blank keeps the search tree narrow; the worst case is still exponential.` });
  },
};

export const approaches = { scan, fewest };

const SOL = "136489725 587612439 924537861 879264513 653791248 241853976 362978154 495126387 718345692".split(" ");
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: fewest, slot: 2 }],
  (n) => ({ board: SOL.map((row, r) => row.split("").map((ch, c) => ((r * 9 + c) * 7 % 81 < n ? "." : ch)).join("")).join(" / ") }),
  [8, 16, 24, 32],
);
