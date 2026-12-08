import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { stringTable } from "../../concepts/45-dp-on-two-strings/steps";

export type Input = { s: string; p: string };
export const example: Input = { s: "aab", p: "a*.b" };
export const fields: InputField[] = [
  { key: "s", label: "text s (down the side)", kind: "text" },
  { key: "p", label: "pattern p (along the top)", kind: "text" },
];

const fits = (c: string, x: string) => c === "." || c === x;

/** Calls the plain recursion makes. */
export function callsFor(s: string, p: string) {
  let k = 0;
  const go = (i: number, j: number): boolean => {
    k++;
    if (j === p.length) return i === s.length;
    const first = i < s.length && fits(p[j], s[i]);
    if (j + 1 < p.length && p[j + 1] === "*") return go(i, j + 2) || (first && go(i + 1, j));
    return first && go(i + 1, j + 1);
  };
  go(0, 0);
  return k;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim(), p = raw.p.trim();
  if (!/^[a-z]{0,5}$/.test(s)) return { error: "s is 0 to 5 lowercase letters." };
  if (!/^[a-z.*]{1,6}$/.test(p)) return { error: "p is 1 to 6 characters: letters, '.' and '*'." };
  if (/^\*|\*\*/.test(p)) return { error: "Each '*' must follow a letter or '.', so p can't start with '*' or have '**'." };
  const k = callsFor(s, p);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Try a shorter text or fewer stars.` };
  return { input: { s, p } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion along the pattern",
  code: `function isMatch(s, p)
    return match(0, 0)
function match(i, j)  // s from i, p from j
    if j = length(p)
        return i = length(s)
    first ← i < length(s) and fits(p[j], s[i])
    if j + 1 < length(p) and p[j + 1] = "*"
        if match(i, j + 2)  // x* used 0 times
            return true
        return first and match(i + 1, j)
    return first and match(i + 1, j + 1)
function fits(c, x)  // c is "." or equals x
    return c = "." or c = x
`,
  run({ s, p }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const rest = (i: number, j: number) => `"${s.slice(i)}" vs "${p.slice(j)}"`;
    const go = (parent: string | null, i: number, j: number): boolean => {
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `match(${i}, ${j})`);
      if (j === p.length) {
        const ok = i === s.length;
        tree.log({ id, kind: ok ? "solution" : "prune", line: 5, title: ok ? "Both used: true" : "Text left: false", note: ok ? "✓" : "✗", vars: { i, j, returns: String(ok) },
          message: ok ? "The pattern and the text are both used up: a match." : `The pattern is used up but "${s.slice(i)}" is left over: no match.` });
        return ok;
      }
      const key = `${i},${j}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      const first = i < s.length && fits(p[j], s[i]), star = j + 1 < p.length && p[j + 1] === "*";
      const firstWhy = i >= s.length ? "the text is used up" : first ? `'${p[j]}' matches '${s[i]}'` : `'${p[j]}' doesn't match '${s[i]}'`;
      if (star) {
        let ask: Ask = {};
        if (asked < 1) { asked++; ask = { ask: { q: `The pattern goes on with "${p[j]}*". How many '${p[j]}'s can it stand for?`, options: ["Any number, including none", "Exactly one", "At least one"], answer: 0 } }; }
        tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `"${p[j]}*" vs "${s.slice(i)}"`, ...ask, vars: { i, j },
          message: `${again ? `match(${i}, ${j}) again, from scratch. ` : ""}${rest(i, j)}. "${p[j]}*" can stand for none: first try skipping it. If that fails and ${firstWhy}, use it for one '${s[i] ?? ""}' and stay on the star.` });
        if (go(id, i, j + 2)) { tree.log({ id, kind: "solution", line: 9, title: `match(${i}, ${j}) = true`, note: "✓", vars: { i, j, returns: "true" }, message: `Using "${p[j]}*" zero times worked: true.` }); return true; }
        const r = first && go(id, i + 1, j);
        tree.log({ id, kind: r ? "solution" : "prune", line: 10, title: `match(${i}, ${j}) = ${r}`, note: r ? "✓" : "✗", vars: { i, j, returns: String(r) },
          message: first ? (r ? `Taking '${s[i]}' with "${p[j]}*" worked: true.` : `Taking '${s[i]}' with "${p[j]}*" didn't work either: false.`) : `Skipping failed, and ${firstWhy}: false.` });
        return r;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `'${p[j]}' vs '${s[i] ?? "end"}'`, vars: { i, j },
        message: `${again ? `match(${i}, ${j}) again, from scratch. ` : ""}${rest(i, j)}: ${firstWhy}.${first ? " Move on in both." : " No match here."}` });
      const r = first && go(id, i + 1, j + 1);
      if (first) tree.log({ id, kind: r ? "solution" : "prune", line: 11, title: `match(${i}, ${j}) = ${r}`, note: r ? "✓" : "✗", vars: { i, j, returns: String(r) }, message: `The rest ${r ? "matched" : "didn't match"}: ${r}.` });
      else tree.events[tree.events.length - 1] = { ...tree.events[tree.events.length - 1], kind: "prune", line: 11, note: "✗", vars: { i, j, returns: "false" } };
      return r;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", vars: { s, p },
        message: `Does the pattern "${p}" match all of "${s}"? '.' matches any one letter, and "x*" matches zero or more x's. Walk along both: a plain letter must match the next text letter; a starred one may be skipped or used again. Each node i,j means text from i, pattern from j.` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, vars: { answer: String(ans) }, done: ans ? "found" : "notfound",
        message: `${ans ? `"${p}" matches "${s}".` : `"${p}" doesn't match "${s}".`} That took ${tree.nodes.length} calls${repeats ? `, ${repeats} of them repeats (red)` : ""}. Several stars can make the calls grow exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table of prefixes",
  code: `function isMatch(s, p)
    m, n ← length(s), length(p)
    dp ← (m + 1) × (n + 1) table, all false
    dp[0][0] ← true  // empty matches empty
    for i ← 0 to m
        for j ← 1 to n
            q ← p[j - 1]
            if q = "*"
                x ← p[j - 2]  // the starred letter
                dp[i][j] ← dp[i][j - 2]  // none
                if i > 0 and fits(x, s[i - 1])
                    if dp[i - 1][j]  // one more x
                        dp[i][j] ← true
            else if i > 0 and fits(q, s[i - 1])
                dp[i][j] ← dp[i - 1][j - 1]
    return dp[m][n]
function fits(c, x)  // c is "." or equals x
    return c = "." or c = x
`,
  run({ s, p }, t) {
    const m = s.length, n = p.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(false) as boolean[]);
    dp[0][0] = true;
    const shown: string[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
    shown[0][0] = "✓";
    const title = "dp: first i letters vs first j of the pattern";
    const done: Record<string, Tone> = { "0,0": "settled" };
    let asked = 0;
    t.step({ title: "Empty vs empty", line: 4, array: [], hideStage: true, grid: stringTable(title, s, p, shown, { "0,0": "found" }), vars: { s, p },
      message: `dp[i][j] says whether the first j characters of the pattern match exactly the first i letters of "${s}". The empty pattern matches the empty text, so dp[0][0] is true. Column 0 is otherwise false: an empty pattern can't match letters.` });
    for (let i = 0; i <= m; i++) for (let j = 1; j <= n; j++) {
      t.op();
      const q = p[j - 1];
      let line: number, why: string;
      const src: Record<string, Tone> = {};
      if (q === "*") {
        const x = p[j - 2], zero = dp[i][j - 2], can = i > 0 && fits(x, s[i - 1]), more = can && dp[i - 1][j];
        dp[i][j] = zero || more;
        src[`${i},${j - 2}`] = "compare";
        if (can) src[`${i - 1},${j}`] = "compare";
        line = more ? 13 : 10;
        why = `"${x}*" used zero times: dp[${i}][${j - 2}] is ${zero}.${i === 0 ? "" : can ? ` '${x}' matches '${s[i - 1]}', so it can also take one more: dp[${i - 1}][${j}] is ${dp[i - 1][j]}.` : ` '${x}' doesn't match '${s[i - 1]}', so it can't take that letter.`}`;
      } else {
        const can = i > 0 && fits(q, s[i - 1]);
        dp[i][j] = can && dp[i - 1][j - 1];
        if (can) src[`${i - 1},${j - 1}`] = "compare";
        line = can ? 15 : 14;
        why = i === 0 ? `'${q}' needs a letter, and the text prefix is empty.` : can ? `'${q}' matches '${s[i - 1]}', so it's whatever the shorter prefixes give: dp[${i - 1}][${j - 1}] is ${dp[i - 1][j - 1]}.` : `'${q}' doesn't match '${s[i - 1]}'.`;
      }
      let ask: Ask = {};
      if (asked < 2 && i > 0 && Object.keys(src).length) {
        asked++;
        const right = dp[i][j] ? "true" : "false", o = asked % 2 ? ["true", "false"] : ["false", "true"];
        ask = { ask: { q: `Text "${s.slice(0, i)}", pattern "${p.slice(0, j)}". Does it match? (The compared cells are marked.)`, options: o, answer: o.indexOf(right) } };
      }
      shown[i][j] = dp[i][j] ? "✓" : "·";
      t.step({ ...ask, title: `"${s.slice(0, i)}" vs "${p.slice(0, j)}" ${dp[i][j] ? "✓" : "·"}`, line, array: [], hideStage: true, grid: stringTable(title, s, p, shown, { ...done, ...src, [`${i},${j}`]: dp[i][j] ? "found" : "miss" }), vars: { i, j },
        message: `${why} So dp[${i}][${j}] is ${dp[i][j]}.` });
      done[`${i},${j}`] = "settled";
    }
    const ans = dp[m][n];
    t.step({ title: `Answer ${ans}`, line: 16, array: [], hideStage: true, grid: stringTable(title, s, p, shown, { ...done, [`${m},${n}`]: ans ? "found" : "miss" }), vars: { answer: String(ans) }, done: ans ? "found" : "notfound",
      message: `dp[${m}][${n}] is ${ans}. Constant work per cell: O(m · n) time and space.` });
  },
};

export const approaches = { recurse, table };

/** "aaa…ab" against "a*a*a*…c": every star split is tried before failing. */
export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "a".repeat(n) + "b", p: "a*".repeat(n) + "c" }),
  [1, 2, 3, 4, 5],
);
