import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string; p: string };
export const example: Input = { s: "abcbd", p: "a*b?" };
export const fields: InputField[] = [
  { key: "s", label: "s", kind: "text" },
  { key: "p", label: "pattern (? and *)", kind: "text" },
];

function run(s: string, p: string) {
  let c = 0;
  const go = (i: number, j: number): boolean => { c++; if (j === p.length) return i === s.length; if (p[j] === "*") return go(i, j + 1) || (i < s.length && go(i + 1, j)); if (i < s.length && (p[j] === "?" || p[j] === s[i])) return go(i + 1, j + 1); return false; };
  go(0, 0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim().toLowerCase(), p = raw.p.trim().toLowerCase();
  if (s.length > 6 || p.length < 1 || p.length > 5) return { error: "Use up to 6 letters for s and 1 to 5 characters for the pattern." };
  if (!/^[a-z]*$/.test(s)) return { error: "s uses the letters a to z only." };
  if (!/^[a-z?*]+$/.test(p)) return { error: "The pattern uses letters, ? and * only." };
  const c = run(s, p);
  if (c > 30) return { error: `The plain recursion would make ${c} calls, too many to draw. Try a shorter string or fewer *.` };
  return { input: { s, p } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const fits = (s: string, p: string, i: number, j: number) => i < s.length && (p[j] === "?" || p[j] === s[i]);
const pair = (s: string, p: string, i: number, j: number) => {
  const width = Math.max(s.length, p.length, 1), pad = (w: string) => [...w.split(""), ...Array(width - w.length).fill("")];
  const tones: Record<string, Tone> = {};
  for (let k = 0; k < s.length; k++) tones[`0,${k}`] = k < i ? "discard" : k === i ? "compare" : "active";
  for (let k = 0; k < p.length; k++) tones[`1,${k}`] = k < j ? "discard" : k === j ? "compare" : "active";
  return { title: "s and pattern", rows: [pad(s), pad(p)], rowLabels: ["s", "p"], dense: true, tones };
};
const tf = (b: boolean) => (b ? "true" : "false");

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion",
  code: `function isMatch(s, p)
    return match(0, 0)
function match(i, j)  // s[i..] against p[j..]
    if j = length(p)
        return i = length(s)
    if p[j] = "*"
        if match(i, j + 1)  // * takes nothing
            return true
        return i < length(s) and match(i + 1, j)
    if i < length(s) and (p[j] = "?" or p[j] = s[i])
        return match(i + 1, j + 1)
    return false
`,
  run({ s, p }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): boolean => {
      calls++;
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `match(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      const panel = pair(s, p, i, j);
      const end = (v: boolean, line: number, title: string, message: string) => { tree.log({ id, kind: v ? "solution" : "call", line, title, note: tf(v), grid: panel, vars: { i, j, returns: tf(v) }, message }); return v; };
      if (j === p.length) return end(i === s.length, 5, i === s.length ? "Both done" : "Pattern done", i === s.length ? "The pattern and s ran out together: a match." : `The pattern is used up but "${s.slice(i)}" is left: no match.`);
      if (p[j] === "*") {
        tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `* at ${j}`, grid: panel, vars: { i, j }, message: `${again ? `match(${i}, ${j}) again, worked out from scratch. ` : ""}A * can take any number of letters. First let it take none: move past it in the pattern.` });
        if (go(id, i, j + 1)) return end(true, 8, `match(${i}, ${j}) = true`, "Taking nothing worked: true.");
        if (i >= s.length) return end(false, 9, `match(${i}, ${j}) = false`, "Taking nothing failed and s has no letters left for the * to take: false.");
        tree.log({ id, kind: "call", line: 9, title: `* takes "${s[i]}"`, grid: panel, vars: { i, j }, message: `Taking nothing failed. Let the * take "${s[i]}" and stay on the *: it may take more.` });
        const v = go(id, i + 1, j);
        return end(v, 9, `match(${i}, ${j}) = ${tf(v)}`, `Taking "${s[i]}" ${v ? "worked" : "failed too"}: ${tf(v)}.`);
      }
      const ok = fits(s, p, i, j);
      let ask: Ask = {};
      if (asked < 2 && i < s.length) { asked++; ask = { ask: { q: `Pattern character "${p[j]}", letter "${s[i]}". Do they fit?`, ...pick(ok ? "Yes" : "No", ok ? "No" : "Yes", asked) } }; }
      if (!ok) { tree.log({ id, kind: again ? "prune" : "call", line: 12, title: "No fit", note: "false", ...ask, grid: panel, vars: { i, j, returns: "false" }, message: i < s.length ? `"${p[j]}" doesn't fit "${s[i]}": false.` : `s is used up, but the pattern still needs "${p[j]}": false.` }); return false; }
      tree.log({ id, kind: again ? "prune" : "call", line: 11, title: `"${p[j]}" fits "${s[i]}"`, ...ask, grid: panel, vars: { i, j }, message: `"${p[j]}" fits "${s[i]}"${p[j] === "?" ? " (? fits any one letter)" : ""}. Move on in both.` });
      const v = go(id, i + 1, j + 1);
      return end(v, 11, `match(${i}, ${j}) = ${tf(v)}`, `The rest ${v ? "matched" : "didn't match"}: ${tf(v)}.`);
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: pair(s, p, 0, 0), vars: {}, message: `Compare from the front. A letter must equal its letter in s, ? fits any one letter, and * can take any number of letters, so try it taking none, then one more at a time. Each node "i,j" is a call (position in s, position in the pattern).` },
      finish: (gr) => ({ line: 2, title: `Answer ${tf(ans)}`, grid: gr, vars: { answer: tf(ans), calls }, done: ans ? "found" : "notfound", message: `"${p}" ${ans ? "matches" : "doesn't match"} "${s}", after ${calls} calls. With several *, the ways to split s between them multiply.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table",
  code: `function isMatch(s, p)
    // fits(i, j): i < n and p[j] is "?" or s[i]
    dp ← (n + 1) × (m + 1) grid, all false
    dp[n][m] ← true  // both empty
    for i ← n down to 0
        for j ← m - 1 down to 0
            if p[j] = "*"
                skip ← dp[i][j + 1]  // take none
                take ← i < n and dp[i + 1][j]
                dp[i][j] ← skip or take
            else if fits(i, j)
                dp[i][j] ← dp[i + 1][j + 1]
    return dp[0][0]
`,
  run({ s, p }, t) {
    const n = s.length, m = p.length;
    const dp: (boolean | null)[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (j === m ? i === n : null)));
    const show = (v: boolean | null) => (v === null ? "" : v ? "✓" : "·");
    const done: Record<string, Tone> = {};
    for (let i = 0; i <= n; i++) done[`${i},${m}`] = "settled";
    const board = (hl: Record<string, Tone>) => ({ rows: [["", ...p.split(""), "∅"], ...dp.map((row, i) => [i < n ? s[i] : "∅", ...row.map(show)])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, v]; })) });
    let asked = 0;
    t.step({ title: "Start", line: 4, array: [], board: board({ [`${n},${m}`]: "found" }), grid: pair(s, p, 0, 0), vars: { n, m },
      message: `dp[i][j] (row: the letter s[i], column: pattern character p[j]) says whether s[i..] matches p[j..]; ✓ is yes. With the pattern used up (∅ column), only an empty rest of s matches. Fill from the bottom-right.` });
    for (let i = n; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      t.op();
      let line: number, msg: string, hl: Record<string, Tone>;
      if (p[j] === "*") {
        const skip = dp[i][j + 1]!, take = i < n && dp[i + 1][j]!;
        dp[i][j] = skip || take; line = 10; hl = { [`${i},${j + 1}`]: "compare", ...(i < n ? { [`${i + 1},${j}`]: "compare" as Tone } : {}) };
        let ask: Ask = {};
        if (asked < 2 && skip !== take) { asked++; ask = { ask: { q: `A *. Taking nothing (right) is ${skip ? "✓" : "·"}; taking "${s[i]}" (below) is ${take ? "✓" : "·"}. dp[${i}][${j}]?`, ...pick(dp[i][j] ? "✓" : "·", dp[i][j] ? "·" : "✓", asked) } }; }
        msg = `A *: take nothing (right, ${skip ? "✓" : "·"})${i < n ? ` or take "${s[i]}" and stay on the * (below, ${take ? "✓" : "·"})` : ""}. ${dp[i][j] ? "✓" : "·"}.`;
        t.step({ ...ask, title: `dp[${i}][${j}] ${show(dp[i][j])}`, key: i === 0 && j === 0, line, array: [], board: board({ ...hl, [`${i},${j}`]: dp[i][j] ? "found" : "miss" }), grid: pair(s, p, i, j), vars: { i, j }, message: msg });
      } else {
        const ok = fits(s, p, i, j);
        dp[i][j] = ok ? dp[i + 1][j + 1]! : false; line = ok ? 12 : 11; hl = ok ? { [`${i + 1},${j + 1}`]: "compare" } : {};
        msg = ok ? `"${p[j]}" fits "${s[i]}": it matches if the rest does (diagonal, ${show(dp[i][j])}).` : i < n ? `"${p[j]}" doesn't fit "${s[i]}": ·.` : `s is used up but the pattern still needs "${p[j]}": ·.`;
        t.step({ title: `dp[${i}][${j}] ${show(dp[i][j])}`, key: i === 0 && j === 0, line, array: [], board: board({ ...hl, [`${i},${j}`]: dp[i][j] ? "found" : "miss" }), grid: pair(s, p, i, j), vars: { i, j }, message: msg });
      }
      done[`${i},${j}`] = dp[i][j] ? "settled" : "discard";
    }
    const ans = dp[0][0]!;
    t.step({ title: `Answer ${tf(ans)}`, line: 13, array: [], board: board({ "0,0": ans ? "found" : "miss" }), grid: pair(s, p, 0, 0), vars: { answer: tf(ans) }, done: ans ? "found" : "notfound",
      message: `dp[0][0] is ${ans ? "✓" : "·"}: "${p}" ${ans ? "matches" : "doesn't match"} "${s}". O(1) per cell: O(n · m) time and space.` });
  },
};

export const approaches = { recursion, table };

/** Several stars and a last letter that never fits: every split is tried. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "a".repeat(n), p: "*a*a*b" }),
  [2, 4, 6, 8, 10, 12],
);
