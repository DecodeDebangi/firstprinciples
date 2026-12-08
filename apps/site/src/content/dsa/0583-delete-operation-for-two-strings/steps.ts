import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { stringTable, twoFields, type TwoInput } from "../../concepts/45-dp-on-two-strings/steps";

export type Input = TwoInput;
export const example: Input = { a: "sing", b: "sign" };
export const fields: InputField[] = twoFields;

/** Calls the plain recursion makes. */
export function callsFor(a: string, b: string) {
  let c = 0;
  const d = (i: number, j: number): void => { c++; if (!i || !j) return; if (a[i - 1] === b[j - 1]) return d(i - 1, j - 1); d(i - 1, j); d(i, j - 1); };
  d(a.length, b.length);
  return c;
}

/** Shared with LC 712, where a deletion costs the letter's ASCII code instead of 1. */
export function deletePrepare(raw: Input): Prepared<Input> {
  const a = raw.a.trim().toLowerCase(), b = raw.b.trim().toLowerCase();
  if (!a.length || !b.length) return { error: "Type both words." };
  if (!/^[a-z]+$/.test(a + b)) return { error: "Use the letters a to z." };
  if (a.length > 5 || b.length > 5) return { error: "Use at most 5 letters per word so the table fits." };
  const k = callsFor(a, b);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Try shorter words.` };
  return { input: { a, b } };
}
export const prepare = deletePrepare;

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type T = Parameters<Approach<Input>["run"]>[1];
export type Cost = { of: (ch: string) => number; unit: string; name: (ch: string) => string };
export const ones: Cost = { of: () => 1, unit: "deletion", name: (ch) => `'${ch}'` };
const opts = (right: number, others: number[], asked: number) => {
  const o = [`${right}`, ...others.map(String)].filter((x, k, a) => a.indexOf(x) === k).slice(0, 3);
  if (o.length < 2) o.push(`${right + 1}`);
  const options = asked % 2 ? o : [...o].reverse();
  return { options, answer: options.indexOf(`${right}`) };
};

/** del(i, j): the cheapest deletions making the first i letters of a equal to the first j of b. */
export function deleteRecurse(a: string, b: string, t: T, cost: Cost) {
  const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
  let repeats = 0, asked = 0;
  const sumOf = (s: string) => [...s].reduce((x, ch) => x + cost.of(ch), 0);
  const go = (parent: string | null, i: number, j: number): number => {
    const id = tree.add(parent, `${i},${j}`);
    label.set(id, `del(${i}, ${j})`);
    if (!i || !j) {
      const rest = a.slice(0, i) + b.slice(0, j), v = sumOf(rest);
      tree.log({ id, kind: "solution", line: 5, title: rest ? `Delete "${rest}"` : "Both empty", note: String(v), vars: { i, j, returns: v },
        message: rest ? `One side is empty, so everything left on the other, "${rest}", must go: ${v}.` : "Both prefixes are empty: nothing to delete." });
      return v;
    }
    const key = `${i},${j}`, again = seen.has(key);
    seen.add(key);
    if (again) repeats++;
    const x = a[i - 1], y = b[j - 1];
    if (x === y) {
      tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `'${x}' = '${y}'`, vars: { i, j },
        message: `${again ? `del(${i}, ${j}) again, from scratch. ` : ""}"${a.slice(0, i)}" and "${b.slice(0, j)}" end with the same letter '${x}': keep both, nothing to pay, and solve the rest.` });
      const v = go(id, i - 1, j - 1);
      tree.log({ id, kind: "call", line: 7, title: `del(${i}, ${j}) = ${v}`, note: String(v), vars: { i, j, returns: v }, message: `Keeping '${x}' costs nothing: ${v}.` });
      return v;
    }
    tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `'${x}' ≠ '${y}'`, vars: { i, j },
      message: `${again ? `del(${i}, ${j}) again, from scratch. ` : ""}"${a.slice(0, i)}" ends with '${x}' and "${b.slice(0, j)}" with '${y}'. They can't both stay last, so delete one of them (${cost.name(x)} or ${cost.name(y)}) and try both.` });
    const up = cost.of(x) + go(id, i - 1, j), left = cost.of(y) + go(id, i, j - 1), v = Math.min(up, left);
    let ask: Ask = {};
    if (asked < 2 && up !== left) { asked++; ask = { ask: { q: `Deleting '${x}' leads to ${up} in total, deleting '${y}' to ${left}. What does del(${i}, ${j}) return?`, ...opts(v, [Math.max(up, left), up + left], asked) } }; }
    tree.log({ id, kind: "call", line: 10, title: `del(${i}, ${j}) = ${v}`, note: String(v), ...ask, vars: { i, j, returns: v },
      message: `Delete '${x}': ${up}. Delete '${y}': ${left}. The cheaper is ${v}.` });
    return v;
  };
  const ans = go(null, a.length, b.length);
  tree.replay(t, {
    intro: { line: 2, title: "Start", vars: { a, b },
      message: `Look at the last letters of "${a}" and "${b}". If they match, keep them. If not, at least one of them must be deleted: try each and solve what's left. Each node is i,j: the first i letters of a against the first j of b. The number under it is the cheapest cost.` },
    finish: () => ({ line: 2, title: `Answer ${ans}`, vars: { answer: ans }, done: "found",
      message: `The cheapest is ${ans}. That took ${tree.nodes.length} calls for ${(a.length + 1) * (b.length + 1)} different (i, j) pairs${repeats ? `; ${repeats} were repeats (red)` : ""}. Every mismatch doubles the calls.` }),
    stackLabel: (id) => label.get(id)!,
  });
}

