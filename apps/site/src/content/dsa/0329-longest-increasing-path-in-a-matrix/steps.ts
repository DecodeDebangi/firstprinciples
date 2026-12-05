import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows separated by commas: "7 8 2, 6 1 3, 5 4 9". */
export type Input = { grid: string };

export const example: Input = { grid: "2 6 3, 1 5 4" };

export const fields: InputField[] = [{ key: "grid", label: "grid (rows split by commas)", kind: "raw" }];

export const parseGrid = (s: string) => s.split(",").map((r) => r.trim().split(/\s+/).filter(Boolean).map(Number));

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  if (!g.length || !g[0].length) return { error: "Enter at least one number." };
  if (g.some((r) => r.length !== g[0].length)) return { error: "Every row needs the same number of values." };
  if (g.length > 4 || g[0].length > 4) return { error: "Use at most 4 rows and 4 columns." };
  if (g.flat().some((v) => !Number.isInteger(v) || v < 0 || v > 99)) return { error: "Use whole numbers from 0 to 99." };
  return { input: raw };
}

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const key = (r: number, c: number) => `${r},${c}`;

function make(withMemo: boolean): Approach<Input>["run"] {
  return (input, t) => {
    const g = parseGrid(input.grid);
    const R = g.length, C = g[0].length;
    const best = g.map((row) => row.map(() => 0));
    const path: [number, number][] = [];
    let answer = 0;
    let calls = 0;
    const up = (r: number, c: number) => DIRS.map(([dr, dc]) => [r + dr, c + dc] as const)
      .filter(([a, b]) => a >= 0 && a < R && b >= 0 && b < C && g[a][b] > g[r][c]);
    const board = (extra: Record<string, Tone> = {}) => {
      const tones: Record<string, Tone> = {};
      if (withMemo) best.forEach((row, r) => row.forEach((v, c) => { if (v) tones[key(r, c)] = "settled"; }));
      for (const [r, c] of path) tones[key(r, c)] = "side-a";
      return { rows: g, tones: { ...tones, ...extra }, labels: true };
    };
    const panels = () => ({
      stack: path.map(([r, c]) => `longest(${r}, ${c})`),
      ...(withMemo ? { grid: { title: "best (0 = not known yet)", rows: best.map((row) => [...row]) } } : {}),
    });
    const vars = (extra = {}) => ({ answer, calls, ...extra });
    t.step({ title: withMemo ? "Remember answers" : "The plan", line: withMemo ? 2 : 1, array: [], board: board(), ...panels(), vars: vars(),
      message: withMemo
        ? "longest(r, c) is the longest path that starts at (r, c) and keeps stepping to a bigger neighbour. It only depends on the cell, so work it out once and keep it in best."
        : "longest(r, c) is the longest path that starts at (r, c) and keeps stepping to a bigger neighbour. Try it from every cell, recomputing it from scratch each time it's needed." });
    const L = withMemo ? { hit: 5, enter: 6, finish: 10, ret: 11 } : { hit: 0, enter: 3, finish: 7, ret: 7 };
    const go = (r: number, c: number, from?: [number, number]): number => {
      t.op();
      calls++;
      if (withMemo && best[r][c] > 0) {
        t.step({ title: `(${r}, ${c}) already known`, line: L.hit, array: [], board: board({ [key(r, c)]: "found" }), ...panels(), vars: vars(),
          ask: { q: `longest(${r}, ${c}) is asked for again${from ? ` by (${from[0]}, ${from[1]})` : ""}. What happens?`, options: [`Read ${best[r][c]} from best`, "Explore from it again"], answer: 0 },
          message: `(${r}, ${c}) is already worked out: best = ${best[r][c]}. Return it without exploring again.` });
        return best[r][c];
      }
      path.push([r, c]);
      const nb = up(r, c);
      t.step({ title: `Enter (${r}, ${c})`, line: L.enter, array: [], board: board({ [key(r, c)]: "active" }), ...panels(), vars: vars(),
        message: `longest(${r}, ${c}), value ${g[r][c]}: ${nb.length ? `bigger neighbours ${nb.map(([a, b]) => g[a][b]).join(", ")}. Explore each, starting with ${g[nb[0][0]][nb[0][1]]}.` : "no bigger neighbour, so the path is just this cell: length 1."}` });
      let len = 1;
      for (const [a, b] of nb) {
        t.op();
        const sub = go(a, b, [r, c]);
        len = Math.max(len, 1 + sub);
      }
      if (withMemo) best[r][c] = len;
      path.pop();
      t.step({ title: `(${r}, ${c}) gives ${len}`, line: nb.length ? L.finish : L.ret, array: [], board: board({ [key(r, c)]: "found" }), ...panels(), vars: vars({ [`longest(${r},${c})`]: len }),
        message: nb.length ? `Back in (${r}, ${c}): the best neighbour path is ${len - 1} long, so from ${g[r][c]} it's ${len}.${withMemo ? " Store it in best." : ""}` : `Return 1 from (${r}, ${c}).${withMemo ? " Store it in best." : ""}` });
      return len;
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      t.op();
      const before = answer;
      if (withMemo && best[r][c] > 0) {
        answer = Math.max(answer, best[r][c]);
        t.step({ title: `Start (${r}, ${c})`, line: 14, array: [], board: board({ [key(r, c)]: "compare" }), ...panels(), vars: vars(),
          message: `Start (${r}, ${c}): already in best, ${best[r][c]}. ${best[r][c] > before ? `New longest: ${answer}.` : `Not longer than ${answer}.`}` });
        continue;
      }
      const v = go(r, c);
      answer = Math.max(answer, v);
      if (v > before) t.step({ title: `New best: ${v}`, line: withMemo ? 14 : 10, array: [], board: board({ [key(r, c)]: "found" }), ...panels(), vars: vars(),
        message: `A path of ${v} starts at (${r}, ${c}): the longest so far.` });
    }
    t.step({ title: "Done", line: withMemo ? 15 : 11, array: [], board: board(), ...panels(), vars: vars(), done: "found",
      message: withMemo
        ? `The longest increasing path has ${answer} cells. Each cell was worked out once (${calls} calls for ${R * C} cells): O(m × n).`
        : `The longest increasing path has ${answer} cells, but it took ${calls} calls for ${R * C} cells: every path was walked again from every start.` });
  };
}

