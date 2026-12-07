import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "(*)*))" };

export const fields: InputField[] = [{ key: "s", label: "s: ( ) and *", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!/^[()*]{1,12}$/.test(raw.s)) return { error: "Use 1 to 12 of the characters ( ) *." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const setText = (c: Set<number>) => (c.size ? `{${[...c].sort((a, b) => a - b).join(", ")}}` : "{}");

const sets: Approach<Input> = {
  id: "sets",
  name: "Every possible open count",
  code: `function checkValidString(s)
    can ← {0}  // possible counts of open "("
    for each ch in s
        next ← empty set
        for each k in can
            if ch = "(" or ch = "*"
                add k + 1 to next
            if (ch = ")" or ch = "*") and k > 0
                add k - 1 to next
            if ch = "*"
                add k to next
        can ← next
    return 0 is in can
`,
  run({ s }, t) {
    const a = [...s];
    let can = new Set([0]);
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: a, vars: { can: setText(can) },
      message: "Read left to right, counting the \"(\" still waiting for a match. A * could be \"(\", \")\" or nothing, so keep the set of every count that's possible. Counts never go below 0: a \")\" with nothing open is a dead end." });
    a.forEach((ch, i) => {
      const next = new Set<number>();
      for (const k of can) {
        t.op();
        if (ch !== ")") next.add(k + 1);
        if (ch !== "(" && k > 0) next.add(k - 1);
        if (ch === "*") next.add(k);
      }
      const before = setText(can);
      can = next;
      done[i] = "visited";
      t.step({ title: `${ch} → ${setText(can)}`, line: 12, array: a, pointers: { i }, tones: { ...done, [i]: can.size ? "active" : "miss" }, vars: { can: setText(can) },
        message: ch === "(" ? `"(" opens one more: ${before} becomes ${setText(can)}.` : ch === ")" ? `")" closes one, where one is open: ${before} becomes ${setText(can)}.` : `* could open, close or do nothing: ${before} becomes ${setText(can)}.` });
    });
    const ok = can.has(0);
    t.step({ title: ok ? "true" : "false", line: 13, array: a, tones: done, vars: { answer: ok }, done: ok ? "found" : "notfound",
      message: `${ok ? "0 is possible: every \"(\" can be matched" : "0 isn't possible: some \"(\" is always left over, or a \")\" had nothing to match"}. Return ${ok}. The set holds up to n counts at each of n steps: O(n²).` });
  },
};

const range: Approach<Input> = {
  id: "range",
  name: "Fewest and most open",
  code: `function checkValidString(s)
    lo ← 0, hi ← 0  // fewest and most open "("
    for each ch in s
        if ch = "("
            lo += 1, hi += 1
        else if ch = ")"
            lo -= 1, hi -= 1
        else
            lo -= 1, hi += 1  // * as ")" or "("
        if hi < 0
            return false
        lo ← max(lo, 0)
    return lo = 0
`,
  run({ s }, t) {
    const a = [...s];
    let lo = 0, hi = 0, asked = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: a, vars: { lo, hi },
      message: "The possible open counts always form an unbroken range, so two numbers are enough: lo, the fewest \"(\" that could be open, and hi, the most." });
    for (let i = 0; i < a.length; i++) {
      t.op();
      const ch = a[i];
      const [l0, h0] = [lo, hi];
      if (ch === "(") { lo++; hi++; } else if (ch === ")") { lo--; hi--; } else { lo--; hi++; }
      done[i] = "visited";
      if (hi < 0) {
        t.step({ title: `${ch}: hi < 0`, line: 11, array: a, pointers: { i }, tones: { ...done, [i]: "miss" }, vars: { lo, hi, answer: false }, done: "notfound",
          message: `Even counting every * as "(", there are more ")" than "(": hi = ${hi}. Return false.` });
        return;
      }
      const clamp = lo < 0;
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const right = `lo ${Math.max(lo, 0)}, hi ${hi}`; const wrong = clamp ? `lo ${lo}, hi ${hi}` : `lo ${l0}, hi ${h0}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `lo is ${l0} and hi is ${h0}. The next character is ${ch}. What are lo and hi after it?`, options: opts, answer: opts.indexOf(right) } }; }
      lo = Math.max(lo, 0);
      t.step({ ...ask, title: `${ch}: ${lo} to ${hi}`, key: clamp, line: clamp ? 12 : ch === "(" ? 5 : ch === ")" ? 7 : 9, array: a, pointers: { i }, tones: { ...done, [i]: "active" }, vars: { lo, hi },
        message: `${ch === "(" ? "\"(\" adds one to both" : ch === ")" ? "\")\" takes one from both" : "* lowers lo (as \")\") and raises hi (as \"(\")"}: ${l0}–${h0} becomes ${clamp ? `${l0 + (ch === "(" ? 1 : -1)}–${hi}, and lo can't go below 0 (that choice would close a bracket that isn't open), so ${lo}–${hi}` : `${lo}–${hi}`}.` });
    }
    const ok = lo === 0;
    t.step({ title: ok ? "true" : "false", line: 13, array: a, tones: done, vars: { lo, hi, answer: ok }, done: ok ? "found" : "notfound",
      message: ok ? `lo is 0: some choice for the *s leaves nothing open. Return true. One pass: O(n) time, O(1) space.` : `lo is ${lo}: at least ${lo} "(" can't be matched. Return false.` });
  },
};

export const approaches = { sets, range };

export const growth = measureGrowth(
  [{ approach: sets, slot: 1 }, { approach: range, slot: 2 }],
  (n) => ({ s: "*".repeat(n) }),
  [8, 16, 32, 64, 128],
);