/** The same rule as a table, edges first, then row by row. */
export function deleteTable(a: string, b: string, t: T, cost: Cost) {
  const m = a.length, n = b.length;
  const dp: (number | string)[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
  dp[0][0] = 0;
  for (let i = 1; i <= m; i++) { t.op(); dp[i][0] = (dp[i - 1][0] as number) + cost.of(a[i - 1]); }
  for (let j = 1; j <= n; j++) { t.op(); dp[0][j] = (dp[0][j - 1] as number) + cost.of(b[j - 1]); }
  const done: Record<string, Tone> = {};
  for (let i = 0; i <= m; i++) done[`${i},0`] = "visited";
  for (let j = 0; j <= n; j++) done[`0,${j}`] = "visited";
  const title = "dp: cheapest deletions so far";
  t.step({ title: "Empty prefixes", line: 6, array: [], hideStage: true, grid: stringTable(title, a, b, dp, done), vars: { a, b },
    message: `dp[i][j] is the cheapest way to make the first i letters of "${a}" and the first j of "${b}" equal. Against an empty prefix everything must go, so row 0 and column 0 just add up the letters' costs.` });
  let asked = 0;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    t.op();
    const x = a[i - 1], y = b[j - 1];
    if (x === y) {
      dp[i][j] = dp[i - 1][j - 1];
      t.step({ title: `'${x}' = '${y}': ${dp[i][j]}`, line: 10, array: [], hideStage: true, grid: stringTable(title, a, b, dp, { ...done, [`${i - 1},${j - 1}`]: "compare", [`${i},${j}`]: "found" }), vars: { i, j },
        message: `'${x}' and '${y}' match: keep both. The cost is whatever the shorter prefixes cost, diagonally up-left: ${dp[i][j]}.` });
    } else {
      const up = (dp[i - 1][j] as number) + cost.of(x), left = (dp[i][j - 1] as number) + cost.of(y), v = Math.min(up, left);
      let ask: Ask = {};
      if (asked < 2 && up !== left) { asked++; ask = { ask: { q: `'${x}' ≠ '${y}'. Deleting '${x}' costs ${dp[i - 1][j]} + ${cost.of(x)} = ${up}; deleting '${y}' costs ${dp[i][j - 1]} + ${cost.of(y)} = ${left}. What's dp[${i}][${j}]?`, ...opts(v, [Math.max(up, left), Math.min(dp[i - 1][j] as number, dp[i][j - 1] as number)], asked) } }; }
      dp[i][j] = v;
      t.step({ ...ask, title: `'${x}' ≠ '${y}': ${v}`, line: 14, array: [], hideStage: true, grid: stringTable(title, a, b, dp, { ...done, [`${i - 1},${j}`]: "compare", [`${i},${j - 1}`]: "compare", [`${i},${j}`]: "active" }), vars: { i, j },
        message: `'${x}' ≠ '${y}'. Delete '${x}' (from above): ${dp[i - 1][j]} + ${cost.of(x)} = ${up}. Delete '${y}' (from the left): ${dp[i][j - 1]} + ${cost.of(y)} = ${left}. Cheaper: ${v}.` });
    }
    done[`${i},${j}`] = "settled";
  }
  const ans = dp[m][n] as number;
  t.step({ title: `Answer ${ans}`, line: 15, array: [], hideStage: true, grid: stringTable(title, a, b, dp, { ...done, [`${m},${n}`]: "found" }), vars: { answer: ans }, done: "found",
    message: `dp[${m}][${n}] = ${ans}. One step per cell: O(m · n) time and space (two rows would do).` });
  return ans;
}

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion on the last letters",
  code: `function minDistance(a, b)
    return del(m, n)
function del(i, j)  // a[0..i-1] vs b[0..j-1]
    if i = 0 or j = 0
        return i + j  // delete what's left
    if a[i - 1] = b[j - 1]
        return del(i - 1, j - 1)  // keep both
    up ← 1 + del(i - 1, j)  // delete a[i - 1]
    left ← 1 + del(i, j - 1)  // delete b[j - 1]
    return min(up, left)
`,
  run({ a, b }, t) { deleteRecurse(a, b, t, ones); },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table of deletions",
  code: `function minDistance(a, b)
    dp ← (m + 1) × (n + 1) table, dp[0][0] ← 0
    for i ← 1 to m
        dp[i][0] ← i  // delete all i letters
    for j ← 1 to n
        dp[0][j] ← j
    for i ← 1 to m
        for j ← 1 to n
            if a[i - 1] = b[j - 1]
                dp[i][j] ← dp[i - 1][j - 1]  // keep
                continue
            up ← dp[i - 1][j] + 1
            left ← dp[i][j - 1] + 1
            dp[i][j] ← min(up, left)
    return dp[m][n]
`,
  run({ a, b }, t) { deleteTable(a, b, t, ones); },
};

export const approaches = { recurse, table };

/** Words with nothing in common: every cell is a mismatch. */
export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ a: "ab".repeat(n).slice(0, n), b: "cd".repeat(n).slice(0, n) }),
  [1, 2, 3, 4, 5, 6],
);