const plain: Approach<Input> = {
  id: "plain",
  name: "Depth-first from every cell",
  code: `function longestIncreasingPath(grid)
    function longest(r, c)  // path starting here
        len ← 1
        for each neighbour (nr, nc) of (r, c)
            if grid[nr][nc] > grid[r][c]
                len ← max(len, 1 + longest(nr, nc))
        return len
    answer ← 0
    for each cell (r, c)
        answer ← max(answer, longest(r, c))
    return answer
`,
  run: make(false),
};

const memo: Approach<Input> = {
  id: "memo",
  name: "Remember each cell's answer",
  code: `function longestIncreasingPath(grid)
    best ← grid-sized table, all 0  // 0: unknown
    function longest(r, c)  // path starting here
        if best[r][c] > 0
            return best[r][c]
        len ← 1
        for each neighbour (nr, nc) of (r, c)
            if grid[nr][nc] > grid[r][c]
                len ← max(len, 1 + longest(nr, nc))
        best[r][c] ← len
        return len
    answer ← 0
    for each cell (r, c)
        answer ← max(answer, longest(r, c))
    return answer
`,
  run: make(true),
};

export const approaches = { plain, memo };

/** An n × n grid where values grow to the right and down: very many increasing paths. */
export const growth = measureGrowth(
  [{ approach: plain, slot: 1 }, { approach: memo, slot: 2 }],
  (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c).join(" ")).join(", ") }),
  [2, 3, 4, 5, 6],
);
