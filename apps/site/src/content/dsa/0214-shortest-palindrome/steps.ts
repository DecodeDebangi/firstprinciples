import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "abacd" };

export const fields: InputField[] = [{ key: "s", label: "s (lowercase letters)", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!/^[a-z]*$/.test(raw.s)) return { error: "Use lowercase letters only." };
  if (raw.s.length > 8) return { error: "Use at most 8 letters so the steps stay short." };
  return { input: raw };
}

const rev = (x: string) => x.split("").reverse().join("");

const prefixes: Approach<Input> = {
  id: "prefixes",
  name: "Try each prefix, longest first",
  code: `function shortestPalindrome(s)
    n ← length(s)
    for len ← n down to 1
        if s[0..len - 1] is a palindrome
            return reverse(s[len..]) + s
    return s  // s is empty
`,
  run({ s }, t) {
    const ch = s.split(""), n = ch.length;
    t.step({ title: "Start", line: 2, array: ch, vars: { n },
      message: "Only letters added in front are allowed. Whatever part of s isn't covered must be mirrored in front, so the longer the palindrome that s starts with, the fewer letters we add. Try prefixes from the longest." });
    for (let len = n; len >= 1; len--) {
      let ok = true;
      for (let i = 0, j = len - 1; i < j; i++, j--) { t.op(); if (ch[i] !== ch[j]) { ok = false; break; } }
      if (len === 1) t.op();
      const tones: Record<number, Tone> = Object.fromEntries(ch.map((_, k) => [k, (k < len ? (ok ? "found" : "miss") : "discard") as Tone]));
      t.step({ title: `Prefix ${len}`, line: ok ? 5 : 4, array: ch, tones, range: [0, len - 1], vars: { len, palindrome: ok },
        message: ok ? `"${s.slice(0, len)}" reads the same backwards. It's the longest palindromic start.` : `"${s.slice(0, len)}" isn't a palindrome. Shorter.` });
      if (ok) {
        const ans = rev(s.slice(len)) + s;
        t.step({ title: "Answer", line: 5, array: ans.split(""), tones: Object.fromEntries(ans.split("").map((_, k) => [k, (k < n - len ? "found" : "settled") as Tone])), vars: { answer: ans }, done: "found",
          message: `Mirror the rest, "${s.slice(len)}", in front: "${rev(s.slice(len))}" + "${s}" = "${ans}". Checking prefix after prefix costs O(n²).` });
        return;
      }
    }
    t.step({ title: "Answer", line: 6, array: [], vars: { answer: s }, done: "found", message: "An empty string is already a palindrome." });
  },
};

const kmp: Approach<Input> = {
  id: "kmp",
  name: "Prefix table on s + # + reverse(s)",
  code: `function shortestPalindrome(s)
    t ← s + "#" + reverse(s)
    lps ← array of length(t), all 0
    k ← 0  // length of the matched start
    for i ← 1 to length(t) - 1
        while k > 0 and t[i] ≠ t[k]
            k ← lps[k - 1]  // fall back
        if t[i] = t[k]
            k += 1
        lps[i] ← k
    keep ← lps[length(t) - 1]
    return reverse(s[keep..]) + s
`,
  run({ s }, t) {
    const n = s.length;
    if (!n) { t.step({ title: "Answer", line: 12, array: [], vars: { answer: "" }, done: "found", message: "An empty string is already a palindrome." }); return; }
    const tt = s + "#" + rev(s), m = tt.length;
    const ch = tt.split("");
    const lps = Array(m).fill(0);
    const labels = () => lps.map(String);
    t.step({ title: "Join", line: 3, array: ch, labels: labels(), tones: { [n]: "discard" },
      message: `A palindrome that starts s also ends reverse(s). Join them as "${tt}". The longest start of this string that also ends it (the # stops it running past s) is the longest palindromic start of s. The prefix table lps finds it: lps[i] is the longest start that also ends at i.` });
    let k = 0, asked = 0;
    for (let i = 1; i < m; i++) {
      const falls: number[] = [];
      while (k > 0 && tt[i] !== tt[k]) { t.op(); falls.push(k); k = lps[k - 1]; }
      t.op();
      const k0 = k;
      const hit = tt[i] === tt[k];
      const ask = asked < 3 && !falls.length && i > n ? (asked++, { ask: { q: `t[${i}] = "${tt[i]}" and the next start letter t[${k}] = "${tt[k]}". What is lps[${i}]?`, options: [String(k + 1), "0", String(k)].filter((o, q, a) => a.indexOf(o) === q), answer: hit ? 0 : k === 0 ? 1 : 2 } }) : {};
      if (hit) k++;
      lps[i] = k;
      const tones: Record<number, Tone> = { [n]: "discard" };
      for (let q = 0; q < k; q++) tones[q] = "side-a";
      for (let q = i - k + 1; q <= i; q++) tones[q] = "side-b";
      tones[i] = hit ? "found" : "miss";
      t.step({ ...ask, title: `lps[${i}] = ${k}`, line: 10, array: ch, labels: labels(), pointers: { i }, tones, vars: { i, k },
        message: `${falls.length ? `"${tt[i]}" didn't continue a start of length ${falls[0]}, so fall back to ${falls.map((f) => lps[f - 1]).join(", then ")}. ` : ""}${hit ? `"${tt[i]}" matches t[${k0}]: the matched start grows to ${k}.` : `"${tt[i]}" matches no start: 0.`}` });
    }
    const keep = lps[m - 1];
    const ans = rev(s.slice(keep)) + s;
    t.step({ title: "Answer", line: 12, array: ans.split(""), tones: Object.fromEntries(ans.split("").map((_, q) => [q, (q < n - keep ? "found" : "settled") as Tone])), vars: { keep, answer: ans }, done: "found",
      message: `lps at the end is ${keep}: s starts with the palindrome "${s.slice(0, keep)}". Mirror the rest in front: "${ans}". One pass over 2n + 1 letters: O(n).` });
  },
};

export const approaches = { prefixes, kmp };

export const growth = measureGrowth(
  [{ approach: prefixes, slot: 1 }, { approach: kmp, slot: 2 }],
  (n) => ({ s: "b" + "a".repeat(n - 1) }),
  [8, 16, 32, 64, 128],
);
