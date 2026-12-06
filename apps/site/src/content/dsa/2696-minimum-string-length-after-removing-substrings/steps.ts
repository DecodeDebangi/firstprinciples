import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "ACDBXCABD" };

export const fields: InputField[] = [{ key: "s", label: "s (capital letters)", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.s.length) return { error: "Type at least one letter." };
  if (raw.s.length > 16) return { error: "Use at most 16 letters so the animation fits." };
  if (!/^[A-Z]+$/.test(raw.s)) return { error: "Use capital letters A to Z only." };
  return { input: raw };
}

const PAIRS = ["AB", "CD"];

const replaceLoop: Approach<Input> = {
  id: "replace",
  name: "Remove pairs until none are left",
  code: `function minLength(s)
    while s contains "AB" or "CD"
        remove the first "AB" or "CD" from s
    return length of s
`,
  run({ s: input }, t) {
    let s = input;
    t.step({ title: "Start", line: 2, array: [...s], vars: { length: s.length }, message: "Look for \"AB\" or \"CD\" next to each other and cut it out. Cutting can bring new pairs together, so keep going until there are none." });
    for (;;) {
      t.op(s.length);
      let at = -1;
      for (let i = 0; i + 1 < s.length; i++) if (PAIRS.includes(s[i] + s[i + 1])) { at = i; break; }
      if (at < 0) break;
      const pair = s.slice(at, at + 2);
      t.step({ title: `Cut ${pair}`, line: 3, array: [...s], tones: { [at]: "miss", [at + 1]: "miss" }, range: [at, at + 1], vars: { length: s.length - 2 },
        message: `"${pair}" at positions ${at} and ${at + 1}: cut it. The letters on either side now touch, so scan again from the start.` });
      s = s.slice(0, at) + s.slice(at + 2);
    }
    t.step({ title: "Answer", line: 4, array: [...s], tones: Object.fromEntries([...s].map((_, i) => [i, "settled" as Tone])), vars: { answer: s.length }, done: "found",
      message: `No pairs left: length ${s.length}. Each cut rescans the text, so up to n/2 scans of n letters: O(n²).` });
  },
};

const withStack: Approach<Input> = {
  id: "stack",
  name: "Stack: cancel against the top",
  code: `function minLength(s)
    st ← empty stack
    for each ch in s
        if st.top + ch is "AB" or "CD"
            pop  // the pair cancels
        else
            push ch
    return size of st
`,
  run({ s }, t) {
    const st: string[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [...s], stack: [], stackTitle: "Stack", vars: { size: 0 }, message: "Keep the letters that survive so far on a stack. A new letter that forms \"AB\" or \"CD\" with the top cancels it; that also lets older letters meet newer ones, just like a cut." });
    [...s].forEach((ch, i) => {
      t.op();
      const top = st[st.length - 1];
      const cancel = top !== undefined && PAIRS.includes(top + ch);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 4 && top !== undefined) { asked++; ask = { ask: { q: `The top is ${top} and the next letter is ${ch}. What happens?`, options: ["Pop: they cancel", `Push ${ch}`], answer: cancel ? 0 : 1 } }; }
      if (cancel) st.pop(); else st.push(ch);
      t.step({ ...ask, title: cancel ? `Cancel ${top}${ch}` : `Push ${ch}`, line: cancel ? 5 : 7, array: [...s], pointers: { i }, tones: { [i]: cancel ? "miss" : "active" }, stack: [...st], stackTitle: "Stack", vars: { size: st.length },
        message: cancel ? `${top}${ch} is a pair: pop ${top}, and ${ch} disappears with it.` : top === undefined ? `The stack is empty: push ${ch}.` : `${top}${ch} isn't a pair: push ${ch}.` });
    });
    t.step({ title: "Answer", line: 8, array: [...s], stack: [...st], stackTitle: "Stack", vars: { answer: st.length }, done: "found", message: `${st.length} letter${st.length === 1 ? "" : "s"} survive (${st.join("") || "none"}), in one pass: O(n).` });
  },
};

export const approaches = { replace: replaceLoop, stack: withStack };

export const growth = measureGrowth(
  [{ approach: replaceLoop, slot: 1 }, { approach: withStack, slot: 2 }],
  (n) => ({ s: "A".repeat(n) + "B".repeat(n) }),
  [4, 8, 16, 32, 64],
);
