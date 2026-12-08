import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { strs: string; m: number; n: number };
export const example: Input = { strs: "110 10 0 1", m: 2, n: 2 };
export const fields: InputField[] = [
  { key: "strs", label: "strings of 0s and 1s (split by spaces)", kind: "raw" },
  { key: "m", label: "m: most 0s", kind: "number" },
  { key: "n", label: "n: most 1s", kind: "number" },
];

export const strList = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean);
const zeros = (s: string) => [...s].filter((c) => c === "0").length;

/** Calls the plain recursion makes. */
export function callsFor(S: string[], m: number, n: number) {
  let c = 0;
  const go = (i: number, a: number, b: number) => { c++; if (i === S.length) return; go(i + 1, a, b); const z = zeros(S[i]), o = S[i].length - z; if (z <= a && o <= b) go(i + 1, a - z, b - o); };
  go(0, m, n);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const S = strList(raw.strs);
  if (!S.length || S.length > 6 || S.some((s) => !/^[01]{1,6}$/.test(s))) return { error: "Give 1 to 6 strings of 0s and 1s (up to 6 characters each), split by spaces." };
  if (![raw.m, raw.n].every((x) => Number.isInteger(x) && x >= 0 && x <= 4)) return { error: "Use m and n from 0 to 4, so the table fits." };
  const k = callsFor(S, raw.m, raw.n);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Use fewer strings.` };
  return { input: { strs: S.join(" "), m: raw.m, n: raw.n } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const panel = (S: string[], i: number) => ({ title: "strings", rows: [S, S.map((s) => `${zeros(s)}·${s.length - zeros(s)}`)], rowLabels: ["s", "0s·1s"], colLabels: S.map((_, k) => k), tones: i < S.length ? { [`0,${i}`]: "active" as Tone, [`1,${i}`]: "active" as Tone } : {} });

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: take or skip each string",
  code: `function findMaxForm(strs, m, n)
    return most(0, m, n)
function most(i, a, b)  // a 0s and b 1s still free
    if i = length(strs)
        return 0
    best ← most(i + 1, a, b)  // skip strs[i]
    z ← 0s in strs[i], o ← 1s in strs[i]
    if z ≤ a and o ≤ b
        take ← 1 + most(i + 1, a - z, b - o)
        best ← max(best, take)
    return best
`,
  run({ strs, m, n }, t) {
    const S = strList(strs), tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number, a: number, b: number): number => {
      const id = tree.add(parent, `${a}·${b}`);
      label.set(id, `most(${i}, ${a}, ${b})`);
      if (i === S.length) { tree.log({ id, kind: "solution", line: 5, title: "No strings left", note: "0", grid: panel(S, i), vars: { i, a, b, returns: 0 }, message: `No strings left to choose: 0 more.` }); return 0; }
      const key = `${i},${a},${b}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      const z = zeros(S[i]), o = S[i].length - z, fits = z <= a && o <= b;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `"${S[i]}"?`, grid: panel(S, i), vars: { i, a, b },
        message: `${again ? `most(${i}, ${a}, ${b}) again: same strings left, same budget, worked out from scratch. ` : ""}"${S[i]}" has ${z} zero${z === 1 ? "" : "s"} and ${o} one${o === 1 ? "" : "s"}; ${a} zero${a === 1 ? "" : "s"} and ${b} one${b === 1 ? "" : "s"} are free. ${fits ? "First skip it, then try taking it." : "It doesn't fit, so it can only be skipped."}` });
      const skip = go(id, i + 1, a, b);
      if (!fits) {
        tree.log({ id, kind: "call", line: 11, title: `most(${i}, ${a}, ${b}) = ${skip}`, note: String(skip), grid: panel(S, i), vars: { i, a, b, returns: skip }, message: `Only skipping was possible: ${skip}.` });
        return skip;
      }
      const take = 1 + go(id, i + 1, a - z, b - o);
      const v = Math.max(skip, take);
      let ask: Ask = {};
      if (asked < 2 && skip !== take) {
        asked++;
        const o2 = [`${v}`, `${Math.min(skip, take)}`, `${skip + take}`].filter((x, k, arr) => arr.indexOf(x) === k);
        const opts = asked % 2 ? o2 : [...o2].reverse();
        ask = { ask: { q: `Skipping "${S[i]}" gives ${skip}; taking it gives 1 + ${take - 1} = ${take}. What does most(${i}, ${a}, ${b}) return?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      tree.log({ id, kind: "call", line: 10, title: `most(${i}, ${a}, ${b}) = ${v}`, note: String(v), ...ask, grid: panel(S, i), vars: { i, a, b, returns: v },
        message: `Skip: ${skip}. Take: 1 + ${take - 1} = ${take}. Keep the larger: ${v}.` });
      return v;
    };
    const ans = go(null, 0, m, n);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: panel(S, 0), vars: { m, n },
        message: `Choose as many strings as possible using at most ${m} zeros and ${n} ones in total. Each string is taken or skipped. Each node shows the zeros·ones still free; the number under it is the most strings that can still be added.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans }, done: "found",
        message: `At most ${ans} string${ans === 1 ? "" : "s"}. That took ${tree.nodes.length} calls: two choices per string, O(2ⁿ) in the number of strings${repeats ? `, and ${repeats} call${repeats === 1 ? " was" : "s were"} a repeat (red)` : ""}.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "A table over both budgets, filled downwards",
  code: `function findMaxForm(strs, m, n)
    dp ← (m + 1) × (n + 1) table, all 0
    for each s in strs
        z ← 0s in s, o ← 1s in s
        for a ← m down to z  // each string once
            for b ← n down to o
                take ← dp[a - z][b - o] + 1
                dp[a][b] ← max(dp[a][b], take)
    return dp[m][n]
`,
  run({ strs, m, n }, t) {
    const S = strList(strs), dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0) as number[]);
    const grid = (tones: Record<string, Tone>) => ({ title: "dp: zeros ↓, ones →", rows: dp.map((r) => [...r]), rowLabels: dp.map((_, a) => `0s ${a}`), colLabels: dp[0].map((_, b) => `1s ${b}`), tones });
    t.step({ title: "All 0", line: 2, array: [], grid: grid({}), vars: { m, n },
      message: `dp[a][b] is the most strings (of those seen so far) that fit in a zeros and b ones. With no strings seen, every cell is 0. It's a knapsack with two limits, so each string is added going down in both.` });
    let asked = 0;
    S.forEach((s, i) => {
      const z = zeros(s), o = s.length - z, changed: string[] = [], from: string[] = [];
      let askCell: { a: number; b: number; old: number; take: number } | null = null;
      for (let a = m; a >= z; a--) for (let b = n; b >= o; b--) {
        t.op();
        const take = dp[a - z][b - o] + 1;
        if (take > dp[a][b]) { if (!askCell) askCell = { a, b, old: dp[a][b], take }; dp[a][b] = take; changed.push(`${a},${b}`); from.push(`${a - z},${b - o}`); }
      }
      let ask: Ask = {};
      if (askCell && asked < 2 && i > 0) {
        asked++;
        const { a, b, old, take } = askCell;
        const o2 = [`${take}`, `${old}`, `${take + 1}`].filter((x, k, arr) => arr.indexOf(x) === k);
        const opts = asked % 2 ? o2 : [...o2].reverse();
        ask = { ask: { q: `"${s}" uses ${z} zero${z === 1 ? "" : "s"} and ${o} one${o === 1 ? "" : "s"}. dp[${a}][${b}] is ${old} and dp[${a - z}][${b - o}] is ${take - 1}. What's dp[${a}][${b}] after "${s}"?`, options: opts, answer: opts.indexOf(`${take}`) } };
      }
      const tones: Record<string, Tone> = Object.fromEntries([...from.filter((f) => !changed.includes(f)).map((f) => [f, "compare" as Tone]), ...changed.map((c) => [c, "found" as Tone])]);
      t.step({ ...ask, title: `Add "${s}"`, line: changed.length ? 8 : 5, array: [], grid: grid(tones), vars: { s, z, o },
        message: z > m || o > n ? `"${s}" needs ${z} zeros and ${o} ones: more than the budget, so nothing changes.` : changed.length
          ? `"${s}" uses ${z}·${o}. For each budget a·b, taking it gives dp[a − ${z}][b − ${o}] + 1. That beat the old value in ${changed.length} cell${changed.length === 1 ? "" : "s"} (green). Going down means the cells read still exclude "${s}".`
          : `"${s}" uses ${z}·${o}, but taking it never beats what's already there.` });
    });
    const ans = dp[m][n];
    t.step({ title: `Answer ${ans}`, line: 9, array: [], grid: grid({ [`${m},${n}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `dp[${m}][${n}] = ${ans}. Each string touches every cell once: O(k · m · n) time for k strings, O(m · n) space.` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (k) => ({ strs: Array.from({ length: k }, (_, i) => (i % 2 ? "1" : "0")).join(" "), m: k, n: k }),
  [2, 4, 6, 8, 10],
);
