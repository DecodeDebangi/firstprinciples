import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "abcba" };
export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];

/** Calls the plain recursion makes. */
export function callsFor(s: string) {
  let c = 0;
  const g = (i: number, j: number): void => { c++; if (i > j) return; g(i + 1, j); for (let k = i + 1; k <= j; k++) if (s[k] === s[i]) { g(i + 1, k - 1); g(k, j); } };
  g(0, s.length - 1);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim().toLowerCase();
  if (!s.length) return { error: "Type a word." };
  if (!/^[a-z]+$/.test(s)) return { error: "Use the letters a to z." };
  if (s.length > 6) return { error: "Use at most 6 letters so the table fits." };
  const k = callsFor(s);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Try a shorter word.` };
  return { input: { s } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

/** The word, with i..j lit and k (if any) found. */
const row = (s: string, i: number, j: number, k: number | null = null) => ({
  title: "s", dense: true, rows: [[...s]], colLabels: [...s].map((_, c) => c),
  tones: Object.fromEntries([...s].map((_, c) => [`0,${c}`, (c === k ? "found" : c === i ? "compare" : c > i && c <= j ? "active" : "discard") as Tone])),
});
const part = (s: string, i: number, j: number) => (i > j ? "nothing" : `"${s.slice(i, j + 1)}"`);

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion on the first letter",
  code: `function strangePrinter(s)
    return turns(0, n - 1)
function turns(i, j)  // print s[i..j]
    if i > j
        return 0
    best ← 1 + turns(i + 1, j)  // s[i] on its own
    for k ← i + 1 to j
        if s[k] = s[i]  // one stroke covers i to k
            mid ← turns(i + 1, k - 1)
            best ← min(best, mid + turns(k, j))
    return best
`,
  run({ s }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): number => {
      calls++;
      const id = tree.add(parent, i > j ? "∅" : s.slice(i, j + 1));
      label.set(id, `turns(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      if (i > j) {
        tree.log({ id, kind: again ? "prune" : "solution", line: 5, title: "Empty: 0", note: "0", grid: row(s, i, j), vars: { i, j, returns: 0 }, message: `${again ? "Again. " : ""}Nothing to print: 0 turns.` });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `turns(${i}, ${j})`, grid: row(s, i, j), vars: { i, j },
        message: `${again ? `turns(${i}, ${j}) again, worked out from scratch. ` : ""}Print ${part(s, i, j)}. Its first letter '${s[i]}' needs a stroke. Either that stroke covers only '${s[i]}' (1 + the rest), or it reaches on to a later '${s[i]}' and prints both at once.` });
      t.op();
      const alone = 1 + go(id, i + 1, j);
      let best = alone;
      const tries: string[] = [`'${s[i]}' alone: ${alone}`];
      for (let k = i + 1; k <= j; k++) {
        t.op();
        if (s[k] !== s[i]) continue;
        const mid = go(id, i + 1, k - 1), rest = go(id, k, j);
        tries.push(`share with position ${k}: ${mid} + ${rest} = ${mid + rest}`);
        best = Math.min(best, mid + rest);
      }
      let ask: Ask = {};
      if (asked < 2 && tries.length > 1) { asked++; ask = { ask: { q: `For ${part(s, i, j)}: ${tries.map((x) => x.split(": ").pop()).join(" or ")}. What does turns(${i}, ${j}) return?`, ...pick(best, alone === best ? best + 1 : alone, asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `turns(${i}, ${j}) = ${best}`, note: String(best), ...ask, grid: row(s, i, j), vars: { i, j, returns: best },
        message: `${tries.join("; ")}. Fewest: ${best}.` });
      return best;
    };
    const n = s.length, ans = go(null, 0, n - 1);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: row(s, 0, n - 1), vars: { s },
        message: `The printer prints one letter over any stretch, covering whatever was there. Each node is the part of "${s}" still to print; the number under it is the fewest turns for it.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found",
        message: `"${s}" takes ${ans} turns. That took ${calls} calls; the same stretches were solved more than once (red).` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table of stretches",
  code: `function strangePrinter(s)
    dp ← n × n grid, 0 when i > j
    for i ← n - 1 down to 0
        for j ← i to n - 1
            dp[i][j] ← 1 + dp[i + 1][j]  // alone
            for k ← i + 1 to j
                if s[k] = s[i]  // share a stroke
                    c ← dp[i + 1][k - 1] + dp[k][j]
                    dp[i][j] ← min(dp[i][j], c)
    return dp[0][n - 1]
`,
  run({ s }, t) {
    const n = s.length;
    const dp: (number | string)[][] = Array.from({ length: n }, () => Array(n).fill(""));
    const D = (a: number, b: number) => (a > b ? 0 : (dp[a][b] as number));
    const done: Record<string, Tone> = {};
    const board = (hl: Record<string, Tone>) => ({ dense: true, rows: [["", ...[...s].map((ch, c) => `${c}:${ch}`)], ...dp.map((r, a) => [`${a}:${s[a]}`, ...r])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, x]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, x]; })) });
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: board({}), grid: row(s, 0, n - 1), vars: { s },
      message: `dp[i][j] (row i, column j) is the fewest turns to print s[i..j]. Each cell reads the row below (i + 1) and cells to its left in its own row, so fill from the bottom row up, left to right.` });
    for (let i = n - 1; i >= 0; i--) for (let j = i; j < n; j++) {
      t.op();
      const alone = 1 + D(i + 1, j);
      let best = alone, bk = -1;
      const tries: string[] = [`'${s[i]}' alone: 1 + ${D(i + 1, j)} = ${alone}`];
      for (let k = i + 1; k <= j; k++) {
        t.op();
        if (s[k] !== s[i]) continue;
        const c = D(i + 1, k - 1) + D(k, j);
        tries.push(`share with ${k}: ${D(i + 1, k - 1)} + ${D(k, j)} = ${c}`);
        if (c < best) { best = c; bk = k; }
      }
      let ask: Ask = {};
      if (asked < 2 && tries.length > 1 && i < j) { asked++; ask = { ask: { q: `${part(s, i, j)}: printing '${s[i]}' alone gives ${alone}; sharing its stroke gives ${tries.slice(1).map((x) => x.split("= ").pop()).join(" or ")}. dp[${i}][${j}]?`, ...pick(best, alone === best ? best + 1 : alone, asked) } }; }
      dp[i][j] = best;
      const hl: Record<string, Tone> = { [`${i},${j}`]: "found" };
      if (bk < 0 && i < j) hl[`${i + 1},${j}`] = "compare";
      if (bk >= 0) { if (bk - 1 >= i + 1) hl[`${i + 1},${bk - 1}`] = "compare"; hl[`${bk},${j}`] = "compare"; }
      t.step({ ...ask, title: `${part(s, i, j)}: ${best}`, key: i === 0 && j === n - 1, line: bk >= 0 ? 9 : 5, array: [], board: board(hl), grid: row(s, i, j, bk >= 0 ? bk : null), vars: { i, j },
        message: i === j ? `A single letter '${s[i]}': one turn.` : `${part(s, i, j)}: ${tries.join("; ")}. Fewest: ${best}.` });
      done[`${i},${j}`] = "settled";
    }
    const ans = D(0, n - 1);
    t.step({ title: `Answer ${ans}`, line: 10, array: [], board: board({ [`0,${n - 1}`]: "found" }), grid: row(s, 0, n - 1), vars: { answer: ans }, done: "found",
      message: `dp[0][${n - 1}] = ${ans} turns for "${s}". About n² / 2 stretches, each checking up to n letters: O(n³) time, O(n²) space.` });
  },
};

export const approaches = { recursion, table };

/** Repeating "ab" makes many shared strokes to try. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "ab".repeat(n).slice(0, n + 1) }),
  [1, 2, 3, 4, 5, 6, 7],
);
