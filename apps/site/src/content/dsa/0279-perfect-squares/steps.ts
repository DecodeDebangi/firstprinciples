import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { dpGrid } from "../../concepts/55-one-dimensional-dp/steps";

export type Input = { n: number };

export const example: Input = { n: 8 };

export const fields: InputField[] = [{ key: "n", label: "n (1 to 8)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 8) return { error: "Use n from 1 to 8: n = 9 already makes the plain recursion 36 calls, and 12 makes 104." };
  return { input: raw };
}

const squaresUpTo = (a: number) => { const q: number[] = []; for (let k = 1; k * k <= a; k++) q.push(k * k); return q; };

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: try each square last",
  code: `function numSquares(n)
    if n = 0
        return 0
    best ← ∞
    for k ← 1 while k · k ≤ n
        best ← min(best, 1 + numSquares(n - k · k))
    return best
`,
  run({ n }, t) {
    const tree = new CallTree(), seen = new Set<number>(), label = new Map<string, string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, a: number): number => {
      const id = tree.add(parent, a);
      label.set(id, `squares(${a})`);
      if (a === 0) { tree.log({ id, kind: "solution", line: 3, title: "0: none", note: "0", vars: { n: a, returns: 0 }, message: "Nothing is left: 0 more squares needed. Return 0." }); return 0; }
      const again = seen.has(a);
      seen.add(a);
      if (again) repeats++;
      const sq = squaresUpTo(a);
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `squares(${a})`, vars: { n: a },
        message: `${again ? `${a} again, worked out from scratch a second time. ` : ""}The last square used could be ${sq.join(", ")}. Try each, leaving ${sq.map((x) => a - x).join(", ")}.` });
      const parts = sq.map((x) => ({ x, r: go(id, a - x) }));
      const best = Math.min(...parts.map((p) => 1 + p.r));
      let ask: Ask = {};
      if (parts.length > 1 && asked < 2) {
        asked++;
        const o = [`${best}`, ...parts.map((p) => `${p.r}`), `${best + 1}`].filter((x, k, arr) => arr.indexOf(x) === k).slice(0, 3);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `${parts.map((p) => `${a - p.x} needs ${p.r}`).join(", ")}. How many squares does ${a} need?`, options: opts, answer: opts.indexOf(`${best}`) } };
      }
      tree.log({ id, kind: "call", line: 7, title: `squares(${a}) = ${best}`, note: String(best), ...ask, vars: { n: a, returns: best },
        message: `${parts.map((p) => `${p.x} last: 1 + ${p.r}`).join("; ")}. Fewest: ${best}.` });
      return best;
    };
    const ans = go(null, n);
    tree.replay(t, {
      intro: { line: 1, title: "Start", vars: { n },
        message: `Write ${n} as a sum of square numbers (1, 4, 9, …) using as few as possible. The last square used could be any square up to ${n}; try each and solve what's left the same way. The number under each node is the fewest squares for it.` },
      finish: () => ({ line: 7, title: `Answer ${ans}`, vars: { answer: ans }, done: "found",
        message: `${n} needs ${ans} square${ans === 1 ? "" : "s"}. But ${tree.nodes.length} calls answered only ${seen.size + 1} different amounts${repeats ? `; ${repeats} were repeats (red), each redoing everything below it` : ""}. The calls grow exponentially with n.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table for every amount up to n",
  code: `function numSquares(n)
    dp ← array of n + 1, all ∞
    dp[0] ← 0
    for a ← 1 to n
        for k ← 1 while k · k ≤ a
            dp[a] ← min(dp[a], dp[a - k · k] + 1)
    return dp[n]
`,
  run({ n }, t) {
    const amounts = Array.from({ length: n + 1 }, (_, i) => i), dp = Array(n + 1).fill(Infinity) as number[];
    dp[0] = 0;
    const show = () => dp.map((v) => (v === Infinity ? "?" : v));
    const g = (tones: Record<string, Tone> = {}) => dpGrid(amounts, show(), tones, ["amount", "squares"]);
    t.step({ title: "dp[0] = 0", line: 3, array: [], grid: g({ "1,0": "found" }), vars: {},
      message: `dp[a] is the fewest squares that add up to a. dp[0] = 0. Each amount then tries every square k² ≤ a as the last one: dp[a] = 1 + dp[a − k²]. Squares play the part of coins in Coin Change.` });
    let asked = 0;
    for (let a = 1; a <= n; a++) {
      const sq = squaresUpTo(a);
      const parts = sq.map((x) => { t.op(); return { x, v: dp[a - x] + 1 }; });
      const best = Math.min(...parts.map((p) => p.v));
      let ask: Ask = {};
      if (parts.length > 1 && asked < 2) {
        asked++;
        const o = [`${best}`, ...parts.map((p) => `${p.v}`), `${best + 1}`].filter((x, k, arr) => arr.indexOf(x) === k).slice(0, 3);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Amount ${a}: ${parts.map((p) => `${p.x} last gives 1 + dp[${a - p.x}] = ${p.v}`).join(", ")}. What's dp[${a}]?`, options: opts, answer: opts.indexOf(`${best}`) } };
      }
      dp[a] = best;
      t.step({ ...ask, title: `dp[${a}] = ${best}`, line: 6, array: [], grid: g({ ...Object.fromEntries(parts.map((p) => [`1,${a - p.x}`, "compare" as Tone])), [`1,${a}`]: "found" }), vars: { a, [`dp[${a}]`]: best },
        message: `Amount ${a}: ${parts.map((p) => `${p.x} last: 1 + dp[${a - p.x}] = ${p.v}`).join("; ")}. Fewest: ${best}.` });
    }
    t.step({ title: `Answer ${dp[n]}`, line: 7, array: [], grid: g({ [`1,${n}`]: "found" }), vars: { answer: dp[n] }, done: "found",
      message: `dp[${n}] = ${dp[n]}. Each amount a tries about √a squares: O(n√n) time and O(n) space.` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ n }),
  [3, 5, 7, 9, 11],
);
