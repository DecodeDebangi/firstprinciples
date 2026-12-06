import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "cats eat fish" };

export const fields: InputField[] = [{ key: "s", label: "s (words with single spaces)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s;
  if (!s.length) return { error: "Type at least one word." };
  if (s.length > 20) return { error: "Use at most 20 characters so the animation fits." };
  if (!/^\S+( \S+)*$/.test(s)) return { error: "Separate words with single spaces, with none at the start or end." };
  return { input: raw };
}

const SP = "␣";
const show = (cs: string[]) => cs.map((c) => (c === " " ? SP : c));

const splitJoin: Approach<Input> = {
  id: "split",
  name: "Split, reverse each word, join",
  code: `function reverseWords(s)
    words ← split s at spaces
    for each word w in words
        w ← reverse of w
    return join words with spaces
`,
  run({ s }, t) {
    const words = s.split(" ");
    const panel = (k: number) => ({ title: "words", entries: words.map((w, i) => [String(i), w] as [string, string]), highlight: k >= 0 ? String(k) : undefined });
    t.step({ title: "Split", line: 2, array: show([...s]), map: panel(-1), vars: { words: words.length }, message: `Split at the spaces: ${words.map((w) => `"${w}"`).join(", ")}. Each word gets reversed on its own; the word order stays.` });
    words.forEach((w, k) => {
      t.op(w.length);
      words[k] = [...w].reverse().join("");
      t.step({ title: `Reverse ${w}`, line: 4, array: show([...s]), map: panel(k), vars: { word: words[k] }, message: `"${w}" reversed is "${words[k]}". That builds a new string of ${w.length} letters.` });
    });
    const out = words.join(" ");
    t.step({ title: "Answer", line: 5, array: show([...out]), vars: { answer: out }, done: "found", message: `"${out}". O(n) time, with a list of words and new strings: O(n) extra space.` });
  },
};

const twoPointers: Approach<Input> = {
  id: "swap",
  name: "Two pointers inside each word",
  code: `function reverseWords(s)
    c ← s as a list of characters
    start ← 0
    for end ← 0 to n
        if end = n or c[end] is a space
            l ← start, r ← end - 1
            while l < r
                swap c[l], c[r]
                l += 1, r -= 1
            start ← end + 1
    return c joined into a string
`,
  run({ s }, t) {
    const c = [...s], n = c.length;
    let start = 0, asked = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 3, array: show(c), pointers: { start }, vars: { start }, message: "Scan for word ends (a space or the end of the text). For each word, swap its outer letters and move both pointers inward." });
    for (let end = 0; end <= n; end++) {
      t.op();
      if (end < n && c[end] !== " ") continue;
      let l = start, r = end - 1;
      const word = c.slice(start, end).join("");
      if (l >= r) {
        done[l] = "settled";
        t.step({ title: `Word ${word}`, line: 7, array: show(c), pointers: { l }, tones: { ...done }, vars: { start, end }, message: `"${word}" has one letter: nothing to swap.` });
      }
      while (l < r) {
        t.op();
        const ask = asked < 2 && c[l] !== c[r] ? (asked++, { ask: { q: `Swap c[${l}] = ${c[l]} with c[${r}] = ${c[r]}. Which letter ends up at position ${l}?`, options: asked % 2 ? [c[r], c[l]] : [c[l], c[r]], answer: asked % 2 ? 0 : 1 } }) : {};
        [c[l], c[r]] = [c[r], c[l]];
        done[l] = "settled"; done[r] = "settled";
        t.step({ ...ask, title: `Swap ${c[r]}, ${c[l]}`, line: 8, array: show(c), pointers: { l, r }, tones: { ...done, [l]: "found", [r]: "found" }, range: [start, end - 1], vars: { start, end, l, r },
          message: `In "${word}", swap positions ${l} and ${r}: now ${c[l]} is at ${l} and ${c[r]} at ${r}.${l + 1 >= r - 1 ? " The pointers meet: this word is reversed." : ""}` });
        l++; r--;
        if (l === r) done[l] = "settled";
      }
      start = end + 1;
    }
    const out = c.join("");
    t.step({ title: "Answer", line: 11, array: show(c), vars: { answer: out }, done: "found", message: `"${out}". Each letter is swapped at most once: O(n) time.` });
  },
};

export const approaches = { split: splitJoin, swap: twoPointers };

export const growth = measureGrowth(
  [{ approach: splitJoin, slot: 1 }, { approach: twoPointers, slot: 2 }],
  (n) => ({ s: Array.from({ length: n }, () => "abcd").join(" ") }),
  [4, 8, 16, 32, 64],
);
