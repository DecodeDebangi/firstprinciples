import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "ACGTTACGTTACGTTG" };
export const fields: InputField[] = [{ key: "s", label: "s (letters A, C, G, T)", kind: "text", max: 24 }];

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.toUpperCase();
  if (!/^[ACGT]+$/.test(s)) return { error: "Use only the letters A, C, G and T." };
  if (s.length > 24) return { error: "Use at most 24 letters so the strand fits." };
  return { input: { s } };
}

const L = 10;
type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Compare every pair of windows",
  code: `function findRepeatedDna(s)
    result ← empty set
    for i ← 0 to n - 10
        for j ← i + 1 to n - 10
            if s[i..i+9] = s[j..j+9]
                result.add(s[i..i+9])
    return result as a list
`,
  run({ s }, t) {
    const a = [...s], n = s.length, res = new Set<string>();
    t.step({ title: "Start", line: 2, array: a, vars: {}, message: n < L ? `Only ${n} letters: no 10-letter window exists, so the answer is empty.` : `There are ${n - L + 1} windows of 10 letters. Compare each one with every later one.` });
    for (let i = 0; i + L <= n; i++) {
      const w = s.slice(i, i + L);
      let hit = -1;
      for (let j = i + 1; j + L <= n; j++) { t.op(L); if (s.slice(j, j + L) === w && hit < 0) hit = j; }
      if (hit >= 0) res.add(w);
      t.step({ title: `Window ${i}`, line: hit >= 0 ? 6 : 4, array: a, range: [i, i + L - 1], tones: hit >= 0 ? { ...span(hit, hit + L - 1, "compare"), ...span(i, i + L - 1, "found") } : {}, pointers: { i }, vars: { window: w, found: res.size },
        message: hit >= 0 ? `"${w}" appears again at ${hit}: add it.` : `"${w}" doesn't appear again later.` });
    }
    const out = [...res].sort();
    t.step({ title: "Answer", line: 7, array: a, vars: { answer: JSON.stringify(out) }, done: "found", message: `${out.length ? out.map((x) => `"${x}"`).join(", ") : "Nothing repeats"}. Every pair of windows, 10 letters each: O(n²·10).` });
  },
};

const seenSet: Approach<Input> = {
  id: "set",
  name: "Set of windows seen",
  code: `function findRepeatedDna(s)
    seen ← empty set, result ← empty set
    for i ← 0 to n - 10
        w ← s[i..i+9]
        if w in seen
            result.add(w)
        seen.add(w)
    return result as a list
`,
  run({ s }, t) {
    const a = [...s], n = s.length, seen = new Set<string>(), res = new Set<string>();
    let asked = 0;
    const map = (hl?: string) => ({ title: "seen windows", entries: [...seen].map((w) => [w, res.has(w) ? "repeated" : "once"] as [string, string]), highlight: hl });
    t.step({ title: "Start", line: 2, array: a, map: map(), vars: {}, message: n < L ? `Only ${n} letters: no 10-letter window, so the answer is empty.` : "Slide a 10-letter window along the strand and remember every window in a set. A window already in the set is a repeat." });
    for (let i = 0; i + L <= n; i++) {
      const w = s.slice(i, i + L);
      t.op(L);
      const hit = seen.has(w);
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; ask = { ask: { q: `Window "${w}". Seen before?`, options: ["Yes: a repeat", "No: remember it"], answer: hit ? 0 : 1 } }; }
      if (hit) res.add(w);
      seen.add(w);
      t.step({ ...ask, title: `Window ${i}`, line: hit ? 6 : 7, array: a, range: [i, i + L - 1], tones: span(i, i + L - 1, hit ? "found" : "compare"), pointers: { i }, map: map(w), vars: { w },
        message: hit ? `"${w}" is already in the set: it repeats.` : `"${w}" is new: add it to the set.` });
    }
    const out = [...res].sort();
    t.step({ title: "Answer", line: 8, array: a, map: map(), vars: { answer: JSON.stringify(out) }, done: "found", message: `${out.length ? out.map((x) => `"${x}"`).join(", ") : "Nothing repeats"}. One lookup per window, and windows are always 10 letters: O(n).` });
  },
};

export const approaches = { brute, set: seenSet };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: seenSet, slot: 2 }],
  (n) => ({ s: Array.from({ length: n + L }, (_, i) => "ACGT"[(i * i + i) % 4]).join("") }),
  [8, 16, 32, 64],
);
