import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string; t: string };
export const example: Input = { s: "abcbc", t: "bc" };
export const fields: InputField[] = [
  { key: "s", label: "s", kind: "text" },
  { key: "t", label: "t (find inside s)", kind: "text" },
];

function callsFor(s: string, t: string) {
  let c = 0;
  const go = (i: number, j: number): void => { c++; if (j === t.length || i === s.length) return; go(i + 1, j); if (s[i] === t[j]) go(i + 1, j + 1); };
  go(0, 0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim().toLowerCase(), t = raw.t.trim().toLowerCase();
  if (s.length < 1 || s.length > 7 || t.length < 1 || t.length > 4) return { error: "Use 1 to 7 letters for s and 1 to 4 for t." };
  if (!/^[a-z]+$/.test(s + t)) return { error: "Use the letters a to z only." };
  const c = callsFor(s, t);
  if (c > 30) return { error: `The plain recursion would make ${c} calls, too many to draw. Try shorter words.` };
  return { input: { s, t } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const wordsPanel = (s: string, t: string, i: number, j: number) => {
  const width = Math.max(s.length, t.length), pad = (w: string) => [...w.split(""), ...Array(width - w.length).fill("")];
  const tones: Record<string, Tone> = {};
  for (let k = 0; k < s.length; k++) tones[`0,${k}`] = k < i ? "discard" : k === i ? (s[i] === t[j] ? "found" : "compare") : "active";
  for (let k = 0; k < t.length; k++) tones[`1,${k}`] = k < j ? "settled" : k === j ? (s[i] === t[j] ? "found" : "compare") : "active";
  return { title: "s and t", rows: [pad(s), pad(t)], rowLabels: ["s", "t"], dense: true, tones };
};

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Skip or match",
  code: `function numDistinct(s, t)
    return ways(0, 0)
function ways(i, j)  // t[j..] inside s[i..]
    if j = length(t)
        return 1
    if i = length(s)
        return 0
    skip ← ways(i + 1, j)
    if s[i] = t[j]
        return skip + ways(i + 1, j + 1)
    return skip
`,
  run({ s, t: w }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): number => {
      calls++;
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `ways(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      const panel = wordsPanel(s, w, i, j);
      if (j === w.length) {
        tree.log({ id, kind: "solution", line: 5, title: "All of t: 1", note: "1", grid: panel, vars: { i, j, returns: 1 }, message: `Every letter of "${w}" is matched: one way.` });
        return 1;
      }
      if (i === s.length) {
        tree.log({ id, kind: again ? "prune" : "call", line: 7, title: "s ran out: 0", note: "0", grid: panel, vars: { i, j, returns: 0 }, message: `s is used up, but "${w.slice(j)}" is still unmatched: 0 ways.` });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `ways(${i}, ${j})`, grid: panel, vars: { i, j },
        message: `${again ? `ways(${i}, ${j}) again, worked out from scratch. ` : ""}Is "${s[i]}" (s[${i}]) used for "${w[j]}" (t[${j}])? First count the ways that skip it.` });
      const skip = go(id, i + 1, j);
      if (s[i] !== w[j]) {
        tree.log({ id, kind: "call", line: 11, title: `ways(${i}, ${j}) = ${skip}`, note: String(skip), grid: panel, vars: { i, j, skip, returns: skip }, message: `"${s[i]}" ≠ "${w[j]}", so skipping is the only option: ${skip}.` });
        return skip;
      }
      const use = go(id, i + 1, j + 1), v = skip + use;
      let ask: Ask = {};
      if (asked < 2 && skip && use) { asked++; ask = { ask: { q: `Skipping s[${i}] gives ${skip} way${skip === 1 ? "" : "s"}; matching it with t[${j}] gives ${use}. ways(${i}, ${j})?`, ...pick(`${v}`, `${Math.max(skip, use)}`, asked) } }; }
      tree.log({ id, kind: "call", line: 10, title: `ways(${i}, ${j}) = ${v}`, note: String(v), ...ask, grid: panel, vars: { i, j, skip, returns: v }, message: `"${s[i]}" = "${w[j]}": ${skip} skipping it + ${use} using it = ${v}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: wordsPanel(s, w, 0, 0), vars: {}, message: `Walk through s one letter at a time. Each letter is either skipped, or, if it equals the next letter of "${w}", used for it. Each node "i,j" is a call (position in s, position in t), with its count under it.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `"${w}" appears ${ans} time${ans === 1 ? "" : "s"} as a subsequence of "${s}", after ${calls} calls. Red calls repeat earlier ones; for longer words they grow exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table",
  code: `function numDistinct(s, t)
    dp ← (n + 1) × (m + 1) grid, all 0
    for i ← 0 to n
        dp[i][m] ← 1  // nothing left of t: one way
    for i ← n - 1 down to 0
        for j ← m - 1 down to 0
            dp[i][j] ← dp[i + 1][j]  // skip s[i]
            if s[i] = t[j]
                dp[i][j] += dp[i + 1][j + 1]
    return dp[0][0]
`,
  run({ s, t: w }, t) {
    const n = s.length, m = w.length;
    const dp: (number | string)[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (j === m ? 1 : i === n ? 0 : "")));
    const done: Record<string, Tone> = {};
    for (let i = 0; i <= n; i++) { done[`${i},${m}`] = "settled"; if (i === n) for (let j = 0; j < m; j++) done[`${n},${j}`] = "settled"; }
    const board = (hl: Record<string, Tone>) => ({ rows: [["", ...w.split(""), "∅"], ...dp.map((row, i) => [i < n ? s[i] : "∅", ...row])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, v]; })) });
    let asked = 0;
    t.step({ title: "Start", line: 4, array: [], board: board({}), grid: wordsPanel(s, w, 0, 0), vars: { n, m },
      message: `dp[i][j] (row: the letter s[i], column: the letter t[j]) counts the ways to find t[j..] in s[i..]. The ∅ column is "nothing left of t": 1 way. The ∅ row is "nothing left of s": 0 ways. Fill from the bottom-right.` });
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      t.op();
      const skip = dp[i + 1][j] as number, use = s[i] === w[j] ? (dp[i + 1][j + 1] as number) : 0, v = skip + use;
      dp[i][j] = v;
      let ask: Ask = {};
      if (asked < 2 && s[i] === w[j] && skip && use) { asked++; ask = { ask: { q: `"${s[i]}" matches "${w[j]}". Below is ${skip}, down-right is ${use}. dp[${i}][${j}]?`, ...pick(`${v}`, `${skip}`, asked) } }; }
      t.step({ ...ask, title: `dp[${i}][${j}] = ${v}`, key: i === 0 && j === 0, line: s[i] === w[j] ? 9 : 7, array: [], board: board({ [`${i},${j}`]: "found", [`${i + 1},${j}`]: "compare", ...(s[i] === w[j] ? { [`${i + 1},${j + 1}`]: "compare" as Tone } : {}) }), grid: wordsPanel(s, w, i, j), vars: { i, j },
        message: s[i] === w[j] ? `"${s[i]}" = "${w[j]}": ${skip} ways skipping it + ${use} using it = ${v}.` : `"${s[i]}" ≠ "${w[j]}": it can only be skipped, so take the ${skip} below.` });
      done[`${i},${j}`] = "settled";
    }
    t.step({ title: `Answer ${dp[0][0]}`, line: 10, array: [], board: board({ "0,0": "found" }), grid: wordsPanel(s, w, 0, 0), vars: { answer: dp[0][0] }, done: "found",
      message: `dp[0][0] = ${dp[0][0]}. One cell per pair of positions: O(n · m) time and space.` });
  },
};

export const approaches = { recursion, table };

/** s is all a's and t is a few a's: every choice matches. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "a".repeat(n), t: "aaa" }),
  [3, 6, 9, 12, 15, 18],
);
