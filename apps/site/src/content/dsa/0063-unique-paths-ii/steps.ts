import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";

/** 0 is open, 1 is a rock. */
export type Input = { grid: string };
export const example: Input = { grid: "0 0 0 0 / 0 1 0 0 / 0 0 1 0" };
export const fields: InputField[] = [{ key: "grid", label: "0 open, 1 rock (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 4);
  if (e) return { error: e };
  if (g.flat().some((v) => v !== 0 && v !== 1)) return { error: "Use 0 for an open cell and 1 for a rock." };
  return { input: { grid: gridText(g) } };
}

const ROCK = "■";
type Ask = { ask?: { q: string; options: string[]; answer: number } };
const opts2 = (right: string, wrong: string, flip: boolean) => {
  if (wrong === right) wrong = String(Number(right) + 1); const o = flip ? [wrong, right] : [right, wrong]; return { options: o, answer: o.indexOf(right) }; };

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion",
  code: `function uniquePathsWithObstacles(g)
    return ways(m - 1, n - 1)
function ways(r, c)  // paths from (0, 0) to (r, c)
    if r < 0 or c < 0 or g[r][c] = 1
        return 0
    if r = 0 and c = 0
        return 1
    return ways(r - 1, c) + ways(r, c - 1)
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const tree = new CallTree(), seen = new Set<string>(), label = new Map<string, string>();
    const panel = (r: number, c: number) => ({ title: "the grid (■ is a rock)", rows: g.map((row) => row.map((v) => (v ? ROCK : ""))), rowLabels: g.map((_, i) => i), colLabels: g[0].map((_, j) => j), dense: true,
      tones: { ...Object.fromEntries(g.flatMap((row, i) => row.flatMap((v, j) => (v ? [[`${i},${j}`, "discard" as Tone]] : [])))), [`${r},${c}`]: (g[r][c] ? "miss" : "found") as Tone } });
    let calls = 0, asked = 0;
    const go = (parent: string | null, r: number, c: number): number => {
      calls++;
      const id = tree.add(parent, `${r},${c}`);
      label.set(id, `ways(${r}, ${c})`);
      const again = seen.has(`${r},${c}`);
      seen.add(`${r},${c}`);
      if (g[r][c]) {
        tree.log({ id, kind: again ? "prune" : "call", line: 5, title: `(${r}, ${c}) rock`, note: "0", grid: panel(r, c), vars: { r, c, returns: 0 }, message: `(${r}, ${c}) is a rock: no path can pass through it, so 0.` });
        return 0;
      }
      if (r === 0 && c === 0) {
        tree.log({ id, kind: "call", line: 7, title: "(0, 0) = 1", note: "1", grid: panel(r, c), vars: { r, c, returns: 1 }, message: "Back at the start: exactly one path, the empty one." });
        return 1;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `ways(${r}, ${c})`, grid: panel(r, c), vars: { r, c },
        message: `${again ? `(${r}, ${c}) again, worked out from scratch. ` : ""}A path into (${r}, ${c}) comes from above or from the left.${r === 0 ? " Row 0 has nothing above: that side gives 0." : ""}${c === 0 ? " Column 0 has nothing to the left: that side gives 0." : ""}` });
      const up = r > 0 ? go(id, r - 1, c) : 0, left = c > 0 ? go(id, r, c - 1) : 0, v = up + left;
      let ask: Ask = {};
      if (asked < 2 && up && left) { asked++; ask = { ask: { q: `${up} path${up === 1 ? "" : "s"} reach the cell above and ${left} the cell to the left. ways(${r}, ${c})?`, ...opts2(`${v}`, `${Math.max(up, left)}`, asked % 2 === 0) } }; }
      tree.log({ id, kind: "call", line: 8, title: `ways(${r}, ${c}) = ${v}`, note: String(v), ...ask, grid: panel(r, c), vars: { r, c, up, left, returns: v }, message: `${up} from above + ${left} from the left = ${v}.` });
      return v;
    };
    const ans = go(null, m - 1, n - 1);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: panel(m - 1, n - 1), vars: { m, n }, message: "Count paths backwards from the bottom-right corner: every path into a cell arrives from above or from the left, and a rock lets none through. Each node \"r,c\" is a call; the number under it is what it returned." },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `${ans} path${ans === 1 ? "" : "s"}, after ${calls} calls for ${m * n} cells. Cells were worked out more than once (red), and that grows exponentially with the grid.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const oneRow: Approach<Input> = {
  id: "oneRow",
  name: "Keep one row",
  code: `function uniquePathsWithObstacles(g)
    row ← array of n, all 0
    row[0] ← 1
    for r ← 0 to m - 1
        for c ← 0 to n - 1
            if g[r][c] = 1
                row[c] ← 0  // a rock: no way in
            else if c > 0
                row[c] ← row[c] + row[c - 1]
    return row[n - 1]
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const row = Array(n).fill(0); row[0] = 1;
    const shown: (number | string)[][] = g.map((r) => r.map((v) => (v ? ROCK : "")));
    const rest: Record<string, Tone> = Object.fromEntries(g.flatMap((r, i) => r.flatMap((v, j) => (v ? [[`${i},${j}`, "discard" as Tone]] : []))));
    const panel = (hl: Record<string, Tone> = {}) => ({ title: "row: paths into each column", rows: [[...row]], colLabels: row.map((_, c) => c), tones: hl });
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: { rows: shown.map((r) => [...r]), tones: rest }, grid: panel({ "0,0": "found" }), vars: { m, n },
      message: "Each cell's count is the paths from above plus the paths from the left. Keep one row: before row[c] changes it still holds the count from the cell above, and row[c - 1] is already this row's cell to the left. row[0] = 1 starts the single path at the corner." });
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < n; c++) {
        t.op();
        const above = row[c], left = c > 0 ? row[c - 1] : 0;
        let ask: Ask = {}, msg: string, line: number;
        if (g[r][c]) { row[c] = 0; line = 7; msg = `(${r}, ${c}) is a rock: 0 paths go through it, so row[${c}] ← 0.`; }
        else if (c > 0) {
          row[c] = above + left; line = 9;
          if (asked < 2 && r > 0 && above && left) { asked++; ask = { ask: { q: `row[${c}] holds ${above} (from above) and row[${c - 1}] is ${left}. New row[${c}]?`, ...opts2(`${above + left}`, `${Math.max(above, left)}`, asked % 2 === 0) } }; }
          msg = `${above} from above + ${left} from the left = ${row[c]}.`;
        } else { line = 8; msg = r === 0 ? "The start: 1 path." : `Column 0 has nothing to its left, so row[0] keeps the ${above} from above.`; }
        shown[r][c] = g[r][c] ? ROCK : row[c];
        const hl: Record<string, Tone> = { ...rest, [`${r},${c}`]: g[r][c] ? "miss" : "found" };
        if (!g[r][c] && r > 0) hl[`${r - 1},${c}`] = "compare";
        if (!g[r][c] && c > 0) hl[`${r},${c - 1}`] = "compare";
        t.step({ ...ask, title: `(${r}, ${c}): ${g[r][c] ? "rock" : row[c]}`, line, array: [], board: { rows: shown.map((x) => [...x]), tones: hl }, grid: panel({ [`0,${c}`]: g[r][c] ? "miss" : "found" }), vars: { r, c }, message: msg });
        if (!g[r][c]) rest[`${r},${c}`] = "settled";
      }
    }
    t.step({ title: `Answer ${row[n - 1]}`, line: 10, key: true, array: [], board: { rows: shown.map((x) => [...x]), tones: { ...rest, [`${m - 1},${n - 1}`]: "found" } }, grid: panel({ [`0,${n - 1}`]: "found" }), vars: { answer: row[n - 1] }, done: "found",
      message: `${row[n - 1]} path${row[n - 1] === 1 ? "" : "s"} reach the bottom-right corner. Each cell once: O(m · n) time, and one row: O(n) space.` });
  },
};

export const approaches = { recursion, oneRow };

/** An n × n grid with a single rock away from the corners. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: oneRow, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === 1 && c === n - 1 && n > 2 ? 1 : 0)))) }),
  [2, 3, 4, 5, 6, 7],
);
