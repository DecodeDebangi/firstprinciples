import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { a: string; b: string };
export const example: Input = { a: "abd", b: "bcd" };
export const fields: InputField[] = [
  { key: "a", label: "a", kind: "text" },
  { key: "b", label: "b", kind: "text" },
];

function callsFor(a: string, b: string) {
  let c = 0;
  const go = (i: number, j: number): void => { c++; if (i === a.length || j === b.length) return; if (a[i] === b[j]) go(i + 1, j + 1); else { go(i + 1, j); go(i, j + 1); } };
  go(0, 0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.a.trim().toLowerCase(), b = raw.b.trim().toLowerCase();
  if (a.length < 1 || a.length > 6 || b.length < 1 || b.length > 6) return { error: "Use 1 to 6 letters in each word." };
  if (!/^[a-z]+$/.test(a + b)) return { error: "Use the letters a to z only." };
  const c = callsFor(a, b);
  if (c > 30) return { error: `The plain recursion would make ${c} calls, too many to draw. Try shorter words or more shared letters.` };
  return { input: { a, b } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const wordsPanel = (a: string, b: string, i: number, j: number) => {
  const width = Math.max(a.length, b.length), pad = (w: string) => [...w.split(""), ...Array(width - w.length).fill("")];
  const tones: Record<string, Tone> = {};
  for (let k = 0; k < a.length; k++) tones[`0,${k}`] = k < i ? "discard" : k === i ? "compare" : "active";
  for (let k = 0; k < b.length; k++) tones[`1,${k}`] = k < j ? "discard" : k === j ? "compare" : "active";
  if (i < a.length && j < b.length && a[i] === b[j]) { tones[`0,${i}`] = "found"; tones[`1,${j}`] = "found"; }
  return { title: "a and b", rows: [pad(a), pad(b)], rowLabels: ["a", "b"], dense: true, tones };
};

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try both letters",
  code: `function shortestCommonSupersequence(a, b)
    return scs(0, 0)
function scs(i, j)  // covers a[i..] and b[j..]
    if i = length(a)
        return b[j..]
    if j = length(b)
        return a[i..]
    if a[i] = b[j]
        return a[i] + scs(i + 1, j + 1)
    x ← a[i] + scs(i + 1, j)
    y ← b[j] + scs(i, j + 1)
    return the shorter of x and y
`,
  run({ a, b }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): string => {
      calls++;
      const id = tree.add(parent, `${i},${j}`);
      label.set(id, `scs(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      const panel = wordsPanel(a, b, i, j);
      if (i === a.length || j === b.length) {
        const rest = i === a.length ? b.slice(j) : a.slice(i);
        tree.log({ id, kind: again ? "prune" : "call", line: i === a.length ? 5 : 7, title: `Rest "${rest}"`, note: `"${rest}"`, grid: panel, vars: { i, j, returns: `"${rest}"` },
          message: `${again ? "Reached again. " : ""}${i === a.length ? `a is done, so the rest of b, "${rest}", goes on the end` : `b is done, so the rest of a, "${rest}", goes on the end`}${rest ? "" : " (nothing)"}.` });
        return rest;
      }
      if (a[i] === b[j]) {
        tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `${a[i]} = ${b[j]}`, grid: panel, vars: { i, j }, message: `${again ? `scs(${i}, ${j}) again, worked out from scratch. ` : ""}a[${i}] and b[${j}] are both "${a[i]}": write it once and it serves both words.` });
        const v = a[i] + go(id, i + 1, j + 1);
        tree.log({ id, kind: "call", line: 9, title: `"${v}"`, note: `"${v}"`, grid: panel, vars: { i, j, returns: `"${v}"` }, message: `"${a[i]}" + the rest = "${v}".` });
        return v;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 10, title: `${a[i]} ≠ ${b[j]}`, grid: panel, vars: { i, j }, message: `${again ? `scs(${i}, ${j}) again, worked out from scratch. ` : ""}"${a[i]}" and "${b[j]}" differ, so one of them comes first. Try writing "${a[i]}" first, then "${b[j]}" first.` });
      const x = a[i] + go(id, i + 1, j), y = b[j] + go(id, i, j + 1), v = y.length < x.length ? y : x;
      let ask: Ask = {};
      if (asked < 2 && x.length !== y.length) { asked++; ask = { ask: { q: `Writing "${a[i]}" first gives "${x}"; writing "${b[j]}" first gives "${y}". scs(${i}, ${j})?`, ...pick(`"${v}"`, `"${v === x ? y : x}"`, asked) } }; }
      tree.log({ id, kind: "call", line: 12, title: `"${v}"`, note: `"${v}"`, ...ask, grid: panel, vars: { i, j, returns: `"${v}"` }, message: `"${x}" (${x.length}) or "${y}" (${y.length}): keep ${x.length === y.length ? `"${v}", the first of two equally short ones` : `the shorter, "${v}"`}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: wordsPanel(a, b, 0, 0), vars: {}, message: `Build the answer from the front. A letter both words need next is written once; otherwise one word's letter goes first. Each node "i,j" is a call (next letter of a, next letter of b), with the shortest ending under it.` },
      finish: (gr) => ({ line: 2, title: `Answer "${ans}"`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `"${ans}" (${ans.length} letters) contains both "${a}" and "${b}", after ${calls} calls. Different letters split every call in two, so this grows exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Length table, then walk",
  code: `function shortestCommonSupersequence(a, b)
    len ← (n + 1) × (m + 1) grid
    len[i][m] ← n - i and len[n][j] ← m - j
    for i ← n - 1 down to 0
        for j ← m - 1 down to 0
            if a[i] = b[j]
                len[i][j] ← 1 + len[i + 1][j + 1]
            else
                x, y ← len[i + 1][j], len[i][j + 1]
                len[i][j] ← 1 + min(x, y)
    out, i, j ← "", 0, 0
    while i < n and j < m
        if a[i] = b[j]
            out += a[i], then i += 1, j += 1
        else if len[i + 1][j] ≤ len[i][j + 1]
            out += a[i], then i += 1
        else
            out += b[j], then j += 1
    return out + a[i..] + b[j..]
`,
  run({ a, b }, t) {
    const n = a.length, m = b.length;
    const len: (number | string)[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (j === m ? n - i : i === n ? m - j : "")));
    const done: Record<string, Tone> = {};
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i === n || j === m) done[`${i},${j}`] = "settled";
    const board = (hl: Record<string, Tone>) => ({ rows: [["", ...b.split(""), "∅"], ...len.map((row, i) => [i < n ? a[i] : "∅", ...row])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, v]) => { const [x, y] = k.split(",").map(Number); return [`${x + 1},${y + 1}`, v]; })) });
    const L = (i: number, j: number) => len[i][j] as number;
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: board({}), grid: wordsPanel(a, b, 0, 0), vars: { n, m },
      message: `First find only the lengths. len[i][j] (row a[i], column b[j]) is the shortest length that covers a[i..] and b[j..]. If one word is used up (∅), the rest of the other is the answer, so the last row and column are just counts.` });
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      t.op();
      let line: number, msg: string, hl: Record<string, Tone>;
      if (a[i] === b[j]) {
        len[i][j] = 1 + L(i + 1, j + 1); line = 7; hl = { [`${i + 1},${j + 1}`]: "compare" };
        msg = `"${a[i]}" in both: write it once, 1 + ${L(i + 1, j + 1)} = ${len[i][j]}.`;
      } else {
        const x = L(i + 1, j), y = L(i, j + 1);
        len[i][j] = 1 + Math.min(x, y); line = 10; hl = { [`${i + 1},${j}`]: "compare", [`${i},${j + 1}`]: "compare" };
        msg = `"${a[i]}" ≠ "${b[j]}": write one, then cover the rest. 1 + min(${x} below, ${y} right) = ${len[i][j]}.`;
      }
      let ask: Ask = {};
      if (asked < 1 && a[i] !== b[j] && L(i + 1, j) !== L(i, j + 1)) { asked++; ask = { ask: { q: `"${a[i]}" ≠ "${b[j]}". Below is ${L(i + 1, j)}, to the right ${L(i, j + 1)}. len[${i}][${j}]?`, ...pick(`${len[i][j]}`, `${1 + Math.max(L(i + 1, j), L(i, j + 1))}`, asked) } }; }
      t.step({ ...ask, title: `len[${i}][${j}] = ${len[i][j]}`, line, array: [], board: board({ ...hl, [`${i},${j}`]: "found" }), grid: wordsPanel(a, b, i, j), vars: { i, j }, message: msg });
      done[`${i},${j}`] = "settled";
    }
    let out = "", i = 0, j = 0;
    const path: Record<string, Tone> = {};
    t.step({ title: `Walk from ${len[0][0]}`, line: 11, array: [], board: board({ "0,0": "found" }), grid: wordsPanel(a, b, 0, 0), vars: { out: '""' },
      message: `The answer has ${len[0][0]} letters. Now walk from the top-left, writing the letter that each cell's value came from.` });
    while (i < n && j < m) {
      t.op();
      path[`${i},${j}`] = "visited";
      let line: number, msg: string;
      if (a[i] === b[j]) { out += a[i]; msg = `"${a[i]}" in both: write it once and move diagonally.`; i++; j++; line = 14; }
      else if (L(i + 1, j) <= L(i, j + 1)) {
        let ask: Ask = {};
        if (asked < 2) { asked++; ask = { ask: { q: `"${a[i]}" ≠ "${b[j]}". Below is ${L(i + 1, j)}, to the right ${L(i, j + 1)}. Which letter is written?`, ...pick(`"${a[i]}" from a`, `"${b[j]}" from b`, asked) } }; }
        out += a[i]; msg = `Below (${L(i + 1, j)}) is no longer than right (${L(i, j + 1)}): write a's "${a[i]}" and move down.`; i++; line = 16;
        t.step({ ...ask, title: `Write "${a[i - 1]}"`, line, array: [], board: board({ ...path, [`${i},${j}`]: "found" }), grid: wordsPanel(a, b, i, j), vars: { out: `"${out}"` }, message: msg });
        continue;
      } else { out += b[j]; msg = `Right (${L(i, j + 1)}) is shorter than below (${L(i + 1, j)}): write b's "${b[j]}" and move right.`; j++; line = 18; }
      t.step({ title: `Write "${out[out.length - 1]}"`, line, array: [], board: board({ ...path, [`${i},${j}`]: "found" }), grid: wordsPanel(a, b, i, j), vars: { out: `"${out}"` }, message: msg });
    }
    const rest = a.slice(i) + b.slice(j);
    out += rest;
    t.step({ title: `Answer "${out}"`, line: 19, array: [], board: board(path), grid: wordsPanel(a, b, i, j), vars: { answer: out }, done: "found",
      message: `${rest ? `One word is used up; add the rest, "${rest}". ` : ""}"${out}" contains both "${a}" and "${b}" in ${out.length} letters. The table is O(n · m) time and space; the walk adds O(n + m).` });
  },
};

export const approaches = { recursion, table };

/** Two words with no letters in common: every call splits. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ a: "abcdefgh".slice(0, n), b: "stuvwxyz".slice(0, n) }),
  [1, 2, 3, 4, 5, 6, 7],
);
