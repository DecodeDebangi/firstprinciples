import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";
import { tablePanel } from "../../concepts/44-dp-on-a-grid/steps";

export type Input = { grid: string };
export const example: Input = { grid: "5 3 8 / 4 7 2 / 6 1 9" };
export const fields: InputField[] = [{ key: "grid", label: "n × n numbers (rows split by /)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 3, 3, true);
  if (e) return { error: e + (g.length > 3 ? " At 4 × 4 the plain recursion already makes over 100 calls." : "") };
  if (g.flat().some((v) => !Number.isInteger(v) || v < -99 || v > 99)) return { error: "Use whole numbers from -99 to 99." };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const opts3 = (right: number, others: number[], asked: number): { options: string[]; answer: number } => {
  const o = [`${right}`, ...others.map(String)].filter((x, k, a) => a.indexOf(x) === k).slice(0, 3);
  if (o.length < 2) o.push(`${right + 1}`);
  const options = asked % 2 ? o : [...o].reverse();
  return { options, answer: options.indexOf(`${right}`) };
};

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: where did the fall come from?",
  code: `function minFallingPathSum(matrix)
    return min of best(n - 1, c) for each column c
function best(r, c)  // cheapest fall to (r, c)
    if r = 0
        return matrix[0][c]
    above ← ∞
    for d ← c - 1 to c + 1  // the 3 cells above
        if 0 ≤ d < n
            above ← min(above, best(r - 1, d))
    return matrix[r][c] + above
`,
  run({ grid }, t) {
    const g = parseGrid(grid), n = g.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string, r: number, c: number): number => {
      const id = tree.add(parent, `${r},${c}`);
      label.set(id, `best(${r}, ${c})`);
      const cell = { [`${r},${c}`]: "active" as Tone };
      if (r === 0) { tree.log({ id, kind: "solution", line: 5, title: `Top: ${g[0][c]}`, note: String(g[0][c]), grid: tablePanel("matrix", g, cell), vars: { r, c, returns: g[0][c] }, message: `(0, ${c}) is in the top row, so a fall ending here is just this cell: ${g[0][c]}.` }); return g[0][c]; }
      const key = `${r},${c}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      const ds = [c - 1, c, c + 1].filter((d) => d >= 0 && d < n);
      tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `best(${r}, ${c})`, grid: tablePanel("matrix", g, { ...cell, ...Object.fromEntries(ds.map((d) => [`${r - 1},${d}`, "compare" as Tone])) }), vars: { r, c },
        message: `${again ? `best(${r}, ${c}) again, worked out from scratch. ` : ""}A fall reaching (${r}, ${c}) came from ${ds.map((d) => `(${r - 1}, ${d})`).join(", ")}. Find the cheapest fall to each.` });
      const parts = ds.map((d) => ({ d, v: go(id, r - 1, d) }));
      const above = Math.min(...parts.map((p) => p.v)), v = g[r][c] + above;
      let ask: Ask = {};
      if (asked < 2 && parts.length > 1) { asked++; ask = { ask: { q: `The falls above cost ${parts.map((p) => p.v).join(", ")}, and (${r}, ${c}) holds ${g[r][c]}. What does best(${r}, ${c}) return?`, ...opts3(v, [g[r][c] + Math.max(...parts.map((p) => p.v)), above], asked) } }; }
      tree.log({ id, kind: "call", line: 10, title: `best(${r}, ${c}) = ${v}`, note: String(v), ...ask, grid: tablePanel("matrix", g, cell), vars: { r, c, returns: v },
        message: `Cheapest above: min(${parts.map((p) => p.v).join(", ")}) = ${above}. Plus ${g[r][c]}: ${v}.` });
      return v;
    };
    const root = tree.add(null, "min");
    label.set(root, "minFallingPathSum");
    const ends = Array.from({ length: n }, (_, c) => go(root, n - 1, c));
    const ans = Math.min(...ends);
    tree.log({ id: root, kind: "solution", line: 2, title: `Cheapest: ${ans}`, note: String(ans), grid: tablePanel("matrix", g, { [`${n - 1},${ends.indexOf(ans)}`]: "found" }), vars: { returns: ans },
      message: `The falls ending on the bottom row cost ${ends.join(", ")}. The cheapest is ${ans}.` });
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: tablePanel("matrix", g, {}), vars: { n },
        message: `A fall starts anywhere in the top row and moves down one row at a time, to the cell below or one of its two diagonal neighbours. Try every bottom cell, and ask where the cheapest fall to it came from. Each node is a cell r,c; the number under it is the cheapest fall ending there.` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, grid: tablePanel("matrix", g, { [`${n - 1},${ends.indexOf(ans)}`]: "found" }), vars: { answer: ans }, done: "found",
        message: `The cheapest fall costs ${ans}. That took ${tree.nodes.length - 1} calls for ${n * n} cells${repeats ? `; ${repeats} were repeats (red)` : ""}. Each call branches up to 3 ways, so it grows like 3ⁿ.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const rows: Approach<Input> = {
  id: "rows",
  name: "Row by row, top to bottom",
  code: `function minFallingPathSum(matrix)
    dp ← copy of matrix[0]  // dp[-1], dp[n] are ∞
    for r ← 1 to n - 1
        next ← array of n
        for c ← 0 to n - 1
            above ← min(dp[c - 1], dp[c], dp[c + 1])
            next[c] ← matrix[r][c] + above
        dp ← next
    return min of dp
`,
  run({ grid }, t) {
    const g = parseGrid(grid), n = g.length;
    const table: (number | string)[][] = g.map((row, r) => row.map((v) => (r === 0 ? v : "")));
    const done: Record<string, Tone> = Object.fromEntries(g[0].map((_, c) => [`0,${c}`, "settled" as Tone]));
    let asked = 0;
    t.step({ title: "Top row", line: 2, array: [], board: { rows: g, tones: Object.fromEntries(g[0].map((_, c) => [`0,${c}`, "active" as Tone])), labels: true }, grid: tablePanel("cheapest fall to each cell", table, done), vars: {},
      message: `The cheapest fall ending in the top row is just that cell. Each row below then needs only the row above: a cell's best is its own value plus the cheapest of the up to three cells above it.` });
    for (let r = 1; r < n; r++) for (let c = 0; c < n; c++) {
      t.op();
      const ds = [c - 1, c, c + 1].filter((d) => d >= 0 && d < n), vals = ds.map((d) => table[r - 1][d] as number);
      const above = Math.min(...vals), v = g[r][c] + above;
      let ask: Ask = {};
      if (asked < 2 && ds.length === 3) { asked++; ask = { ask: { q: `Above (${r}, ${c}) the best falls are ${vals.join(", ")}, and the cell holds ${g[r][c]}. What's its best fall?`, ...opts3(v, [g[r][c] + Math.max(...vals), g[r][c] + vals[1]], asked) } }; }
      table[r][c] = v;
      const src = `${r - 1},${ds[vals.indexOf(above)]}`;
      t.step({ ...ask, title: `(${r}, ${c}): ${v}`, line: 7, array: [], board: { rows: g, tones: { [`${r},${c}`]: "active", ...Object.fromEntries(ds.map((d) => [`${r - 1},${d}`, "compare" as Tone])) }, labels: true },
        grid: tablePanel("cheapest fall to each cell", table, { ...done, ...Object.fromEntries(ds.map((d) => [`${r - 1},${d}`, "compare" as Tone])), [src]: "found", [`${r},${c}`]: "found" }), vars: { r, c },
        message: `${g[r][c]} + min(${vals.join(", ")}) = ${g[r][c]} + ${above} = ${v}.` });
      done[`${r},${c}`] = "settled";
    }
    const last = table[n - 1] as number[], ans = Math.min(...last);
    t.step({ title: `Answer ${ans}`, line: 9, array: [], board: { rows: g, tones: { [`${n - 1},${last.indexOf(ans)}`]: "found" }, labels: true }, grid: tablePanel("cheapest fall to each cell", table, { ...done, [`${n - 1},${last.indexOf(ans)}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `The bottom row's best falls are ${last.join(", ")}; the cheapest is ${ans}. Three looks per cell: O(n²) time. Only the previous row is kept: O(n) space.` });
  },
};

export const approaches = { recurse, rows };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: rows, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r * 5 + c * 3) % 7) + 1))) }),
  [2, 3, 4, 5, 6],
);
