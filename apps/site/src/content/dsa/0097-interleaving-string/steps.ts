import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { stringTable } from "../../concepts/45-dp-on-two-strings/steps";

export type Input = { a: string; b: string; s: string };
export const example: Input = { a: "aby", b: "acx", s: "acabxy" };
export const fields: InputField[] = [
  { key: "a", label: "a (down the side)", kind: "text" },
  { key: "b", label: "b (along the top)", kind: "text" },
  { key: "s", label: "s", kind: "text" },
];

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.a.trim().toLowerCase(), b = raw.b.trim().toLowerCase(), s = raw.s.trim().toLowerCase();
  if (!/^[a-z]*$/.test(a + b + s)) return { error: "Use the letters a to z." };
  if (a.length > 4 || b.length > 4) return { error: "Use at most 4 letters for a and for b, so the table fits." };
  if (s.length > 10) return { error: "Keep s to 10 letters or fewer." };
  return { input: { a, b, s } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: take the next letter from a or b",
  code: `function isInterleave(a, b, s)
    m, n ← length(a), length(b)
    if m + n ≠ length(s)
        return false
    return can(0, 0)
function can(i, j)  // a from i, b from j
    if i = m and j = n
        return true
    k ← i + j  // next letter of s
    if i < m and a[i] = s[k] and can(i + 1, j)
        return true
    if j < n and b[j] = s[k] and can(i, j + 1)
        return true
    return false
`,
  run({ a, b, s }, t) {
    const m = a.length, n = b.length;
    if (m + n !== s.length) {
      t.step({ title: "Wrong length", line: 4, array: [...s], vars: { answer: "false" }, done: "notfound",
        message: `a and b have ${m + n} letters together but s has ${s.length}. Every letter must be used exactly once, so the answer is false.` });
      return;
    }
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): boolean => {
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `can(${i}, ${j})`);
      const k = i + j;
      if (i === m && j === n) { tree.log({ id, kind: "solution", line: 8, title: "All used: true", note: "✓", vars: { i, j, returns: "true" }, message: `Every letter of a and b has been used, in order, and they spelled out all of "${s}". True.` }); return true; }
      const key = `${i},${j}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      const okA = i < m && a[i] === s[k], okB = j < n && b[j] === s[k];
      let ask: Ask = {};
      if (asked < 1 && okA && okB) { asked++; ask = { ask: { q: `s's next letter is '${s[k]}', and both a and b offer '${s[k]}' next. Which should be used?`, options: ["Try a first, and b if that fails", "Always a", "Always b"], answer: 0 } }; }
      tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `s[${k}] = '${s[k]}'`, ...ask, vars: { i, j, k },
        message: `${again ? `can(${i}, ${j}) again, from scratch. ` : ""}The next letter of s is '${s[k]}'. ${okA ? `a offers '${a[i]}': it fits` : i < m ? `a offers '${a[i]}': no` : "a is used up"}; ${okB ? `b offers '${b[j]}': it fits` : j < n ? `b offers '${b[j]}': no` : "b is used up"}.${okA && okB ? " Try a first." : ""}` });
      if (okA && go(id, i + 1, j)) { tree.log({ id, kind: "solution", line: 11, title: `can(${i}, ${j}) = true`, note: "✓", vars: { i, j, returns: "true" }, message: `Taking '${a[i]}' from a worked, so can(${i}, ${j}) is true.` }); return true; }
      if (okB && go(id, i, j + 1)) { tree.log({ id, kind: "solution", line: 13, title: `can(${i}, ${j}) = true`, note: "✓", vars: { i, j, returns: "true" }, message: `Taking '${b[j]}' from b worked, so can(${i}, ${j}) is true.` }); return true; }
      tree.log({ id, kind: "prune", line: 14, title: `can(${i}, ${j}) = false`, note: "✗", vars: { i, j, returns: "false" }, message: okA || okB ? `Every choice here led to a dead end: false.` : `Neither word offers '${s[k]}' next: a dead end, false.` });
      return false;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 5, title: "Start", vars: { a, b, s },
        message: `Can "${s}" be made by weaving "${a}" and "${b}" together, keeping each one's letters in order? Read s from the left: its next letter must be a's next letter or b's next letter. Each node i,j means i letters of a and j of b are used so far.` },
      finish: () => ({ line: 5, title: `Answer ${ans}`, vars: { answer: String(ans) }, done: ans ? "found" : "notfound",
        message: `${ans ? `Yes: "${s}" interleaves "${a}" and "${b}".` : `No: "${s}" can't be made from "${a}" and "${b}".`} The recursion made ${tree.nodes.length} calls${repeats ? `, ${repeats} of them repeats (red)` : ""}. When both words offer the same letter it branches, which can grow to O(2^(m+n)).` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table of prefixes",
  code: `function isInterleave(a, b, s)
    m, n ← length(a), length(b)
    if m + n ≠ length(s)
        return false
    dp ← (m + 1) × (n + 1) table, all false
    dp[0][0] ← true  // nothing used yet
    for i ← 0 to m
        for j ← 0 to n
            if i + j = 0
                continue
            k ← i + j - 1  // last letter used
            fromA ← i > 0 and a[i - 1] = s[k]
            fromB ← j > 0 and b[j - 1] = s[k]
            if fromA and dp[i - 1][j]
                dp[i][j] ← true
            if fromB and dp[i][j - 1]
                dp[i][j] ← true
    return dp[m][n]
`,
  run({ a, b, s }, t) {
    const m = a.length, n = b.length;
    if (m + n !== s.length) {
      t.step({ title: "Wrong length", line: 4, array: [...s], vars: { answer: "false" }, done: "notfound",
        message: `a and b have ${m + n} letters together but s has ${s.length}, so the answer is false.` });
      return;
    }
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(false) as boolean[]);
    dp[0][0] = true;
    const shown: (string)[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
    shown[0][0] = "✓";
    const title = "dp: first i of a and j of b make s's start";
    const done: Record<string, Tone> = { "0,0": "settled" };
    let asked = 0;
    t.step({ title: "Empty start", line: 6, array: [...s], tones: {}, grid: stringTable(title, a, b, shown, { "0,0": "found" }), vars: { a, b },
      message: `dp[i][j] says whether the first i letters of "${a}" and the first j of "${b}" can be woven into the first i + j letters of "${s}". Using nothing makes the empty start: dp[0][0] is true.` });
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      if (i + j === 0) continue;
      t.op();
      const k = i + j - 1, fromA = i > 0 && a[i - 1] === s[k], fromB = j > 0 && b[j - 1] === s[k];
      const viaA = fromA && dp[i - 1][j], viaB = fromB && dp[i][j - 1];
      dp[i][j] = viaA || viaB;
      let ask: Ask = {};
      if (asked < 2 && i > 0 && j > 0 && (fromA || fromB)) {
        asked++;
        const right = dp[i][j] ? "Yes" : "No", o = asked % 2 ? ["Yes", "No"] : ["No", "Yes"];
        ask = { ask: { q: `s[${k}] is '${s[k]}'. a's letter is '${a[i - 1]}' with dp above ${dp[i - 1][j] ? "✓" : "·"}; b's letter is '${b[j - 1]}' with dp to the left ${dp[i][j - 1] ? "✓" : "·"}. Is dp[${i}][${j}] true?`, options: o, answer: o.indexOf(right) } };
      }
      shown[i][j] = dp[i][j] ? "✓" : "·";
      const src: Record<string, Tone> = {};
      if (i > 0) src[`${i - 1},${j}`] = "compare";
      if (j > 0) src[`${i},${j - 1}`] = "compare";
      const why = [
        i > 0 ? (fromA ? `a's '${a[i - 1]}' matches s[${k}] = '${s[k]}'${dp[i - 1][j] ? " and the cell above is ✓" : ", but the cell above is ·"}` : `a's '${a[i - 1]}' isn't '${s[k]}'`) : "",
        j > 0 ? (fromB ? `b's '${b[j - 1]}' matches s[${k}] = '${s[k]}'${dp[i][j - 1] ? " and the cell to the left is ✓" : ", but the cell to the left is ·"}` : `b's '${b[j - 1]}' isn't '${s[k]}'`) : "",
      ].filter(Boolean).join("; ");
      t.step({ ...ask, title: `dp[${i}][${j}] ${dp[i][j] ? "✓" : "·"}`, line: viaB ? 17 : viaA ? 15 : 14, array: [...s], tones: { [k]: "active" }, grid: stringTable(title, a, b, shown, { ...done, ...src, [`${i},${j}`]: dp[i][j] ? "found" : "miss" }), vars: { i, j, k },
        message: `${why}. So dp[${i}][${j}] is ${dp[i][j]}.` });
      done[`${i},${j}`] = "settled";
    }
    const ans = dp[m][n];
    t.step({ title: `Answer ${ans}`, line: 18, array: [...s], tones: {}, grid: stringTable(title, a, b, shown, { ...done, [`${m},${n}`]: ans ? "found" : "miss" }), vars: { answer: String(ans) }, done: ans ? "found" : "notfound",
      message: `dp[${m}][${n}] is ${ans}. One step per cell: O(m · n) time; the table is O(m · n), or O(n) keeping one row.` });
  },
};

export const approaches = { recurse, table };

/** Words of all a's: both always offer the same letter, the recursion's worst case, ending in a mismatch. */
export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ a: "a".repeat(n), b: "a".repeat(n - 1) + "b", s: "a".repeat(2 * n - 1) + "c" }),
  [1, 2, 3, 4, 5],
);
