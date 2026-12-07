import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "bacbc" };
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

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const letters = (s: string, i: number, j: number, tone: Tone = "compare") => ({
  rows: [s.split("")],
  tones: Object.fromEntries(s.split("").map((_, k) => [`0,${k}`, (k === i || k === j ? tone : k > i && k < j ? "active" : "discard") as Tone])),
});
const lettersPanel = (s: string, i: number, j: number, tone: Tone = "compare") => ({ title: i <= j ? `s[${i}..${j}]` : "nothing left", colLabels: s.split("").map((_, k) => k), ...letters(s, i, j, tone) });
const sidePanel = (s: string, i: number, j: number, tone: Tone = "compare") => ({ title: "the word", dense: true, ...letters(s, i, j, tone) });
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion",
  code: `function minInsertions(s)
    return ins(0, n - 1)
function ins(i, j)  // inserts to fix s[i..j]
    if i ≥ j
        return 0
    if s[i] = s[j]
        return ins(i + 1, j - 1)
    return 1 + min(ins(i + 1, j), ins(i, j - 1))
`,
  run({ s }, t) {
    const n = s.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, j: number): number => {
      calls++;
      const word = i <= j ? s.slice(i, j + 1) : "";
      const id = tree.add(parent, word || "∅");
      label.set(id, `ins(${i}, ${j})`);
      const again = seen.has(`${i},${j}`);
      seen.add(`${i},${j}`);
      if (i >= j) {
        tree.log({ id, kind: again ? "prune" : "call", line: 5, title: word ? `"${word}" = 0` : "Empty", note: "0", grid: lettersPanel(s, i, j, "found"), vars: { i, j, returns: 0 }, message: `${again ? "Worked out again. " : ""}${word ? `One letter, "${word}", already reads the same both ways` : "Nothing left in the middle"}: 0 insertions.` });
        return 0;
      }
      if (s[i] === s[j]) {
        tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `${s[i]} = ${s[j]}`, grid: lettersPanel(s, i, j, "found"), vars: { i, j },
          message: `${again ? `"${word}" again, worked out from scratch. ` : ""}The ends of "${word}" are both "${s[i]}": they already mirror each other, so only the inside needs fixing.` });
        const v = go(id, i + 1, j - 1);
        tree.log({ id, kind: "call", line: 7, title: `ins(${i}, ${j}) = ${v}`, note: String(v), grid: lettersPanel(s, i, j, "found"), vars: { i, j, returns: v }, message: `"${word}" needs the same ${v} as its inside.` });
        return v;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `${s[i]} ≠ ${s[j]}`, grid: lettersPanel(s, i, j, "miss"), vars: { i, j },
        message: `${again ? `"${word}" again, worked out from scratch. ` : ""}"${s[i]}" and "${s[j]}" differ. Insert a copy of one end at the other end (1 insertion); then that end is matched and the rest still needs fixing. Try both.` });
      const a = go(id, i + 1, j), b = go(id, i, j - 1), v = 1 + Math.min(a, b);
      let ask: Ask = {};
      if (asked < 2) { asked++; ask = { ask: { q: `Matching "${s[i]}" leaves ${a} more to do; matching "${s[j]}" leaves ${b}. ins(${i}, ${j})?`, ...pick(`${v}`, `${Math.min(a, b)}`, asked) } }; }
      tree.log({ id, kind: "call", line: 8, title: `ins(${i}, ${j}) = ${v}`, note: String(v), ...ask, grid: lettersPanel(s, i, j, "miss"), vars: { i, j, returns: v }, message: `1 + min(${a}, ${b}) = ${v} for "${word}".` });
      return v;
    };
    const ans = go(null, 0, n - 1);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: lettersPanel(s, 0, n - 1), vars: { n }, message: `Look at the two ends. Matching ends already mirror each other; different ends need one insertion to match one of them. Each node is a call on the letters still to fix, with the insertions it needs under it.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `"${s}" needs ${ans} insertion${ans === 1 ? "" : "s"}, found after ${calls} calls. When the ends keep differing, every call makes two more: up to 2ⁿ calls.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table of ranges",
  code: `function minInsertions(s)
    dp ← n × n grid, all 0
    for i ← n - 2 down to 0
        for j ← i + 1 to n - 1
            if s[i] = s[j]
                dp[i][j] ← dp[i + 1][j - 1]
            else
                fixI ← dp[i + 1][j]
                fixJ ← dp[i][j - 1]
                dp[i][j] ← 1 + min(fixI, fixJ)
    return dp[0][n - 1]
`,
  run({ s }, t) {
    const n = s.length, dp: (number | string)[][] = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 0 : "")));
    const num = (i: number, j: number) => (i >= j ? 0 : (dp[i][j] as number));
    const done: Record<string, Tone> = Object.fromEntries(s.split("").map((_, k) => [`${k},${k}`, "settled" as Tone]));
    const panel = (hl: Record<string, Tone>) => {
      const all: Record<string, Tone> = { ...done, ...hl };
      return { dense: true, rows: [["", ...s.split("")], ...dp.map((r, i) => [s[i], ...r])], tones: Object.fromEntries(Object.entries(all).map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, v]; })) };
    };
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], grid: sidePanel(s, 0, n - 1), board: panel({}), vars: { n },
      message: "dp[i][j] will be the fewest insertions that turn s[i..j] into a palindrome. A single letter needs none (the 0s on the diagonal). Each range needs the shorter ranges inside it, so fill from the bottom row up." });
    for (let i = n - 2; i >= 0; i--) {
      for (let j = i + 1; j < n; j++) {
        t.op();
        const word = s.slice(i, j + 1), last = i === 0 && j === n - 1;
        if (s[i] === s[j]) {
          dp[i][j] = num(i + 1, j - 1);
          t.step({ title: `"${word}" = ${dp[i][j]}`, key: last, line: 6, array: [], grid: sidePanel(s, i, j, "found"), board: panel({ [`${i},${j}`]: "found", ...(i + 1 < j - 1 ? { [`${i + 1},${j - 1}`]: "compare" as Tone } : {}) }), vars: { i, j },
            message: `Both ends of "${word}" are "${s[i]}": no insertion for them, so it's the inside's ${dp[i][j]}.` });
        } else {
          const a = num(i + 1, j), b = num(i, j - 1), v = 1 + Math.min(a, b);
          dp[i][j] = v;
          let ask: Ask = {};
          if (asked < 2 && a !== b) { asked++; ask = { ask: { q: `"${word}": the range below needs ${a}, the one to the left needs ${b}. dp[${i}][${j}]?`, ...pick(`${v}`, `${1 + Math.max(a, b)}`, asked) } }; }
          t.step({ ...ask, title: `"${word}" = ${v}`, key: last, line: 10, array: [], grid: sidePanel(s, i, j, "miss"), board: panel({ [`${i},${j}`]: "found", [`${i + 1},${j}`]: "compare", [`${i},${j - 1}`]: "compare" }), vars: { i, j, fixI: a, fixJ: b },
            message: `"${s[i]}" ≠ "${s[j]}": insert one copy, then fix the rest. 1 + min(${a} below, ${b} to the left) = ${v}.` });
        }
        done[`${i},${j}`] = "settled";
      }
    }
    const ans = num(0, n - 1);
    t.step({ title: `Answer ${ans}`, line: 11, array: [], grid: sidePanel(s, 0, n - 1, "found"), board: panel({ [`0,${n - 1}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `dp[0][${n - 1}] = ${ans}: "${s}" needs ${ans} insertion${ans === 1 ? "" : "s"}. About n² / 2 cells, each in O(1): O(n²) time and space.` });
  },
};

export const approaches = { recursion, table };

/** All different letters, so every call splits in two. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "abcdefghijklmnop".slice(0, n) }),
  [2, 4, 6, 8, 10, 12],
);
