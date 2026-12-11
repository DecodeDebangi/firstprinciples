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
    const counts: number[] = [], texts: string[] = [], starts: number[] = [];
    let cur = "", k = 0, asked = 0, numStart = -1;
    const title = "Saved on [";
    const q = (x: string) => `"${x}"`;
    // Each saved entry, in words: the text that comes before the group, and how many times the group repeats.
    const st = () => counts.map((c, j) => `before ${texts[j] ? q(texts[j]) : "nothing"}, ×${c}`);
    // The whole picture: the saved notes wrapped around cur, as tokens, e.g. 2×( "x" + 3×( "y" ) ).
    // cur's token is lit, so you can see where new letters land.
    const picture = (inner = cur) => {
      const left: string[] = [], right: string[] = [];
      counts.forEach((c, j) => { if (texts[j]) left.push(q(texts[j]), "+"); left.push(`${c}×(`); right.unshift(")"); });
      const rows = [[...left, q(inner), ...right]];
      return { title: "Whole picture: the saved notes around cur", rows, tones: { [`0,${left.length}`]: "active" as const }, dense: true };
    };
    // Cells already read sink to "visited"; the current one lifts.
    const seen = (i: number, now: "active" | "found" | "settled" = "active") => {
      const tones: Record<number, "visited" | "active" | "found" | "settled"> = {};
      for (let j = 0; j < i; j++) tones[j] = "visited";
      tones[i] = now;
      return tones;
    };
    // On ], the whole group being closed (its count through the ]) lifts.
    const group = (from: number, i: number) => {
      const tones: Record<number, "visited" | "compare" | "found"> = {};
      for (let j = 0; j < from; j++) tones[j] = "visited";
      for (let j = from; j < i; j++) tones[j] = "compare";
      tones[i] = "found";
      return tones;
    };
    t.step({ title: "Start", line: 3, array: [...s], stack: [], stackTitle: title, vars: { cur: q(cur), k }, grid: picture(),
      message: "Read s left to right. cur holds the text of the group we're inside right now. On [ we pause the outer text: save it with the repeat count on the stack, and start cur fresh. On ] we take them back and finish the group. The \"whole picture\" row puts the saved notes and cur together, so you can see what the stack means." });
    [...s].forEach((ch, i) => {
      t.op();
      if (/\d/.test(ch)) {
        if (numStart < 0) numStart = i;
        k = k * 10 + Number(ch);
        t.step({ title: `Count ${ch}`, line: 6, array: [...s], pointers: { i }, tones: seen(i), stack: st(), stackTitle: title, vars: { cur: q(cur), k }, grid: picture(),
          message: `${ch} is a digit, so k = ${k}: the group that opens next will be written ${k} times. cur stays ${q(cur)}.` });
      } else if (ch === "[") {
        const [k0, c0] = [k, cur];
        counts.push(k); texts.push(cur); starts.push(numStart);
        cur = ""; k = 0; numStart = -1;
        t.step({ title: `Open ${k0}[`, line: 8, array: [...s], pointers: { i }, tones: seen(i), stack: st(), stackTitle: title, vars: { cur: q(cur), k }, grid: picture(), key: true,
          message: `[ opens a group that repeats ${k0} times. We can't finish the text around it yet, so we push a note on the stack: "before this group comes ${c0 ? q(c0) : "nothing"}, and it repeats ×${k0}". Then cur starts empty to collect the group's own text.` });
      } else if (ch === "]") {
        const n = counts[counts.length - 1], before = texts[texts.length - 1], from = starts[starts.length - 1];
        const rep = cur.repeat(n), next = before + rep;
        t.step({ title: "Close: pop", line: 11, array: [...s], pointers: { i }, tones: group(from, i), stack: st(), stackTitle: title, vars: { cur: q(cur), n }, grid: picture(),
          message: `] ends the group ${s.slice(from, i + 1)}. Its text is complete: cur = ${q(cur)}. Take the top note off the stack: it says the group repeats ×${n} and ${before ? `comes after ${q(before)}` : "nothing came before it"}.` });
        counts.pop(); texts.pop(); starts.pop();
        let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
        const opts = [next, before + cur, rep + before, before + cur.repeat(n + 1)].filter((o, j, a) => a.indexOf(o) === j).slice(0, 3);
        if (asked < 2) { asked++; const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `cur = ${q(cur)}, and the note says: before ${before ? q(before) : "nothing"}, repeat ×${n}. What's the new cur?`, options: ord.map(q), answer: ord.indexOf(next) } }; }
        t.step({ ...ask, title: "Close: glue", line: 12, array: [...s], pointers: { i }, tones: group(from, i), stack: st(), stackTitle: title, vars: { cur: q(next), k }, grid: picture(next), key: true,
          message: `${q(cur)} × ${n} = ${q(rep)}. ${before ? `Glue it after the saved ${q(before)}: cur = ${q(before)} + ${q(rep)} = ${q(next)}.` : `Nothing was saved before it, so cur = ${q(next)}.`} The group is gone; we're back in the ${counts.length ? "enclosing group" : "outer text"}.` });
        cur = next;
      } else {
        cur += ch;
        t.step({ title: `Add ${ch}`, line: 14, array: [...s], pointers: { i }, tones: seen(i, "settled"), stack: st(), stackTitle: title, vars: { cur: q(cur), k }, grid: picture(),
          message: `${ch} is a letter: it belongs to ${counts.length ? "the group we're inside" : "the outer text (no group is open)"}, so append it to cur: ${q(cur)}.` });
      }
    });
    t.step({ title: "Answer", line: 15, array: [...s], tones: Object.fromEntries([...s].map((_, j) => [j, "visited" as const])), stack: [], stackTitle: title, vars: { answer: q(cur) }, done: "found",
      message: `The stack is empty, so no group is left open: cur is the answer, ${q(cur)}. One pass over s; the work is the length of the output.` });
  },
};

export const approaches = { inner: innermost, stack: twoStacks };

export const growth = measureGrowth(
  [{ approach: innermost, slot: 1 }, { approach: twoStacks, slot: 2 }],
  (n) => ({ s: "2[".repeat(n) + "a" + "]".repeat(n) }),
  [2, 4, 6, 8, 10],
);
