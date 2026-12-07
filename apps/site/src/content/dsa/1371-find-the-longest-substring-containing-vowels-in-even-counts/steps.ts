import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "beekeepers" };

export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!/^[a-z]{1,12}$/.test(raw.s)) return { error: "Use 1 to 12 lowercase letters." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const V = "aeiou";
const bit = (c: string) => (V.includes(c) ? 1 << V.indexOf(c) : 0);
/** The mask as five 0/1 flags in the order a e i o u: 1 means that vowel has been seen an odd number of times. */
const show = (m: number) => [...V].map((_, k) => (m >> k) & 1).join("");

const allSubstrings: Approach<Input> = {
  id: "allSubstrings",
  name: "Check every substring",
  code: `function findTheLongestSubstring(s)
    n ← length(s), best ← 0
    for i ← 0 to n - 1
        mask ← 0  // which vowels are odd so far
        for j ← i to n - 1
            if s[j] is a vowel
                mask ← mask xor bit(s[j])
            if mask = 0
                best ← max(best, j - i + 1)
    return best
`,
  run({ s }, t) {
    const a = [...s], n = a.length;
    let best = 0, at: [number, number] | null = null;
    t.step({ title: "Start", line: 2, array: a, vars: { best },
      message: "Keep one flag per vowel (a, e, i, o, u): 1 if it has appeared an odd number of times. Flipping a flag is XOR with that vowel's bit. A substring qualifies when every flag is 0. Try every start and extend to the right." });
    for (let i = 0; i < n; i++) {
      let m = 0, here = 0;
      for (let j = i; j < n; j++) { t.op(); m ^= bit(a[j]); if (!m && j - i + 1 > here) here = j - i + 1; }
      if (here > best) { best = here; at = [i, i + here - 1]; }
      t.step({ title: `Start at ${i}`, line: 9, array: a, pointers: { i }, ...(at ? { range: at } : {}), tones: { [i]: "active" }, vars: { best },
        message: here ? `From ${i}, the longest stretch ending with every flag at 0 has length ${here}${here === best && at && at[0] === i ? ": a new best" : ""}. Best so far: ${best}.` : `From ${i}, no stretch has every vowel even. Best so far: ${best}.` });
    }
    t.step({ title: `Answer ${best}`, line: 10, array: a, ...(at ? { range: at, tones: Object.fromEntries(Array.from({ length: at[1] - at[0] + 1 }, (_, k) => [at![0] + k, "found" as Tone])) } : {}), vars: { answer: best }, done: "found",
      message: `${best ? `"${s.slice(at![0], at![1] + 1)}" has every vowel an even number of times: length ${best}.` : "No substring qualifies."} Every substring was checked: O(n²).` });
  },
};

const prefixMask: Approach<Input> = {
  id: "prefixMask",
  name: "First time each mask appears",
  code: `function findTheLongestSubstring(s)
    first ← map with 0 → -1
    mask ← 0, best ← 0
    for i ← 0 to length(s) - 1
        if s[i] is a vowel
            mask ← mask xor bit(s[i])
        if mask is in first
            best ← max(best, i - first[mask])
        else
            first[mask] ← i
    return best
`,
  run({ s }, t) {
    const a = [...s];
    const first = new Map<number, number>([[0, -1]]);
    let m = 0, best = 0, at: [number, number] | null = null, asked = 0;
    const panel = (hl?: number) => ({ title: "first index of each mask (a e i o u)", entries: [...first.entries()].map(([k, v]) => [show(k), String(v)] as [string, string]), highlight: hl === undefined ? undefined : show(hl) });
    t.step({ title: "Start", line: 3, array: a, map: panel(0), vars: { mask: show(0), best },
      message: "mask holds one flag per vowel (a e i o u): 1 if it has appeared an odd number of times so far. If the mask after position i equals the mask after an earlier position j, every vowel changed an even number of times in between. So remember where each mask first appears; mask 00000 starts at -1, before the string." });
    a.forEach((c, i) => {
      t.op();
      const before = m;
      m ^= bit(c);
      const seen = first.has(m);
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const o = ["Seen before: measure", "New: remember i"]; const right = seen ? o[0] : o[1]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `After "${c}", the mask is ${show(m)}. Seen masks: ${[...first.keys()].map(show).join(", ")}. What happens?`, options: opts, answer: opts.indexOf(right) } }; }
      const flip = bit(c) ? `"${c}" flips its flag: ${show(before)} → ${show(m)}.` : `"${c}" isn't a vowel; the mask stays ${show(m)}.`;
      if (seen) {
        const j = first.get(m)!, len = i - j, better = len > best;
        if (better) { best = len; at = [j + 1, i]; }
        t.step({ ...ask, title: `${c}: ${show(m)} seen`, key: better, line: 8, array: a, pointers: { i }, range: [j + 1, i], tones: Object.fromEntries(Array.from({ length: len }, (_, k) => [j + 1 + k, (better ? "found" : "compare") as Tone])), map: panel(m), vars: { mask: show(m), best },
          message: `${flip} Mask ${show(m)} first appeared at ${j}, so positions ${j + 1} to ${i} have every vowel even: length ${len}. ${better ? "A new best." : `Not longer than ${best}.`}` });
      } else {
        first.set(m, i);
        t.step({ ...ask, title: `${c}: ${show(m)} new`, line: 10, array: a, pointers: { i }, tones: { [i]: "active" }, map: panel(m), vars: { mask: show(m), best },
          message: `${flip} Mask ${show(m)} hasn't appeared before: remember it first appears at ${i}. Keeping only the first time gives the longest stretches later.` });
      }
    });
    t.step({ title: `Answer ${best}`, line: 11, array: a, ...(at ? { range: at, tones: Object.fromEntries(Array.from({ length: at[1] - at[0] + 1 }, (_, k) => [at![0] + k, "found" as Tone])) } : {}), map: panel(), vars: { answer: best }, done: "found",
      message: `Longest: ${best}${at ? `, "${s.slice(at[0], at[1] + 1)}"` : ""}. One pass, and at most 32 masks: O(n) time, O(1) extra space.` });
  },
};

export const approaches = { allSubstrings, prefixMask };

export const growth = measureGrowth(
  [{ approach: allSubstrings, slot: 1 }, { approach: prefixMask, slot: 2 }],
  (n) => ({ s: Array.from({ length: n }, (_, i) => "abecidofu"[i % 9]).join("") }),
  [8, 16, 32, 64, 128],
);
