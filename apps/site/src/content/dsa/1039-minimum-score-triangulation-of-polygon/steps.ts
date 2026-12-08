import { CallTree, measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { values: number[] };
export const example: Input = { values: [2, 5, 3, 4, 1] };
export const fields: InputField[] = [{ key: "values", label: "corner values, in order", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.values;
  if (v.length < 3 || v.length > 5) return { error: "Use 3 to 5 corners, so the call tree fits." };
  if (v.some((x) => !Number.isInteger(x) || x < 1 || x > 9)) return { error: "Use whole numbers from 1 to 9." };
  return { input: { values: v } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

/** The values as a row, with corners i..j lit and k (if any) found. */
const row = (v: number[], i: number, j: number, k: number | null = null) => ({
  title: "corner values", dense: true, rows: [v], colLabels: v.map((_, c) => c),
  tones: Object.fromEntries(v.map((_, c) => [`0,${c}`, (c === k ? "found" : c === i || c === j ? "compare" : c > i && c < j ? "active" : "discard") as Tone])),
});

/** The polygon: its sides, any diagonals drawn so far, and one triangle lit. */
function polygon(v: number[], i: number, j: number, k: number | null, diagonals: [number, number][]): GraphData {
  const n = v.length, key = (a: number, b: number) => `${Math.min(a, b)}>${Math.max(a, b)}`;
  const edges = new Map<string, { a: string; b: string }>();
  const add = (a: number, b: number) => { const [x, y] = [Math.min(a, b), Math.max(a, b)]; edges.set(key(x, y), { a: `${x}`, b: `${y}` }); };
  for (let c = 0; c < n; c++) add(c, (c + 1) % n);
  for (const [a, b] of diagonals) add(a, b);
  if (j - i >= 2) add(i, j);
  const edgeTones: Record<string, Tone> = {}, tones: Record<string, Tone> = {};
  const inside = (c: number) => c >= i && c <= j;
  for (const [kk, e] of edges) if (!inside(Number(e.a)) || !inside(Number(e.b))) edgeTones[kk] = "discard";
  for (const [a, b] of diagonals) if (inside(a) && inside(b)) edgeTones[key(a, b)] = "settled";
  if (j - i >= 2 && !(i === 0 && j === n - 1)) edgeTones[key(i, j)] = "compare";
  if (k !== null) for (const [a, b] of [[i, k], [k, j], [i, j]]) edgeTones[key(a, b)] = "found";
  for (let c = 0; c < n; c++) tones[c] = c === k ? "found" : c === i || c === j ? "compare" : inside(c) ? "visited" : "discard";
  return { nodes: v.map((x, c) => ({ id: `${c}`, label: x })), edges: [...edges.values()], tones, edgeTones,
    notes: Object.fromEntries(v.map((_, c) => [`${c}`, `#${c}`])) };
}

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try every triangle on one edge",
  code: `function minScoreTriangulation(v)
    return best(0, n - 1)
function best(i, j)  // corners i to j, edge i-j
    if j - i < 2
        return 0  // two corners: no triangle
    low ← ∞
    for k ← i + 1 to j - 1  // triangle i, k, j
        tri ← v[i] * v[k] * v[j]
        here ← best(i, k) + tri + best(k, j)
        low ← min(low, here)
    return low
`,
  run({ values: v }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): number => {
      calls++;
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `best(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      if (j - i < 2) {
        tree.log({ id, kind: again ? "prune" : "solution", line: 5, title: `(${i}, ${j}): 0`, note: "0", grid: row(v, i, j), vars: { i, j, returns: 0 },
          message: `${again ? "Again. " : ""}Corners ${i} and ${j} are neighbours: just a side, no triangle to make. 0.` });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `best(${i}, ${j})`, grid: row(v, i, j), vars: { i, j },
        message: `${again ? `best(${i}, ${j}) again, worked out from scratch. ` : ""}Cut corners ${i} to ${j} into triangles. The edge from ${i} to ${j} must be in exactly one triangle; its third corner k is somewhere between. Try each k: that triangle splits the rest into two smaller pieces.` });
      let low = Infinity;
      const tries: string[] = [], vals: number[] = [];
      for (let k = i + 1; k < j; k++) {
        t.op();
        const left = go(id, i, k), right = go(id, k, j), tri = v[i] * v[k] * v[j], here = left + tri + right;
        tries.push(`k = ${k}: ${left} + ${v[i]}·${v[k]}·${v[j]} + ${right} = ${here}`);
        vals.push(here);
        low = Math.min(low, here);
      }
      let ask: Ask = {};
      if (asked < 2 && vals.length > 1) { asked++; ask = { ask: { q: `For corners ${i} to ${j} the choices give ${vals.join(" and ")}. What does best(${i}, ${j}) return?`, ...pick(low, Math.max(...vals), asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `best(${i}, ${j}) = ${low}`, note: String(low), ...ask, grid: row(v, i, j), vars: { i, j, returns: low },
        message: `${tries.join("; ")}. The smallest is ${low}.` });
      return low;
    };
    const n = v.length, ans = go(null, 0, n - 1);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: row(v, 0, n - 1), vars: { n },
        message: `Cutting a polygon with ${n} corners into triangles always takes ${n - 2} triangles, each scoring the product of its three corner values. Each node "i,j" is the piece of the polygon from corner i round to corner j, closed by the edge i-j. The number under it is that piece's lowest score.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found",
        message: `The lowest total score is ${ans}, after ${calls} calls. The same pieces were solved more than once (red); with more corners the repeats grow exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table by piece size",
  code: `function minScoreTriangulation(v)
    n ← length(v)
    dp ← n × n grid, all 0
    for gap ← 2 to n - 1
        for i ← 0 to n - 1 - gap
            j ← i + gap
            dp[i][j] ← ∞
            for k ← i + 1 to j - 1
                tri ← v[i] * v[k] * v[j]
                here ← dp[i][k] + tri + dp[k][j]
                dp[i][j] ← min(dp[i][j], here)
    return dp[0][n - 1]
`,
  run({ values: v }, t) {
    const n = v.length;
    const dp: (number | string)[][] = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (b === a + 1 ? 0 : "")));
    const bestK: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
    const done: Record<string, Tone> = Object.fromEntries(Array.from({ length: n - 1 }, (_, a) => [`${a},${a + 1}`, "settled" as Tone]));
    const grid = (hl: Record<string, Tone>) => ({ title: "dp: lowest score for corners i to j", dense: true, rows: dp, rowLabels: v.map((_, c) => c), colLabels: v.map((_, c) => c), tones: { ...done, ...hl } });
    const D = (a: number, b: number) => dp[a][b] as number;
    /** The diagonals of the best triangulation of corners a..b. */
    const diag = (a: number, b: number): [number, number][] => {
      if (b - a < 2) return [];
      const k = bestK[a][b], out: [number, number][] = [...diag(a, k), ...diag(k, b)];
      if (k - a >= 2) out.push([a, k]);
      if (b - k >= 2) out.push([k, b]);
      return out;
    };
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], graphs: [polygon(v, 0, n - 1, null, [])], grid: grid({}), vars: { n },
      message: `dp[i][j] (row i, column j) is the lowest score for the piece from corner i round to corner j, closed by the edge i-j. Neighbouring corners make no triangle: 0. Fill bigger pieces from smaller ones.` });
    for (let gap = 2; gap < n; gap++) for (let i = 0; i + gap < n; i++) {
      const j = i + gap;
      let low = Infinity, k0 = i + 1;
      const tries: string[] = [], vals: number[] = [];
      for (let k = i + 1; k < j; k++) {
        t.op();
        const here = D(i, k) + v[i] * v[k] * v[j] + D(k, j);
        tries.push(`k = ${k}: ${D(i, k)} + ${v[i]}·${v[k]}·${v[j]} + ${D(k, j)} = ${here}`);
        vals.push(here);
        if (here < low) { low = here; k0 = k; }
      }
      let ask: Ask = {};
      if (asked < 2 && vals.length > 1) { asked++; ask = { ask: { q: `Corners ${i} to ${j}: the choices of k give ${vals.join(" and ")}. dp[${i}][${j}]?`, ...pick(low, Math.max(...vals), asked) } }; }
      else if (asked < 1 && gap === 2) { asked++; ask = { ask: { q: `Corners ${i}, ${i + 1}, ${j} form one triangle: ${v[i]}, ${v[i + 1]}, ${v[j]}. dp[${i}][${j}]?`, ...pick(low, v[i] + v[i + 1] + v[j], asked) } }; }
      dp[i][j] = low;
      bestK[i][j] = k0;
      t.step({ ...ask, title: `(${i}, ${j}) = ${low}`, key: i === 0 && j === n - 1, line: 11, array: [],
        graphs: [polygon(v, i, j, k0, diag(i, j))], grid: grid({ [`${i},${j}`]: "found", [`${i},${k0}`]: "compare", [`${k0},${j}`]: "compare" }), vars: { gap, i, j, k: k0 },
        message: gap === 2 ? `Corners ${i}, ${i + 1}, ${j} make a single triangle: ${v[i]} × ${v[i + 1]} × ${v[j]} = ${low}.` : `${tries.join("; ")}. Lowest: ${low}, with the triangle ${i}, ${k0}, ${j} (green).` });
      done[`${i},${j}`] = "settled";
    }
    const ans = D(0, n - 1);
    t.step({ title: `Answer ${ans}`, line: 12, array: [], graphs: [polygon(v, 0, n - 1, null, diag(0, n - 1))], grid: grid({ [`0,${n - 1}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `dp[0][${n - 1}] = ${ans}: the whole polygon, with the cuts shown. About n² / 2 pieces, each trying up to n corners: O(n³) time, O(n²) space.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ values: Array.from({ length: n + 2 }, (_, c) => (c * 3) % 7 + 1) }),
  [1, 2, 3, 4, 5, 6, 7],
);
