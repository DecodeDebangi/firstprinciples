import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string; t: string };

export const example: Input = { s: "parade", t: "paddle" };

export const fields: InputField[] = [
  { key: "s", label: "s", kind: "text" },
  { key: "t", label: "t", kind: "text" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.s.length || !raw.t.length) return { error: "Give at least one letter in each string." };
  if (raw.s.length > 10 || raw.t.length > 10) return { error: "Use at most 10 letters each so the animation fits." };
  if (!/^[a-z]+$/.test(raw.s + raw.t)) return { error: "Use lowercase letters a to z." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const prefixes: Approach<Input> = {
  id: "prefixes",
  name: "Try each prefix of t",
  code: `function appendCharacters(s, t)
    for keep ← length(t) down to 0
        // is t[0..keep - 1] a subsequence of s?
        j ← 0
        for each ch in s
            if j < keep and ch = t[j]
                j ← j + 1
        if j = keep
            return length(t) - keep
`,
  run({ s, t: tt }, t) {
    const a = [...s], m = tt.length;
    let asked = 0;
    const tRow = (keep: number, j: number) => ({ title: "t", rows: [[...tt]], tones: Object.fromEntries([...tt].map((_, x) => [`0,${x}`, (x < j ? "found" : x < keep ? "miss" : "discard") as Tone])) });
    t.step({ title: "Start", line: 2, array: a, grid: { title: "t", rows: [[...tt]] }, vars: {},
      message: `Letters can only be added to the end of s. So some front part of t must already appear in s, in order (not necessarily side by side), and the rest gets appended. Try the longest front part first.` });
    for (let keep = m; keep >= 0; keep--) {
      let j = 0;
      const hit: Record<number, Tone> = {};
      a.forEach((ch, i) => { t.op(); if (j < keep && ch === tt[j]) { hit[i] = "found"; j++; } });
      const ok = j === keep;
      let ask: Ask = {};
      if (asked < 2 && keep < m) { asked++; const opts = asked % 2 ? ["Yes", "No"] : ["No", "Yes"]; ask = { ask: { q: `Does "${tt.slice(0, keep) || "(nothing)"}" appear in "${s}" in order?`, options: opts, answer: opts.indexOf(ok ? "Yes" : "No") } }; }
      t.step({ ...ask, title: `Keep ${keep}: ${ok ? "yes" : "no"}`, key: ok, line: ok ? 9 : 8, array: a, tones: hit, grid: tRow(keep, j), vars: { keep, matched: j },
        message: ok ? `"${tt.slice(0, keep)}" appears in "${s}" in order. Append the other ${m - keep} letter${m - keep === 1 ? "" : "s"}: return ${m - keep}.` : `Scanning "${s}" for "${tt.slice(0, keep)}" matches only ${j} letter${j === 1 ? "" : "s"}: "${tt.slice(0, j)}". Not all ${keep}; try a shorter front part.` });
      if (ok) {
        t.step({ title: `Answer ${m - keep}`, line: 9, array: a, tones: hit, grid: tRow(keep, j), vars: { answer: m - keep }, done: "found",
          message: `Append ${m - keep} letter${m - keep === 1 ? "" : "s"}${m - keep ? `: "${tt.slice(keep)}"` : ""}. Each try scanned all of s: up to (m + 1) scans of n letters, O(n · m).` });
        return;
      }
    }
  },
};

const twoPointers: Approach<Input> = {
  id: "twoPointers",
  name: "One pass, two pointers",
  code: `function appendCharacters(s, t)
    j ← 0  // letters of t matched so far
    for each ch in s
        if j < length(t) and ch = t[j]
            j ← j + 1
    return length(t) - j
`,
  run({ s, t: tt }, t) {
    const a = [...s], m = tt.length;
    let j = 0, asked = 0;
    const hit: Record<number, Tone> = {};
    const tRow = (extra: Record<string, Tone> = {}) => ({ title: "t", rows: [[...tt]], tones: { ...Object.fromEntries([...tt].map((_, x) => [`0,${x}`, x < j ? "settled" : "visited"]).filter(([, tn]) => tn === "settled")), ...extra } as Record<string, Tone> });
    t.step({ title: "Start", line: 2, array: a, grid: tRow(), vars: { j },
      message: `Walk through s once, matching t's letters in order. Matching a letter as early as possible always leaves the most of s for the letters still to match.` });
    for (let i = 0; i < a.length; i++) {
      t.op();
      if (j >= m) {
        t.step({ title: `${a[i]}: all matched`, line: 4, array: a, pointers: { i }, tones: { ...hit, [i]: "discard" }, grid: tRow(), vars: { j }, message: `All of t is already matched; the rest of s doesn't matter.` });
        continue;
      }
      const ok = a[i] === tt[j];
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const opts = asked % 2 ? ["Match it", "Skip it"] : ["Skip it", "Match it"]; ask = { ask: { q: `s has "${a[i]}"; the next letter t needs is "${tt[j]}". Match or skip?`, options: opts, answer: opts.indexOf(ok ? "Match it" : "Skip it") } }; }
      const j0 = j;
      if (ok) { hit[i] = "settled"; j++; }
      t.step({ ...ask, title: ok ? `${a[i]} matches` : `${a[i]} ≠ ${tt[j0]}`, line: ok ? 5 : 4, array: a, pointers: { i }, tones: { ...hit, [i]: ok ? "found" : "miss" }, grid: tRow({ [`0,${j0}`]: ok ? "found" : "compare" }), vars: { j },
        message: ok ? `"${a[i]}" is the letter t needs next. Match it: ${j} of ${m} matched.` : `"${a[i]}" isn't "${tt[j0]}", the letter t needs next. Skip it.` });
    }
    t.step({ title: `Answer ${m - j}`, line: 6, array: a, tones: hit, grid: tRow(), vars: { answer: m - j }, done: "found",
      message: `${j} of t's ${m} letters were found in order; append the other ${m - j}${m - j ? `: "${tt.slice(j)}"` : ""}. One pass over s: O(n + m).` });
  },
};

export const approaches = { prefixes, twoPointers };

export const growth = measureGrowth(
  [{ approach: prefixes, slot: 1 }, { approach: twoPointers, slot: 2 }],
  (n) => ({ s: "a".repeat(n), t: "b".repeat(n) }),
  [8, 16, 32, 64, 128],
);
