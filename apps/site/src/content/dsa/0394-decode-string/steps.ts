import { measureGrowth, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "2[x3[y]]z" };

export const fields: InputField[] = [{ key: "s", label: "s (e.g. 2[ab]c)", kind: "text" }];

const decode = (s: string) => { const counts: number[] = [], texts: string[] = []; let cur = "", k = 0; for (const ch of s) { if (/\d/.test(ch)) k = k * 10 + Number(ch); else if (ch === "[") { counts.push(k); texts.push(cur); cur = ""; k = 0; } else if (ch === "]") cur = texts.pop()! + cur.repeat(counts.pop()!); else cur += ch; } return cur; };

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s;
  if (!s.length) return { error: "Type an encoded string." };
  if (s.length > 16) return { error: "Use at most 16 characters so the animation fits." };
  if (!/^[a-z0-9[\]]+$/.test(s)) return { error: "Use small letters, digits and square brackets only." };
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "[") { if (i === 0 || !/\d/.test(s[i - 1])) return { error: "Every [ must come right after a number." }; depth++; }
    if (s[i] === "]") { if (--depth < 0) return { error: "A ] has no matching [." }; }
    if (/\d/.test(s[i]) && !/[\d[]/.test(s[i + 1] ?? "")) return { error: "Every number must be followed by [." };
  }
  if (depth) return { error: "Some [ is never closed." };
  if (s.match(/\d+/g)?.some((d) => Number(d) < 1 || Number(d) > 9)) return { error: "Use repeat counts from 1 to 9." };
  if (decode(s).length > 40) return { error: "The decoded text must be at most 40 characters." };
  return { input: raw };
}

const innermost: Approach<Input> = {
  id: "inner",
  name: "Expand the innermost group, repeat",
  code: `function decodeString(s)
    while s contains "["
        find k[inner] with no bracket inside inner
        replace it with inner written k times
    return s
`,
  run({ s: input }, t) {
    let s = input;
    t.step({ title: "Start", line: 2, array: [...s], vars: { length: s.length }, message: "A group k[text] means text written k times. A group with no brackets inside can be expanded right away; doing that repeatedly removes all the brackets." });
    for (;;) {
      t.op(s.length);
      const m = /(\d+)\[([a-z]*)\]/.exec(s);
      if (!m) break;
      const rep = m[2].repeat(Number(m[1]));
      t.step({ title: `Expand ${m[0]}`, line: 4, array: [...s], tones: Object.fromEntries(Array.from({ length: m[0].length }, (_, k) => [m.index + k, "compare" as const])), range: [m.index, m.index + m[0].length - 1], vars: { group: m[0], becomes: rep },
        message: `${m[0]} has no brackets inside: replace it with "${m[2]}" ${m[1]} times, "${rep}".` });
      s = s.slice(0, m.index) + rep + s.slice(m.index + m[0].length);
      t.op(s.length);
    }
    t.step({ title: "Answer", line: 5, array: [...s], vars: { answer: s }, done: "found", message: `"${s}". Each expansion rebuilds the whole text, so deep nesting costs O(depth × output).` });
  },
};

const twoStacks: Approach<Input> = {
  id: "stack",
  name: "Stacks of counts and texts",
  code: `function decodeString(s)
    counts ← stack, texts ← stack
    cur ← "", k ← 0
    for each ch in s
        if ch is a digit
            k ← k * 10 + ch
        else if ch = "["
            push k to counts, push cur to texts
            cur ← "", k ← 0
        else if ch = "]"
            n ← counts.pop()
            cur ← texts.pop() + cur repeated n times
        else
            cur ← cur + ch
    return cur
`,
  run({ s }, t) {
    const counts: number[] = [], texts: string[] = [];
    let cur = "", k = 0, asked = 0;
    const st = () => counts.map((c, i) => `${c} × after "${texts[i]}"`);
    t.step({ title: "Start", line: 3, array: [...s], stack: [], stackTitle: "Open groups", vars: { cur: '""', k }, message: "cur is the text of the group we're inside. On [, save the count and the text so far, and start fresh. On ], repeat cur and glue it after the saved text." });
    [...s].forEach((ch, i) => {
      t.op();
      if (/\d/.test(ch)) {
        k = k * 10 + Number(ch);
        t.step({ title: `Count ${ch}`, line: 6, array: [...s], pointers: { i }, tones: { [i]: "active" }, stack: st(), stackTitle: "Open groups", vars: { cur: `"${cur}"`, k }, message: `A digit: the next group repeats ${k} times.` });
      } else if (ch === "[") {
        counts.push(k); texts.push(cur);
        t.step({ title: "Open", line: 8, array: [...s], pointers: { i }, tones: { [i]: "active" }, stack: st(), stackTitle: "Open groups", vars: { cur: '""', k: 0 }, message: `[ opens a group: save ${k} and "${cur}" on the stacks, then start an empty cur.` });
        cur = ""; k = 0;
      } else if (ch === "]") {
        const n = counts.pop()!, before = texts.pop()!;
        const next = before + cur.repeat(n);
        let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
        const opts = [next, before + cur, cur.repeat(n) + before, before + cur.repeat(n + 1)].filter((o, j, a) => a.indexOf(o) === j).slice(0, 3);
        if (asked < 2) { asked++; const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `] closes the group: cur = "${cur}", saved ${n} and "${before}". What's the new cur?`, options: ord.map((o) => `"${o}"`), answer: ord.indexOf(next) } }; }
        t.step({ ...ask, title: "Close", line: 12, array: [...s], pointers: { i }, tones: { [i]: "found" }, stack: st(), stackTitle: "Open groups", vars: { cur: `"${next}"`, k }, message: `] closes the group: "${cur}" × ${n} = "${cur.repeat(n)}", after the saved "${before}": cur = "${next}".` });
        cur = next;
      } else {
        cur += ch;
        t.step({ title: `Add ${ch}`, line: 14, array: [...s], pointers: { i }, tones: { [i]: "settled" }, stack: st(), stackTitle: "Open groups", vars: { cur: `"${cur}"`, k }, message: `A letter: append it to cur.` });
      }
    });
    t.step({ title: "Answer", line: 15, array: [...s], stack: [], stackTitle: "Open groups", vars: { answer: cur }, done: "found", message: `"${cur}". One pass over s; the work is the length of the output.` });
  },
};

export const approaches = { inner: innermost, stack: twoStacks };

export const growth = measureGrowth(
  [{ approach: innermost, slot: 1 }, { approach: twoStacks, slot: 2 }],
  (n) => ({ s: "2[".repeat(n) + "a" + "]".repeat(n) }),
  [2, 4, 6, 8, 10],
);
