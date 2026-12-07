import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "abcab" };
export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];

function callsFor(s: string) {
  let c = 0;
  const go = (i: number, j: number): void => { c++; if (i >= j) return; if (s[i] === s[j]) go(i + 1, j - 1); else { go(i + 1, j); go(i, j - 1); } };
  go(0, s.length - 1);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim().toLowerCase();
  if (s.length < 1 || s.length > 7) return { error: "Use 1 to 7 letters." };
  if (!/^[a-z]+$/.test(s)) return { error: "Use the letters a to z only." };
  const c = callsFor(s);
  if (c > 30) return { error: `The plain recursion would make ${c} calls, too many to draw. Try a shorter word or more repeated letters.` };
  return { input: { s } };
}

const sidePanel = (s: string, i: number, j: number, tone: Tone = "compare") => ({ title: "the word", dense: true, ...letters(s, i, j, tone) });
type Ask = { ask?: { q: string; options: string[]; answer: number } };
const letters = (s: string, i: number, j: number, tone: Tone = "compare") => ({
  rows: [s.split("")],
  tones: Object.fromEntries(s.split("").map((_, k) => [`0,${k}`, (k === i || k === j ? tone : k > i && k < j ? "active" : "discard") as Tone])),
});
const lettersPanel = (s: string, i: number, j: number, tone: Tone = "compare") => ({ title: `s[${i}..${j}]`, colLabels: s.split("").map((_, k) => k), ...letters(s, i, j, tone) });

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion",
  code: `function longestPalindromeSubseq(s)
    return lps(0, n - 1)
function lps(i, j)  // best inside s[i..j]
    if i > j
        return 0
    if i = j
        return 1
    if s[i] = s[j]
        return 2 + lps(i + 1, j - 1)
    return max(lps(i + 1, j), lps(i, j - 1))
`,
  run({ s }, t) {
    const n = s.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): number => {
      calls++;
      const id = tree.add(parent, i <= j ? s.slice(i, j + 1) : "∅");
      label.set(id, `lps(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      if (i > j) {
        tree.log({ id, kind: "call", line: 5, title: "Empty", note: "0", grid: lettersPanel(s, i, j), vars: { i, j, returns: 0 }, message: "Nothing left between the two matched letters: 0." });
        return 0;
      }
      if (i === j) {
        tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `"${s[i]}" = 1`, note: "1", grid: lettersPanel(s, i, j, "found"), vars: { i, j, returns: 1 }, message: `${again ? "Worked out again. " : ""}A single letter "${s[i]}" is a palindrome of length 1.` });
        return 1;
      }
      if (s[i] === s[j]) {
        tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `${s[i]} = ${s[j]}`, grid: lettersPanel(s, i, j, "found"), vars: { i, j },
          message: `${again ? `"${s.slice(i, j + 1)}" again, worked out from scratch. ` : ""}The ends of "${s.slice(i, j + 1)}" are both "${s[i]}": they can wrap the best palindrome inside, so count 2 and look between them.` });
        const v = 2 + go(id, i + 1, j - 1);
        tree.log({ id, kind: "call", line: 9, title: `lps(${i}, ${j}) = ${v}`, note: String(v), grid: lettersPanel(s, i, j, "found"), vars: { i, j, returns: v }, message: `2 + ${v - 2} = ${v} for "${s.slice(i, j + 1)}".` });
        return v;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 10, title: `${s[i]} ≠ ${s[j]}`, grid: lettersPanel(s, i, j, "miss"), vars: { i, j },
        message: `${again ? `"${s.slice(i, j + 1)}" again, worked out from scratch. ` : ""}"${s[i]}" and "${s[j]}" differ, so they can't both be ends. Drop one: try without "${s[i]}", then without "${s[j]}".` });
      const a = go(id, i + 1, j), b = go(id, i, j - 1), v = Math.max(a, b);
      let ask: Ask = {};
      if (asked < 2) { asked++; const right = `${v}`, wrong = `${a + b}`; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Without "${s[i]}" the best is ${a}; without "${s[j]}" it's ${b}. lps(${i}, ${j})?`, options: o, answer: o.indexOf(right) } }; }
      tree.log({ id, kind: "call", line: 10, title: `lps(${i}, ${j}) = ${v}`, note: String(v), ...ask, grid: lettersPanel(s, i, j, "miss"), vars: { i, j, returns: v }, message: `max(${a}, ${b}) = ${v} for "${s.slice(i, j + 1)}".` });
      return v;
    };
    const ans = go(null, 0, n - 1);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: lettersPanel(s, 0, n - 1), vars: { n }, message: `Look at the two ends of the word. Matching ends can wrap the best palindrome inside; different ends mean one of them is left out. Each node is a call on the letters still in play, with its answer under it.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `The longest palindrome you can keep from "${s}" has ${ans} letter${ans === 1 ? "" : "s"}, after ${calls} calls. When the ends keep differing, every call makes two more: up to 2ⁿ calls.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table of ranges",
  code: `function longestPalindromeSubseq(s)
    dp ← n × n grid, all 0
    for i ← n - 1 down to 0
        dp[i][i] ← 1
        for j ← i + 1 to n - 1
            if s[i] = s[j]
                dp[i][j] ← 2 + dp[i + 1][j - 1]
            else
                skipI ← dp[i + 1][j]
                skipJ ← dp[i][j - 1]
                dp[i][j] ← max(skipI, skipJ)
    return dp[0][n - 1]
`,
  run({ s }, t) {
    const n = s.length, dp: (number | string)[][] = Array.from({ length: n }, () => Array(n).fill(""));
    const num = (i: number, j: number) => (i > j ? 0 : (dp[i][j] as number));
    const done: Record<string, Tone> = {};
    const panel = (hl: Record<string, Tone>) => {
      const all: Record<string, Tone> = { ...done, ...hl };
      return { dense: true, rows: [["", ...s.split("")], ...dp.map((r, i) => [s[i], ...r])], tones: Object.fromEntries(Object.entries(all).map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, v]; })) };
    };
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], grid: sidePanel(s, 0, n - 1), board: panel({}), vars: { n },
      message: "dp[i][j] will be the longest palindrome you can keep from s[i..j]. Each one needs shorter ranges inside it, so fill from the bottom row up: i from the end, j from i rightwards." });
    for (let i = n - 1; i >= 0; i--) {
      t.op();
      dp[i][i] = 1;
      t.step({ title: `"${s[i]}" = 1`, line: 4, array: [], grid: sidePanel(s, i, i, "found"), board: panel({ [`${i},${i}`]: "found" }), vars: { i }, message: `One letter, "${s[i]}", is a palindrome by itself: dp[${i}][${i}] = 1.` });
      done[`${i},${i}`] = "settled";
      for (let j = i + 1; j < n; j++) {
        t.op();
        const word = s.slice(i, j + 1);
        if (s[i] === s[j]) {
          const inner = num(i + 1, j - 1);
          dp[i][j] = 2 + inner;
          let ask: Ask = {};
          if (asked < 2 && j > i + 1) { asked++; const right = `${2 + inner}`, wrong = `${1 + inner}`; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `"${word}" starts and ends with "${s[i]}", and the best inside is ${inner}. dp[${i}][${j}]?`, options: o, answer: o.indexOf(right) } }; }
          t.step({ ...ask, title: `"${word}" = ${dp[i][j]}`, key: i === 0 && j === n - 1, line: 7, array: [], grid: sidePanel(s, i, j, "found"), board: panel({ [`${i},${j}`]: "found", ...(i + 1 <= j - 1 ? { [`${i + 1},${j - 1}`]: "compare" as Tone } : {}) }), vars: { i, j },
            message: `Both ends of "${word}" are "${s[i]}": 2 + ${inner} from the inside = ${dp[i][j]}.` });
        } else {
          const a = num(i + 1, j), b = num(i, j - 1), v = Math.max(a, b);
          dp[i][j] = v;
          let ask: Ask = {};
          if (asked < 2) { asked++; const right = `${v}`, wrong = `${a + b}`; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `"${word}": without "${s[i]}" the best is ${a}, without "${s[j]}" it's ${b}. dp[${i}][${j}]?`, options: o, answer: o.indexOf(right) } }; }
          t.step({ ...ask, title: `"${word}" = ${v}`, key: i === 0 && j === n - 1, line: 11, array: [], grid: sidePanel(s, i, j, "miss"), board: panel({ [`${i},${j}`]: "found", [`${i + 1},${j}`]: "compare", [`${i},${j - 1}`]: "compare" }), vars: { i, j, skipI: a, skipJ: b },
            message: `"${s[i]}" ≠ "${s[j]}", so drop one end: max(${a} below, ${b} to the left) = ${v}.` });
        }
        done[`${i},${j}`] = "settled";
      }
    }
    const ans = dp[0][n - 1] as number;
    t.step({ title: `Answer ${ans}`, line: 12, array: [], grid: sidePanel(s, 0, n - 1, "found"), board: panel({ [`0,${n - 1}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `dp[0][${n - 1}] = ${ans}: the longest palindrome you can keep from "${s}". About n² / 2 cells, each in O(1): O(n²) time and space.` });
  },
};

export const approaches = { recursion, table };

/** All different letters, so every call splits in two. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "abcdefghijklmnop".slice(0, n) }),
  [2, 4, 6, 8, 10, 12],
);
