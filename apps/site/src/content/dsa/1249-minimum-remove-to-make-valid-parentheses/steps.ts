import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "(a)b)c(d(e)" };

export const fields: InputField[] = [{ key: "s", label: "s (letters and parentheses)", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.s.length) return { error: "Type at least one character." };
  if (raw.s.length > 16) return { error: "Use at most 16 characters so the animation fits." };
  if (!/^[a-z()]+$/.test(raw.s)) return { error: "Use small letters and ( ) only." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const indexStack: Approach<Input> = {
  id: "stack",
  name: "Stack of open positions",
  code: `function minRemoveToMakeValid(s)
    open ← empty stack, drop ← empty set
    for i ← 0 to n - 1
        if s[i] = "("
            push i to open
        else if s[i] = ")"
            if open is empty
                add i to drop  // nothing to close
            else
                pop open
    add every index left in open to drop
    return s without the positions in drop
`,
  run({ s }, t) {
    const open: number[] = [], drop = new Set<number>();
    let asked = 0;
    const tones = (): Record<number, Tone> => Object.fromEntries([...drop].map((d) => [d, "miss" as Tone]));
    t.step({ title: "Start", line: 2, array: [...s], stack: [], stackTitle: "Open ( positions", vars: { dropped: 0 }, message: "Match each ) with the latest unmatched ( before it, using a stack of positions. A ) with nothing to match must go; so must any ( still unmatched at the end." });
    [...s].forEach((ch, i) => {
      t.op();
      if (ch !== "(" && ch !== ")") {
        t.step({ title: `Letter ${i}`, line: 3, array: [...s], pointers: { i }, tones: { ...tones(), [i]: "active" }, stack: open.map(String), stackTitle: "Open ( positions", vars: { dropped: drop.size }, message: `"${ch}" at ${i} is a letter: letters always stay, so move on.` });
        return;
      }
      if (ch === "(") {
        open.push(i);
        t.step({ title: `Open ${i}`, line: 5, array: [...s], pointers: { i }, tones: { ...tones(), [i]: "active" }, stack: open.map(String), stackTitle: "Open ( positions", vars: { dropped: drop.size }, message: `( at ${i}: push its position; a later ) may close it.` });
      } else if (ch === ")") {
        const bad = open.length === 0;
        let ask: Ask = {};
        if (asked < 3) { asked++; ask = { ask: { q: `) at ${i}, and the stack holds [${open.join(", ") || "nothing"}]. Keep it?`, options: ["Keep: it closes the top (", "Drop: nothing to close"], answer: bad ? 1 : 0 } }; }
        let msg: string;
        if (bad) { drop.add(i); msg = `) at ${i} with an empty stack: no ( is waiting, so drop it.`; }
        else { const j = open.pop()!; msg = `) at ${i} closes the ( at ${j}: pop it.`; }
        t.step({ ...ask, title: bad ? `Drop ${i}` : `Close ${i}`, line: bad ? 8 : 10, array: [...s], pointers: { i }, tones: { ...tones(), [i]: bad ? "miss" : "found" }, stack: open.map(String), stackTitle: "Open ( positions", vars: { dropped: drop.size }, message: msg });
      }
    });
    for (const j of open) drop.add(j);
    if (open.length) t.step({ title: "Leftovers", line: 11, array: [...s], tones: tones(), stack: open.map(String), stackTitle: "Open ( positions", vars: { dropped: drop.size }, message: `The ( at ${open.join(", ")} never closed: drop ${open.length === 1 ? "it" : "them"} too.` });
    const out = [...s].filter((_, i) => !drop.has(i)).join("");
    t.step({ title: "Answer", line: 12, array: [...out], vars: { answer: out }, done: "found", message: `"${out}": ${drop.size} character${drop.size === 1 ? "" : "s"} removed, the fewest possible. O(n) time, O(n) for the stack and set.` });
  },
};

const twoPasses: Approach<Input> = {
  id: "passes",
  name: "Two passes with a counter",
  code: `function minRemoveToMakeValid(s)
    keep ← [], open ← 0
    for each ch in s  // drop ) with no ( before
        if ch = "(": open += 1
        if ch = ")"
            if open = 0: skip ch
            open -= 1
        append ch to keep
    out ← [], close ← 0
    for ch in keep, right to left  // drop extra (
        if ch = ")": close += 1
        if ch = "("
            if close = 0: skip ch
            close -= 1
        put ch in front of out
    return out
`,
  run({ s }, t) {
    const keep: string[] = [];
    let open = 0;
    const tone1: Record<number, Tone> = {};
    const kept = () => keep.join("") || "—";
    t.step({ title: "Start", line: 2, array: [...s], vars: { open, keep: kept() }, message: "Pass 1 goes left to right, counting the ( that are still open. A ) when the count is 0 has nothing to close: skip it. Pass 2 then goes right to left and does the same for extra (." });
    [...s].forEach((ch, i) => {
      t.op();
      if (ch === ")" && open === 0) {
        t.step({ title: `Skip ) ${i}`, line: 6, array: [...s], pointers: { i }, tones: { ...tone1, [i]: "miss" }, vars: { open, keep: kept() }, message: `) at ${i}, and open is 0: there's no ( before it waiting to be closed. Skip it.` });
        tone1[i] = "discard";
        return;
      }
      if (ch === "(") open++;
      if (ch === ")") open--;
      keep.push(ch);
      const msg = ch === "(" ? `( at ${i} opens one: open = ${open}. Keep it for now.`
        : ch === ")" ? `) at ${i} closes one of the open (: open = ${open}. Keep it.`
        : `"${ch}" at ${i} is a letter: keep it.`;
      t.step({ title: ch === "(" || ch === ")" ? `${ch} at ${i}` : `Letter ${i}`, line: ch === "(" ? 4 : ch === ")" ? 7 : 8, array: [...s], pointers: { i }, tones: { ...tone1, [i]: "active" }, vars: { open, keep: kept() }, message: msg });
      tone1[i] = "visited";
    });
    const out: string[] = [];
    let close = 0;
    const tone2: Record<number, Tone> = {};
    const built = () => out.join("") || "—";
    t.step({ title: "Pass 2", line: 9, array: [...keep], vars: { close, out: built() }, message: `Pass 1 kept "${keep.join("")}" (these are its characters, numbered again from 0). ${open} ( ${open === 1 ? "is" : "are"} still open. Now walk it right to left, counting the ) that can close a ( further left.` });
    for (let i = keep.length - 1; i >= 0; i--) {
      t.op();
      const ch = keep[i];
      if (ch === "(" && close === 0) {
        t.step({ title: `Skip ( ${i}`, line: 13, array: [...keep], pointers: { i }, tones: { ...tone2, [i]: "miss" }, vars: { close, out: built() }, message: `( at ${i}, and close is 0: every ) to its right is already used. Nothing can close this (, so skip it.` });
        tone2[i] = "discard";
        continue;
      }
      if (ch === ")") close++;
      if (ch === "(") close--;
      out.unshift(ch);
      const msg = ch === ")" ? `) at ${i}: one more ) waiting for a ( on its left, close = ${close}. Put it in front of out.`
        : ch === "(" ? `( at ${i} is closed by a ) on its right: close = ${close}. Put it in front of out.`
        : `"${ch}" at ${i} is a letter: put it in front of out.`;
      t.step({ title: ch === "(" || ch === ")" ? `${ch} at ${i}` : `Letter ${i}`, line: ch === ")" ? 11 : ch === "(" ? 14 : 15, array: [...keep], pointers: { i }, tones: { ...tone2, [i]: "active" }, vars: { close, out: built() }, message: msg });
      tone2[i] = "visited";
    }
    const res = out.join("");
    t.step({ title: "Answer", line: 16, array: [...res], vars: { answer: res }, done: "found", message: `"${res}". Two passes, O(n) time; the kept characters take O(n) space.` });
  },
};

export const approaches = { stack: indexStack, passes: twoPasses };

export const growth = measureGrowth(
  [{ approach: indexStack, slot: 1 }, { approach: twoPasses, slot: 2 }],
  (n) => ({ s: ")(a".repeat(n) }),
  [8, 16, 32, 64, 128],
);
