import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; cuts: number[] };
export const example: Input = { n: 8, cuts: [5, 2, 3] };
export const fields: InputField[] = [
  { key: "n", label: "stick length n", kind: "number" },
  { key: "cuts", label: "cut marks", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, cuts } = raw;
  if (!Number.isInteger(n) || n < 2 || n > 30) return { error: "Use a stick length from 2 to 30." };
  if (cuts.length < 1 || cuts.length > 3) return { error: "Use 1 to 3 cut marks, so the call tree fits." };
  if (cuts.some((x) => !Number.isInteger(x) || x <= 0 || x >= n)) return { error: `Cut marks must be whole numbers strictly between 0 and ${n}.` };
  if (new Set(cuts).size !== cuts.length) return { error: "Cut marks must be distinct." };
  return { input: { n, cuts } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const marks = (n: number, cuts: number[]) => [0, ...[...cuts].sort((a, b) => a - b), n];
const stick = (c: number[], a: number, b: number, k: number | null = null) => ({
  title: "marks c (0 and n added)", dense: true, rows: [c], colLabels: c.map((_, i) => i),
  tones: Object.fromEntries(c.map((_, i) => [`0,${i}`, (i === k ? "found" : i === a || i === b ? "compare" : i > a && i < b ? "active" : "discard") as Tone])),
});

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try every first cut",
  code: `function minCost(n, cuts)
    c ← [0] + sorted cuts + [n]
    return cost(0, length(c) - 1)
function cost(a, b)  // marks between c[a] and c[b]
    if b - a < 2
        return 0
    best ← ∞
    for k ← a + 1 to b - 1
        here ← cost(a, k) + cost(k, b)
        best ← min(best, here)
    return best + (c[b] - c[a])
`,
  run({ n, cuts }, t) {
    const c = marks(n, cuts), tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, a: number, b: number): number => {
      calls++;
      const id = tree.add(parent, `${c[a]}-${c[b]}`);
      label.set(id, `cost(${a}, ${b})`);
      const again = seen.has(`${a},${b}`);
      seen.add(`${a},${b}`);
      if (b - a < 2) {
        tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `${c[a]}-${c[b]}: 0`, note: "0", grid: stick(c, a, b), vars: { a, b, returns: 0 }, message: `${again ? "Again. " : ""}No marks between ${c[a]} and ${c[b]}: nothing to cut, 0.` });
        return 0;
      }
      const len = c[b] - c[a];
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `${c[a]}-${c[b]}`, grid: stick(c, a, b), vars: { a, b },
        message: `${again ? `The piece ${c[a]} to ${c[b]} again, worked out from scratch. ` : ""}The piece from ${c[a]} to ${c[b]} is ${len} long, so its first cut costs ${len} wherever it is. Try each mark inside as the first cut.` });
      let best = Infinity;
      const tries: string[] = [];
      for (let k = a + 1; k < b; k++) {
        const here = go(id, a, k) + go(id, k, b);
        tries.push(`at ${c[k]}: ${here}`);
        best = Math.min(best, here);
      }
      const v = best + len;
      let ask: Ask = {};
      if (asked < 2 && tries.length > 1) { asked++; ask = { ask: { q: `Piece ${c[a]} to ${c[b]} (length ${len}). The two halves cost ${tries.join(", ")}. cost(${a}, ${b})?`, ...pick(`${v}`, `${best}`, asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `${c[a]}-${c[b]} = ${v}`, note: String(v), ...ask, grid: stick(c, a, b), vars: { a, b, returns: v }, message: `Halves after each first cut: ${tries.join("; ")}. Cheapest ${best}, plus ${len} for the first cut = ${v}.` });
      return v;
    };
    const ans = go(null, 0, c.length - 1);
    tree.replay(t, {
      intro: { line: 3, title: "Start", grid: stick(c, 0, c.length - 1), vars: { n }, message: `Each cut costs the length of the piece being cut, so the order matters. Add 0 and ${n} to the sorted marks. For a piece, try every mark as its first cut; the two halves are then cut the same way. Each node is a piece "from-to".` },
      finish: (gr) => ({ line: 3, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `The cheapest order costs ${ans}, after ${calls} calls. Pieces are worked out more than once (red), and with more marks the calls grow exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table by piece size",
  code: `function minCost(n, cuts)
    c ← [0] + sorted cuts + [n], m ← length(c)
    dp ← m × m grid, all 0
    for gap ← 2 to m - 1
        for a ← 0 to m - 1 - gap
            b ← a + gap
            dp[a][b] ← ∞
            for k ← a + 1 to b - 1
                here ← dp[a][k] + dp[k][b]
                dp[a][b] ← min(dp[a][b], here)
            dp[a][b] += c[b] - c[a]
    return dp[0][m - 1]
`,
  run({ n, cuts }, t) {
    const c = marks(n, cuts), m = c.length;
    const dp: (number | string)[][] = Array.from({ length: m }, (_, a) => Array.from({ length: m }, (_, b) => (b === a + 1 ? 0 : "")));
    const done: Record<string, Tone> = Object.fromEntries(Array.from({ length: m - 1 }, (_, a) => [`${a},${a + 1}`, "settled" as Tone]));
    const board = (hl: Record<string, Tone>) => ({ dense: true, rows: [["", ...c.map(String)], ...dp.map((row, a) => [String(c[a]), ...row])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, v]) => { const [x, y] = k.split(",").map(Number); return [`${x + 1},${y + 1}`, v]; })) });
    const D = (a: number, b: number) => dp[a][b] as number;
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: board({}), grid: stick(c, 0, m - 1), vars: { m },
      message: `dp[a][b] (row c[a], column c[b]) is the cheapest way to make every cut between marks c[a] and c[b]. Neighbouring marks have nothing between them: 0. Fill bigger pieces from smaller ones, by how many marks apart a and b are.` });
    for (let gap = 2; gap < m; gap++) for (let a = 0; a + gap < m; a++) {
      const b = a + gap, len = c[b] - c[a];
      let best = Infinity, bestK = a + 1;
      const tries: string[] = [];
      for (let k = a + 1; k < b; k++) { t.op(); const here = D(a, k) + D(k, b); tries.push(`at ${c[k]}: ${D(a, k)} + ${D(k, b)} = ${here}`); if (here < best) { best = here; bestK = k; } }
      dp[a][b] = best + len;
      let ask: Ask = {};
      if (asked < 2 && b - a > 2) { asked++; ask = { ask: { q: `Piece ${c[a]} to ${c[b]}: the cheapest halves cost ${best}. dp[${a}][${b}]?`, ...pick(`${best + len}`, `${best}`, asked) } }; }
      t.step({ ...ask, title: `${c[a]}-${c[b]} = ${dp[a][b]}`, key: a === 0 && b === m - 1, line: 11, array: [], board: board({ [`${a},${b}`]: "found", [`${a},${bestK}`]: "compare", [`${bestK},${b}`]: "compare" }), grid: stick(c, a, b, bestK), vars: { gap, a, b },
        message: `Piece ${c[a]} to ${c[b]}, length ${len}. First cut ${tries.join("; ")}. Best at ${c[bestK]}: ${best} + ${len} = ${dp[a][b]}.` });
      done[`${a},${b}`] = "settled";
    }
    t.step({ title: `Answer ${dp[0][m - 1]}`, line: 12, array: [], board: board({ [`0,${m - 1}`]: "found" }), grid: stick(c, 0, m - 1), vars: { answer: dp[0][m - 1] }, done: "found",
      message: `dp[0][${m - 1}] = ${dp[0][m - 1]}: the cheapest way to make every cut. With k marks there are about k² / 2 pieces, each trying up to k first cuts: O(k³) time, O(k²) space.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (k) => ({ n: 3 * k + 3, cuts: Array.from({ length: k }, (_, i) => 3 * i + 2) }),
  [2, 3, 4, 5, 6, 7, 8],
);
