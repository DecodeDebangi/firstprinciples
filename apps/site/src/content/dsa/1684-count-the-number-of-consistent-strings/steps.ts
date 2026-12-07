import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** words: space-separated. */
export type Input = { allowed: string; words: string };

export const example: Input = { allowed: "tea", words: "eat tee ten a late" };

export const fields: InputField[] = [
  { key: "allowed", label: "allowed letters", kind: "text" },
  { key: "words", label: "words (spaces between)", kind: "raw" },
];

export function prepare(raw: Input): Prepared<Input> {
  const words = raw.words.trim().split(/\s+/).filter(Boolean);
  if (!/^[a-z]+$/.test(raw.allowed)) return { error: "allowed is lowercase letters a to z." };
  if (new Set(raw.allowed).size !== raw.allowed.length) return { error: "Each allowed letter appears once." };
  if (!words.length || words.length > 7) return { error: "Give 1 to 7 words so the animation fits." };
  if (words.some((w) => !/^[a-z]{1,8}$/.test(w))) return { error: "Words are 1 to 8 lowercase letters." };
  return { input: { allowed: raw.allowed, words: words.join(" ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const split = (w: string) => w.trim().split(/\s+/).filter(Boolean);
const bitOf = (ch: string) => 1 << (ch.charCodeAt(0) - 97);
const maskOf = (w: string) => [...w].reduce((m, ch) => m | bitOf(ch), 0);

const scan: Approach<Input> = {
  id: "scan",
  name: "Search allowed for each letter",
  code: `function countConsistentStrings(allowed, words)
    count ← 0
    for each w in words
        ok ← true
        for each ch in w
            if ch is not in allowed  // a scan
                ok ← false
        if ok
            count += 1
    return count
`,
  run({ allowed, words: ws }, t) {
    const words = split(ws);
    let count = 0, asked = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: words, vars: { allowed, count },
      message: `A word is consistent if every one of its letters is in "${allowed}". For each letter of each word, scan allowed.` });
    words.forEach((w, i) => {
      let bad = "";
      for (const ch of w) { const k = allowed.indexOf(ch); t.op(k < 0 ? allowed.length : k + 1); if (k < 0 && !bad) bad = ch; }
      const ok = !bad;
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const opts = asked % 2 ? ["Consistent", "Not consistent"] : ["Not consistent", "Consistent"]; ask = { ask: { q: `Is "${w}" made only of the letters in "${allowed}"?`, options: opts, answer: opts.indexOf(ok ? "Consistent" : "Not consistent") } }; }
      if (ok) count++;
      tones[i] = ok ? "settled" : "discard";
      t.step({ ...ask, title: `${w}: ${ok ? "yes" : "no"}`, key: true, line: ok ? 9 : 7, array: words, pointers: { i }, tones: { ...tones, [i]: ok ? "found" : "miss" }, vars: { allowed, count },
        message: ok ? `Every letter of "${w}" is in "${allowed}". Count it: ${count}.` : `"${bad}" isn't in "${allowed}", so "${w}" doesn't count.` });
    });
    t.step({ title: `Answer ${count}`, line: 10, array: words, tones, vars: { answer: count }, done: "found",
      message: `${count} consistent word${count === 1 ? "" : "s"}. Each letter cost a scan of allowed: O(L · A), for L letters in all and A allowed letters.` });
  },
};

const bitmask: Approach<Input> = {
  id: "bitmask",
  name: "Letters as bits",
  code: `function countConsistentStrings(allowed, words)
    mask ← 0
    for each ch in allowed
        mask ← mask | (1 << (ch - 'a'))
    count ← 0
    for each w in words
        bits ← 0
        for each ch in w
            bits ← bits | (1 << (ch - 'a'))
        if bits & ~mask = 0  // nothing outside
            count += 1
    return count
`,
  run({ allowed, words: ws }, t) {
    const words = split(ws);
    const letters = [...new Set([...allowed, ...words.join("")])].sort();
    let mask = 0;
    for (const ch of allowed) { t.op(); mask |= bitOf(ch); }
    const row = (m: number) => letters.map((ch) => (m & bitOf(ch) ? 1 : 0));
    const panel = (bits: number | null, tones: Record<string, Tone> = {}) => ({ title: "bits, one per letter", rows: bits === null ? [row(mask)] : [row(mask), row(bits)], rowLabels: bits === null ? ["mask"] : ["mask", "word"], colLabels: letters, dense: true, tones });
    let count = 0, asked = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Allowed as a mask", line: 4, array: words, grid: panel(null, Object.fromEntries(letters.map((ch, c) => [`0,${c}`, (mask & bitOf(ch) ? "found" : "discard") as Tone]))), vars: { mask },
      message: `Give each letter its own bit: a is 1, b is 2, c is 4, and so on. "${allowed}" becomes one number, mask = ${mask}, with a 1 for each allowed letter.` });
    words.forEach((w, i) => {
      for (const _ of w) t.op();
      t.op();
      const bits = maskOf(w), outside = bits & ~mask, ok = outside === 0;
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const opts = asked % 2 ? ["0: consistent", "Not 0: not consistent"] : ["Not 0: not consistent", "0: consistent"]; ask = { ask: { q: `"${w}" has a 1 for each of its letters. Is bits & ~mask 0?`, options: opts, answer: opts.indexOf(ok ? "0: consistent" : "Not 0: not consistent") } }; }
      if (ok) count++;
      tones[i] = ok ? "settled" : "discard";
      const hl = Object.fromEntries(letters.map((ch, c) => [`1,${c}`, bits & bitOf(ch) ? (mask & bitOf(ch) ? "found" : "miss") : null]).filter(([, tn]) => tn)) as Record<string, Tone>;
      const bad = letters.filter((ch) => outside & bitOf(ch));
      t.step({ ...ask, title: `${w}: ${ok ? "yes" : "no"}`, key: true, line: ok ? 11 : 10, array: words, pointers: { i }, tones: { ...tones, [i]: ok ? "found" : "miss" }, grid: panel(bits, hl), vars: { bits, count },
        message: ok ? `"${w}" sets only bits that mask also has: bits & ~mask = 0. Count it: ${count}.` : `"${w}" sets the bit for ${bad.join(", ")}, which mask doesn't have: bits & ~mask ≠ 0.` });
    });
    t.step({ title: `Answer ${count}`, line: 12, array: words, tones, grid: panel(null), vars: { answer: count }, done: "found",
      message: `${count} consistent word${count === 1 ? "" : "s"}. Each letter is one OR, and each word one AND: O(L + A).` });
  },
};

export const approaches = { scan, bitmask };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: bitmask, slot: 2 }],
  (n) => ({ allowed: "abcdefghijklmnopqrstuvwxyz", words: Array.from({ length: n }, () => "zzzz").join(" ") }),
  [4, 8, 16, 32, 64],
);
