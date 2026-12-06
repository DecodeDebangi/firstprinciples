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
    t.step({ title: "Start", line: 2, array: [...s], vars: { open }, message: "Left to right, count the ( that are still open. A ) when the count is 0 has nothing to close: skip it. Then right to left, do the same for extra (." });
    const tone1: Record<number, Tone> = {};
    [...s].forEach((ch, i) => {
      t.op();
      if (ch === ")" && open === 0) {
        tone1[i] = "miss";
        t.step({ title: `Skip ) ${i}`, line: 6, array: [...s], pointers: { i }, tones: { ...tone1 }, vars: { open }, message: `) at ${i} while open = 0: nothing to close, skip it.` });
        return;
      }
      if (ch === "(") open++;
      if (ch === ")") open--;
      keep.push(ch);
      if (ch !== "(" && ch !== ")") return;
      t.step({ title: `${ch} at ${i}`, line: ch === "(" ? 4 : 7, array: [...s], pointers: { i }, tones: { ...tone1, [i]: "active" }, vars: { open }, message: ch === "(" ? `( opens: open = ${open}.` : `) closes one: open = ${open}.` });
    });
    const out: string[] = [];
    let close = 0;
    const tone2: Record<number, Tone> = {};
    t.step({ title: "Pass 2", line: 9, array: [...keep], vars: { close }, message: `After pass 1: "${keep.join("")}". ${open} ( still open. Now right to left, counting ) that can close a ( further left.` });
    for (let i = keep.length - 1; i >= 0; i--) {
      t.op();
      const ch = keep[i];
      if (ch === "(" && close === 0) {
        tone2[i] = "miss";
        t.step({ title: `Skip ( ${i}`, line: 13, array: [...keep], pointers: { i }, tones: { ...tone2 }, vars: { close }, message: `( at ${i} with no ) to its right left over: skip it.` });
        continue;
      }
      if (ch === ")") close++;
      if (ch === "(") close--;
      out.unshift(ch);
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
