import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { x: number };

export const example: Input = { x: 1563847412 };

export const fields: InputField[] = [{ key: "x", label: "x", kind: "number" }];

const MAX = 2147483647, MIN = -2147483648;

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.x) || raw.x < MIN || raw.x > MAX) return { error: "x must be a whole number from -2147483648 to 2147483647 (32 bits)." };
  return { input: raw };
}

const digits = (v: number) => String(Math.abs(v)).split("").map(Number);

const viaText: Approach<Input> = {
  id: "text",
  name: "Reverse the text, then range-check",
  code: `function reverse(x)
    s ← the digits of |x| as text, reversed
    rev ← s read as a number  // may need 64 bits
    if x < 0
        rev ← -rev
    if rev < -2147483648 or rev > 2147483647
        return 0
    return rev
`,
  run({ x }, t) {
    const ds = digits(x);
    t.op(ds.length);
    t.step({ title: "Digits", line: 2, array: ds, vars: { x }, message: `Write |x| as text: ${ds.join("")}. Reverse the characters.` });
    const r = [...ds].reverse();
    let rev = Number(r.join(""));
    t.step({ title: "Reversed", line: 3, array: r, tones: Object.fromEntries(r.map((_, k) => [k, "found" as Tone])), vars: { rev },
      message: `Reversed: ${r.join("")}, read back as the number ${rev}. That can be bigger than a 32-bit number allows, so this step needs a 64-bit number.` });
    if (x < 0) { rev = -rev; t.step({ title: "Sign", line: 5, array: r, vars: { rev }, message: `x was negative, so the answer is ${rev}.` }); }
    const out = rev < MIN || rev > MAX;
    t.step({ title: "Range", line: out ? 7 : 8, array: r, tones: out ? Object.fromEntries(r.map((_, k) => [k, "miss" as Tone])) : {}, vars: { rev, answer: out ? 0 : rev }, done: out ? "notfound" : "found",
      message: out ? `${rev} is outside -2147483648 to 2147483647, so the answer is 0. Correct, but only because a wider number type held it first.` : `${rev} fits in 32 bits. It's the answer.` });
  },
};

const popPush: Approach<Input> = {
  id: "digits",
  name: "Pop and push digits, check first",
  code: `function reverse(x)
    sign ← -1 if x < 0, else 1
    x ← |x|
    limit ← 2147483648 if sign = -1, else 2147483647
    rev ← 0
    while x > 0
        d ← x mod 10  // last digit
        x ← floor(x / 10)
        if rev > floor((limit - d) / 10)
            return 0  // rev × 10 + d is too big
        rev ← rev × 10 + d
    return sign × rev
`,
  run({ x }, t) {
    const sign = x < 0 ? -1 : 1;
    let v = Math.abs(x);
    const limit = sign < 0 ? 2147483648 : 2147483647;
    let rev = 0;
    const left = () => (v ? digits(v) : []);
    const done: number[] = [];
    t.step({ title: "Start", line: 5, array: digits(x), vars: { sign, limit, rev },
      message: `Build the answer digit by digit: take the last digit off x and append it to rev. Before each append, check that rev × 10 + d stays within ${limit}, so no number ever goes past 32 bits.` });
    while (v > 0) {
      t.op();
      const d = v % 10;
      v = Math.floor(v / 10);
      const cap = Math.floor((limit - d) / 10);
      const over = rev > cap;
      const ask = { q: `rev = ${rev}, next digit d = ${d}. Is it safe to do rev × 10 + d?`, options: ["Yes: rev ≤ floor((limit − d) / 10)", "No: it would pass the limit"], answer: over ? 1 : 0 };
      if (over) {
        t.step({ ask, title: `Stop at ${d}`, line: 10, array: [...left(), d], tones: { [left().length]: "miss" }, badge: { at: left().length, text: `${rev} > ${cap}` }, vars: { d, rev, answer: 0 }, done: "notfound",
          message: `rev = ${rev} is more than floor((${limit} − ${d}) / 10) = ${cap}, so rev × 10 + ${d} would pass ${limit}. The reversed number doesn't fit: return 0.` });
        return;
      }
      rev = rev * 10 + d;
      done.push(d);
      t.step({ ask, title: `Push ${d}`, line: 11, array: [...left(), ...done], tones: Object.fromEntries(done.map((_, k) => [left().length + k, (k === done.length - 1 ? "found" : "settled") as Tone])), vars: { d, rev },
        message: `${d} comes off the end of x. rev was small enough (at most ${cap}), so rev becomes ${rev}.` });
    }
    const ans = sign * rev;
    t.step({ title: "Answer", line: 12, array: done, tones: Object.fromEntries(done.map((_, k) => [k, "settled" as Tone])), vars: { answer: ans }, done: "found",
      message: `Every digit fit. With the sign back: ${ans}.` });
  },
};

export const approaches = { text: viaText, digits: popPush };

export const growth = measureGrowth(
  [{ approach: viaText, slot: 1 }, { approach: popPush, slot: 2 }],
  (n) => ({ x: Number("1".repeat(Math.min(n, 9))) }),
  [1, 3, 5, 7, 9],
);
