import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 243 };
export const fields: InputField[] = [{ key: "n", label: "n", kind: "number" }];

const BIG = 1162261467; // 3^19, the largest power of 3 below 2^31
export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < -(2 ** 31) || raw.n > 2 ** 31 - 1) return { error: "n must be a whole number that fits in 32 bits (about ±2.1 billion)." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const divide: Approach<Input> = {
  id: "divide",
  name: "Divide by 3",
  code: `function isPowerOfThree(n)
    if n < 1
        return false
    if n = 1
        return true  // 3⁰
    if n mod 3 ≠ 0
        return false
    return isPowerOfThree(n / 3)
`,
  run({ n }, t) {
    const seen: number[] = [];
    const stack: string[] = [];
    let asked = 0;
    const go = (m: number): boolean => {
      seen.push(m); stack.push(`isPowerOfThree(${m})`);
      const at = seen.length - 1;
      const tones = (tn: Tone): Record<number, Tone> => ({ ...Object.fromEntries(seen.map((_, i) => [i, "visited" as Tone])), [at]: tn });
      t.op();
      if (m < 1) { t.step({ title: `${m}: below 1`, line: 3, array: [...seen], tones: tones("miss"), stack: [...stack], vars: { n: m }, message: `${m} is less than 1, and every power of 3 is at least 1: false.` }); return false; }
      if (m === 1) { t.step({ title: "Reached 1", line: 5, array: [...seen], tones: tones("found"), stack: [...stack], vars: { n: m }, message: `1 is 3⁰. Every division was exact, so the original number is a power of 3: true.` }); return true; }
      const r = m % 3;
      let ask: Ask = {};
      if (asked < 3 && at > 0) { asked++; const opts = ["Divide by 3 again", "Stop: false"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `n = ${m}. What happens next?`, options: o2, answer: o2.indexOf(opts[r === 0 ? 0 : 1]) } }; }
      if (r) { t.step({ ...ask, title: `${m} mod 3 = ${r}`, line: 7, array: [...seen], tones: tones("miss"), badge: { at, text: `mod 3 = ${r}` }, stack: [...stack], vars: { n: m }, message: `${m} leaves remainder ${r} when divided by 3, so it isn't 3 times a whole number: false.` }); return false; }
      t.step({ ...ask, title: `${m} ÷ 3`, line: 8, array: [...seen], tones: tones("compare"), badge: { at, text: `÷ 3 = ${m / 3}` }, stack: [...stack], vars: { n: m }, message: `${m} = 3 × ${m / 3}: a power of 3 exactly when ${m / 3} is. Recurse.` });
      return go(m / 3);
    };
    const ans = go(n);
    t.step({ title: "Answer", line: 1, array: [...seen], vars: { answer: String(ans) }, done: ans ? "found" : "notfound", message: `${ans}. At most log₃ n divisions, about 20 for any 32-bit number: O(log n) time and calls.` });
  },
};

const biggest: Approach<Input> = {
  id: "biggest",
  name: "Divides the largest power of 3",
  code: `function isPowerOfThree(n)
    // 3¹⁹ = 1162261467 is the largest power of 3
    // that fits in a 32-bit integer
    return n > 0 and 1162261467 mod n = 0
`,
  run({ n }, t) {
    t.step({ title: "Idea", line: 2, array: [BIG, n], labels: ["3¹⁹", "n"], vars: { n }, message: `3 is prime, so the only numbers that divide 3¹⁹ = ${BIG} are 3⁰, 3¹, …, 3¹⁹. And no larger power of 3 fits in 32 bits. So n is a power of 3 exactly when it divides ${BIG}.` });
    t.op();
    if (n <= 0) { t.step({ title: "Not positive", line: 4, array: [BIG, n], labels: ["3¹⁹", "n"], tones: { 1: "miss" }, vars: { answer: "false" }, done: "notfound", message: `${n} is not positive, so it can't be a power of 3: false.` }); return; }
    const r = BIG % n, ok = r === 0;
    t.step({ title: `mod = ${r}`, line: 4, array: [BIG, n], labels: ["3¹⁹", "n"], tones: { 1: ok ? "found" : "miss" }, badge: { at: 0, text: `mod ${n} = ${r}` }, vars: { answer: String(ok) }, done: ok ? "found" : "notfound",
      message: ok ? `${BIG} ÷ ${n} = ${BIG / n} exactly: true. One division, O(1).` : `${BIG} ÷ ${n} leaves ${r}, so ${n} isn't a power of 3: false. One division, O(1).` });
  },
};

export const approaches = { divide, biggest };

export const growth = measureGrowth(
  [{ approach: divide, slot: 1 }, { approach: biggest, slot: 2 }],
  (n) => ({ n: 3 ** n }),
  [4, 8, 12, 16],
);
