import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows of X and O separated by spaces. */
export type Input = { board: string };
export const example: Input = { board: "XXXXX XOOXO XXOXX XOXXX XXXOX" };
export const fields: InputField[] = [{ key: "board", label: "board (rows of X/O, space-separated)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const rows = raw.board.trim().toUpperCase().split(/[\s/]+/).map((r) => r.replace(/,/g, "")).filter(Boolean);
  if (!rows.length) return { error: "Type at least one row, like XOX." };
  if (rows.some((r) => !/^[XO]+$/.test(r))) return { error: "Rows may only contain X and O." };
  if (rows.some((r) => r.length !== rows[0].length)) return { error: "Every row must be the same length." };
  if (rows.length > 5 || rows[0].length > 6) return { error: "Use at most 5 rows of 6 so the board fits." };
  return { input: { board: rows.join(" ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const parse = (b: string) => b.split(" ").map((r) => r.split(""));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const k = (r: number, c: number) => `${r},${c}`;
const text = (g: string[][]) => g.map((r) => r.join("")).join(" ");
function boardOf(g: string[][], extra: Record<string, Tone> = {}) {
  const tones: Record<string, Tone> = {};
  g.forEach((row, r) => row.forEach((v, c) => { if (v === "X") tones[k(r, c)] = "discard"; }));
  return { rows: g.map((row) => [...row]), tones: { ...tones, ...extra }, labels: true };
}

const each: Approach<Input> = {
  id: "each",
  name: "Search from every O",
  code: `function solve(board)
    flip ← empty list
    for each cell (r, c) holding O
        region ← all O cells connected to (r, c)
        if no cell of region is on the border
            flip.add((r, c))  // surrounded
    for each (r, c) in flip
        board[r][c] ← X
`,
  run({ board }, t) {
    const g = parse(board), R = g.length, C = g[0].length;
    const onEdge = (r: number, c: number) => r === 0 || c === 0 || r === R - 1 || c === C - 1;
    const marks: Record<string, Tone> = {}, flip: [number, number][] = [];
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: boardOf(g), vars: { flip: 0 }, message: `An O is captured when its group of O's (joined up, down, left, right) doesn't touch the border. Check each O by exploring its group.` });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (g[r][c] !== "O") continue;
      const seen = new Set([k(r, c)]), q: [number, number][] = [[r, c]];
      let edge = false;
      while (q.length) { const [a, b] = q.shift()!; t.op(); if (onEdge(a, b)) edge = true; for (const [dr, dc] of DIRS) { const x = a + dr, y = b + dc; if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] === "O" && !seen.has(k(x, y))) { seen.add(k(x, y)); q.push([x, y]); } } }
      let ask: Ask = {};
      if (asked < 2 && Object.keys(marks).length) { asked++; const opts = ["It becomes X", "It stays O"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The O at row ${r}, column ${c}: what happens to it?`, options: o2, answer: o2.indexOf(opts[edge ? 1 : 0]) } }; }
      if (!edge) flip.push([r, c]);
      marks[k(r, c)] = edge ? "visited" : "settled";
      t.step({ ...ask, title: `(${r}, ${c})`, line: edge ? 5 : 6, array: [], board: boardOf(g, { ...marks, ...Object.fromEntries([...seen].map((x) => [x, "compare" as Tone])), [k(r, c)]: edge ? "miss" : "found" }), vars: { flip: flip.length },
        message: `The O at (${r}, ${c}) is in a group of ${seen.size}. ${edge ? "The group touches the border: it stays O." : "The group never touches the border: it gets captured."}` });
    }
    for (const [r, c] of flip) g[r][c] = "X";
    t.step({ title: "Flip", line: 8, array: [], board: boardOf(g, Object.fromEntries(flip.map(([r, c]) => [k(r, c), "found" as Tone]))), vars: { answer: text(g) }, done: "found", message: `${flip.length} O${flip.length === 1 ? "" : "'s"} turned into X. But every O explored its whole group again: O((rows × cols)²).` });
  },
};

const border: Approach<Input> = {
  id: "border",
  name: "Mark from the border",
  code: `DIRS ← [(1, 0), (-1, 0), (0, 1), (0, -1)]
function solve(board)
    function mark(r, c)
        if (r, c) is off the board or not O
            return
        board[r][c] ← S  // safe: reaches the edge
        for each (dr, dc) in DIRS
            mark(r + dr, c + dc)
    for each cell (r, c) on the border
        mark(r, c)
    for each cell (r, c)
        if board[r][c] = O then board[r][c] ← X
        if board[r][c] = S then board[r][c] ← O
`,
  run({ board }, t) {
    const g = parse(board), R = g.length, C = g[0].length;
    const stack: string[] = [];
    const safe: Record<string, Tone> = {};
    let asked = 0;
    t.step({ title: "Start", line: 9, array: [], board: boardOf(g), vars: {}, message: `Turn it around: an O survives exactly when it's joined to an O on the border. Mark everything reachable from border O's as safe; every other O is captured.` });
    const mark = (r: number, c: number) => {
      t.op();
      if (r < 0 || c < 0 || r >= R || c >= C || g[r][c] !== "O") return;
      g[r][c] = "S"; safe[k(r, c)] = "settled";
      stack.push(`mark(${r}, ${c})`);
      t.step({ title: `Safe (${r}, ${c})`, line: 6, array: [], board: boardOf(g, { ...safe, [k(r, c)]: "found" }), stack: [...stack], vars: { row: r, col: c }, message: `(${r}, ${c}) is joined to the border: mark it S (safe), then try its four neighbours.` });
      for (const [dr, dc] of DIRS) mark(r + dr, c + dc);
      stack.pop();
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (r === 0 || c === 0 || r === R - 1 || c === C - 1) mark(r, c);
    const flipped: Record<string, Tone> = {};
    let n = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { t.op(); if (g[r][c] === "O") { g[r][c] = "X"; flipped[k(r, c)] = "found"; n++; } }
    let ask: Ask = {};
    if (asked < 1) { asked++; const opts = [`${n}`, `${n + Object.keys(safe).length}`]; if (opts[0] !== opts[1]) ask = { ask: { q: `After marking, how many O's get captured?`, options: opts, answer: 0 } }; }
    t.step({ ...ask, title: "Capture", line: 12, array: [], board: boardOf(g, { ...safe, ...flipped }), vars: { captured: n }, message: `Every O still unmarked can't reach the border: ${n ? `${n} become${n === 1 ? "s" : ""} X` : "there are none"}.` });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (g[r][c] === "S") g[r][c] = "O";
    t.step({ title: "Restore", line: 13, array: [], board: boardOf(g, flipped), vars: { answer: text(g) }, done: "found", message: `Turn the safe S's back into O. Each cell is visited a constant number of times: O(rows × cols).` });
  },
};

export const approaches = { each, border };

export const growth = measureGrowth(
  [{ approach: each, slot: 1 }, { approach: border, slot: 2 }],
  (n) => ({ board: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === 0 || c === 0 || r === n - 1 || c === n - 1 ? "X" : "O")).join("")).join(" ") }),
  [4, 6, 8, 10],
);
