import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { words: string };
export const example: Input = { words: "east bat t beast os eat at" };
export const fields: InputField[] = [{ key: "words", label: "words (split by spaces)", kind: "raw" }];

export const wordList = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean);

export function prepare(raw: Input): Prepared<Input> {
  const w = wordList(raw.words.toLowerCase());
  if (!w.length || w.length > 8) return { error: "Give 1 to 8 words, split by spaces." };
  if (w.some((x) => !/^[a-z]{1,6}$/.test(x))) return { error: "Words are 1 to 6 lowercase letters." };
  if (new Set(w).size !== w.length) return { error: "The words must be different." };
  return { input: { words: w.join(" ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
/** Is a equal to b with exactly one letter removed? */
const isPred = (a: string, b: string) => { if (a.length + 1 !== b.length) return false; for (let k = 0; k < b.length; k++) if (b.slice(0, k) + b.slice(k + 1) === a) return true; return false; };
const byLen = (w: string[]) => [...w].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const sortMsg = (w: string[]) => `Sort by length: ${w.join(", ")}. A word's predecessor is always one letter shorter, so it comes earlier.`;

const table: Approach<Input> = {
  id: "table",
  name: "Sort, then compare with every shorter word",
  code: `function longestStrChain(words)
    sort words by length
    dp ← array of n, all 1  // chain ending at i
    for i ← 0 to n - 1
        for j ← 0 to i - 1
            if words[j] = words[i] minus one letter
                dp[i] ← max(dp[i], dp[j] + 1)
    return max of dp
`,
  run({ words }, t) {
    const w = byLen(wordList(words)), n = w.length, dp = Array(n).fill(1) as number[];
    const grid = (upTo: number, tones: Record<string, Tone> = {}) => ({ title: "dp: longest chain ending here", rows: [dp.map((v, k) => (k <= upTo ? v : ""))], colLabels: w, tones });
    t.step({ title: "Sort", line: 2, array: w, tones: {}, grid: grid(-1), vars: { n }, message: sortMsg(w) });
    let asked = 0;
    for (let i = 0; i < n; i++) {
      const fit: number[] = [];
      for (let j = 0; j < i; j++) { t.op(w[i].length); if (isPred(w[j], w[i])) fit.push(j); }
      const v = fit.length ? 1 + Math.max(...fit.map((j) => dp[j])) : 1;
      let ask: Ask = {};
      if (asked < 2 && fit.length) {
        asked++;
        const o = [`${v}`, `${v - 1}`, `${v + 1}`];
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `"${w[fit[0]]}" is "${w[i]}" with one letter removed, and its chain is ${dp[fit[0]]}${fit.length > 1 ? ` (best among ${fit.length} such words: ${v - 1})` : ""}. How long is the chain ending at "${w[i]}"?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      dp[i] = v;
      const tones: Record<number, Tone> = { [i]: "active" };
      for (let j = 0; j < i; j++) tones[j] = fit.includes(j) ? "compare" : "discard";
      t.step({ ...ask, title: `"${w[i]}": ${v}`, line: 7, array: w, tones, grid: grid(i, { [`0,${i}`]: "found" }), vars: { i, [`dp[${i}]`]: v },
        message: fit.length ? `${fit.map((j) => `"${w[j]}"`).join(", ")} ${fit.length === 1 ? "is" : "are"} "${w[i]}" with one letter removed. The best chain there is ${v - 1}, so "${w[i]}" ends one of ${v}.` : `No earlier word is "${w[i]}" minus one letter: a chain of just 1.` });
    }
    const ans = Math.max(...dp), end = dp.indexOf(ans);
    t.step({ title: `Answer ${ans}`, line: 8, array: w, tones: { [end]: "found" }, grid: grid(n - 1, { [`0,${end}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `The longest chain has ${ans} words, ending at "${w[end]}". Every pair of words was compared, each in O(L): O(n² · L) time.` });
  },
};

const lookup: Approach<Input> = {
  id: "lookup",
  name: "Sort, then remove each letter and look the result up",
  code: `function longestStrChain(words)
    sort words by length
    best ← empty map  // word → chain ending there
    for each w in words
        best[w] ← 1
        for k ← 0 to length(w) - 1
            s ← w without its letter k
            if s in best
                best[w] ← max(best[w], best[s] + 1)
    return max of best's values
`,
  run({ words }, t) {
    const w = byLen(wordList(words)), best = new Map<string, number>();
    const grid = (tones: Record<string, Tone> = {}) => ({ title: "best: word → longest chain ending there", rows: best.size ? [[...best.values()]] : [[""]], colLabels: best.size ? [...best.keys()] : [""], tones });
    t.step({ title: "Sort", line: 2, array: w, tones: {}, grid: grid(), vars: {}, message: `${sortMsg(w)} Instead of comparing with every shorter word, remove each letter in turn and look the result up in a map.` });
    let asked = 0;
    w.forEach((x, i) => {
      const tries: string[] = [], hits: string[] = [];
      let v = 1;
      for (let k = 0; k < x.length; k++) { t.op(x.length); const s = x.slice(0, k) + x.slice(k + 1); if (tries.includes(s)) continue; tries.push(s); if (best.has(s)) { hits.push(s); v = Math.max(v, best.get(s)! + 1); } }
      let ask: Ask = {};
      if (asked < 2 && hits.length) {
        asked++;
        const o = [`${v}`, `${v - 1}`, `${v + 1}`];
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Removing one letter from "${x}" gives ${hits.map((h) => `"${h}" (chain ${best.get(h)})`).join(", ")}, which ${hits.length === 1 ? "is" : "are"} in the map. What's best["${x}"]?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      best.set(x, v);
      const keys = [...best.keys()];
      t.step({ ...ask, title: `"${x}": ${v}`, line: hits.length ? 9 : 5, array: w, tones: { [i]: "active" }, grid: grid({ [`0,${keys.indexOf(x)}`]: "found", ...Object.fromEntries(hits.map((h) => [`0,${keys.indexOf(h)}`, "compare" as Tone])) }), vars: { w: x, [`best[${x}]`]: v },
        message: `Remove each letter of "${x}": ${tries.map((s) => `"${s}"${best.has(s) && s !== x ? " ✓" : ""}`).join(", ")}. ${hits.length ? `Found ${hits.map((h) => `"${h}"`).join(", ")}, so the chain ending at "${x}" is ${v}.` : `None of them is a word seen so far: 1.`}` });
    });
    const ans = Math.max(...best.values());
    t.step({ title: `Answer ${ans}`, line: 10, array: w, tones: {}, grid: grid(), vars: { answer: ans }, done: "found",
      message: `The longest chain has ${ans} words. Each word tries L removals, each building a string of length L: O(n · L²) time, plus the sort. O(n · L) space for the map.` });
  },
};

export const approaches = { table, lookup };

export const growth = measureGrowth(
  [{ approach: table, slot: 1 }, { approach: lookup, slot: 3 }],
  (n) => ({ words: Array.from({ length: n }, (_, i) => "abcdef".slice(0, 1 + (i % 6)) + "xyzuvw"[Math.floor(i / 6) % 6]).filter((x, k, a) => a.indexOf(x) === k).join(" ") }),
  [4, 8, 16, 24, 32],
);
