import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string; t: string };
export const example: Input = { s: "DCAEBXCAB", t: "ABC" };
export const fields: InputField[] = [
  { key: "s", label: "s", kind: "text", max: 16 },
  { key: "t", label: "t (letters to cover)", kind: "text", max: 8 },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.s.length || !raw.t.length) return { error: "Type both strings." };
  if (raw.s.length > 16) return { error: "Keep s to 16 letters so it fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));
const countOf = (w: string) => { const m = new Map<string, number>(); for (const c of w) m.set(c, (m.get(c) ?? 0) + 1); return m; };

const brute: Approach<Input> = {
  id: "brute",
  name: "Grow from every start",
  code: `function minWindow(s, t)
    best ← ""
    for i ← 0 to n - 1
        have ← empty map
        for j ← i to n - 1
            have[s[j]] += 1
            if have covers every count in t
                keep s[i..j] if shorter than best
                break
    return best
`,
  run({ s, t: tt }, t) {
    const a = [...s], n = a.length, need = countOf(tt);
    let best = "", bi = -1;
    t.step({ title: "Start", line: 2, array: a, vars: { t: tt }, message: `Find the shortest stretch of s holding every letter of "${tt}" (with repeats). From each start, grow until it's covered.` });
    for (let i = 0; i < n; i++) {
      const have = new Map<string, number>();
      let j = i, ok = false;
      for (; j < n; j++) {
        t.op(need.size);
        have.set(a[j], (have.get(a[j]) ?? 0) + 1);
        if ([...need].every(([c, k]) => (have.get(c) ?? 0) >= k)) { ok = true; break; }
      }
      const better = ok && (best === "" || j - i + 1 < best.length);
      if (better) { best = s.slice(i, j + 1); bi = i; }
      t.step({ title: `From ${i}`, line: ok ? 8 : 5, array: a, range: [i, Math.min(j, n - 1)], tones: span(i, Math.min(j, n - 1), ok ? (better ? "found" : "compare") : "miss"), pointers: { i }, vars: { best: best || "none" },
        message: ok ? `From ${i}, "${s.slice(i, j + 1)}" is the first stretch covering "${tt}"${better ? ": the shortest so far" : `, not shorter than "${best}"`}.` : `From ${i}, the rest of s never covers "${tt}".` });
    }
    t.step({ title: "Answer", line: 10, array: a, ...(bi >= 0 ? { range: [bi, bi + best.length - 1] as [number, number], tones: span(bi, bi + best.length - 1, "found") } : {}), vars: { answer: best }, done: best ? "found" : "notfound", message: best ? `"${best}". Every start re-scans s: O(n²).` : `No stretch covers "${tt}": the answer is empty. O(n²).` });
  },
};

const sliding: Approach<Input> = {
  id: "window",
  name: "Grow until covered, then shrink",
  code: `function minWindow(s, t)
    need ← count of each letter in t
    missing ← length(t), left ← 0, best ← ""
    for right ← 0 to n - 1
        if need[s[right]] > 0
            missing -= 1
        need[s[right]] -= 1
        while missing = 0  // window covers t
            if window shorter than best
                best ← s[left..right]
            need[s[left]] += 1
            if need[s[left]] > 0
                missing += 1
            left += 1
    return best
`,
  run({ s, t: tt }, t) {
    const a = [...s], n = a.length, need = countOf(tt);
    let missing = tt.length, left = 0, best = "", bi = -1, asked = 0;
    const map = (hl?: string) => ({ title: "need (still owed; below 0 = spare)", entries: [...need].map(([c, k]) => [c, String(k)] as [string, string]), highlight: hl });
    t.step({ title: "Start", line: 3, array: a, map: map(), vars: { missing }, message: `need counts the letters of "${tt}" still owed. Grow the window on the right until nothing is missing, then shrink from the left while it stays covered.` });
    for (let right = 0; right < n; right++) {
      t.op();
      const c = a[right];
      const useful = (need.get(c) ?? 0) > 0;
      let ask: Ask = {};
      if (asked < 2 && right > 0 && missing > 0) { asked++; ask = { ask: { q: `${missing} letter${missing === 1 ? "" : "s"} missing. Does "${c}" reduce that?`, options: ["Yes: t still needs it", "No: not needed or spare"], answer: useful ? 0 : 1 } }; }
      if (useful) missing--;
      need.set(c, (need.get(c) ?? 0) - 1);
      t.step({ ...ask, title: `Add ${c}`, line: useful ? 6 : 7, array: a, range: [left, right], tones: { [right]: useful ? "active" : "compare" }, pointers: { left, right }, map: map(c), vars: { missing, best: best || "none" },
        message: useful ? `"${c}" was still owed: ${missing} missing now.` : `"${c}" isn't owed (${need.has(c) && tt.includes(c) ? "a spare copy" : "not in t"}). ${missing} still missing.` });
      while (missing === 0) {
        t.op();
        const better = best === "" || right - left + 1 < best.length;
        if (better) { best = s.slice(left, right + 1); bi = left; }
        const d = a[left];
        need.set(d, (need.get(d) ?? 0) + 1);
        const breaks = need.get(d)! > 0;
        let ask2: Ask = {};
        if (asked < 4) { asked++; ask2 = { ask: { q: `Window "${s.slice(left, right + 1)}" covers t. Drop "${d}" from the left: still covered?`, options: ["Yes: it was spare", "No: it was needed"], answer: breaks ? 1 : 0 } }; }
        if (breaks) missing++;
        t.step({ ...ask2, title: `Covered: drop ${d}`, line: breaks ? 13 : 14, array: a, range: [left, right], tones: { ...span(left, right, better ? "found" : "settled"), [left]: breaks ? "miss" : "discard" }, pointers: { left, right }, map: map(d), vars: { missing, best },
          message: `"${s.slice(left, right + 1)}" covers "${tt}"${better ? ", the shortest so far" : ""}. Drop "${d}": ${breaks ? `it was needed, so 1 missing again` : "it was spare, still covered"}.` });
        left++;
      }
    }
    t.step({ title: "Answer", line: 15, array: a, ...(bi >= 0 ? { range: [bi, bi + best.length - 1] as [number, number], tones: span(bi, bi + best.length - 1, "found") } : {}), map: map(), vars: { answer: best }, done: best ? "found" : "notfound", message: best ? `"${best}". Each letter enters and leaves the window once: O(n + m).` : `Nothing covers "${tt}": the answer is empty.` });
  },
};

export const approaches = { brute, window: sliding };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sliding, slot: 2 }],
  (n) => ({ s: Array.from({ length: n }, (_, i) => "XYZQ"[i % 4]).join("") + "ABC", t: "ABC" }),
  [8, 16, 32, 64],
);
