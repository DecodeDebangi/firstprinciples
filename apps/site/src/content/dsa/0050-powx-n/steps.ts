import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { x: number; n: number };
export const example: Input = { x: 3, n: 13 };
export const fields: InputField[] = [
  { key: "x", label: "x", kind: "number" },
  { key: "n", label: "power n", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isFinite(raw.x) || Math.abs(raw.x) > 10) return { error: "x must be between -10 and 10." };
  if (!Number.isInteger(raw.n) || Math.abs(raw.n) > 1000) return { error: "n must be a whole number from -1000 to 1000." };
  if (raw.x === 0 && raw.n < 0) return { error: "0 to a negative power divides by zero." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const fmt = (v: number) => String(Number(v.toPrecision(10)));

const loop: Approach<Input> = {
  id: "loop",
  name: "Multiply n times",
  code: `function myPow(x, n)
    if n < 0
        x ← 1 / x, n ← -n
    result ← 1
    repeat n times
        result ← result × x
    return result
`,
  run({ x: x0, n: n0 }, t) {
    let x = x0, n = n0;
    if (n < 0) { x = 1 / x; n = -n; t.step({ title: "Flip", line: 3, array: [], vars: { x: fmt(x), n }, message: `A negative power is one over the positive power: x^${n0} = (1/${x0})^${n}. Use x = ${fmt(x)}.` }); }
    let r = 1;
    t.step({ title: "Start", line: 4, array: [], vars: { result: 1, n }, message: `Multiply 1 by ${fmt(x)}, ${n} time${n === 1 ? "" : "s"}.` });
    for (let i = 1; i <= n; i++) {
      r *= x; t.op();
      if (i <= 6 || i === n) t.step({ title: `× ${i}`, line: 6, array: [], vars: { result: fmt(r), done: i }, message: `${i} multiplication${i === 1 ? "" : "s"}: ${fmt(r)}.` });
      else if (i === 7) t.step({ title: "…", line: 5, array: [], vars: { result: fmt(r), done: i }, message: `Multiplications 7 to ${n - 1} go the same way.` });
    }
    t.step({ title: "Answer", line: 7, array: [], vars: { answer: fmt(r) }, done: "found", message: `${fmt(r)}, after ${n} multiplications: O(n). With n up to about 2 billion, that's far too many.` });
  },
};

const fast: Approach<Input> = {
  id: "fast",
  name: "Halve the power",
  code: `function myPow(x, n)
    if n < 0
        return 1 / power(x, -n)
    return power(x, n)
function power(x, n)
    if n = 0
        return 1
    half ← power(x, floor(n / 2))
    if n is even
        return half × half
    return half × half × x
`,
  run({ x, n: n0 }, t) {
    const n = Math.abs(n0);
    const chain: number[] = [];
    for (let m = n; ; m = Math.floor(m / 2)) { chain.push(m); if (!m) break; }
    const stack: string[] = [];
    const arr = chain.map(String);
    t.step({ title: "Start", line: n0 < 0 ? 3 : 4, array: arr, labels: chain.map(() => "power"), vars: { x, n: n0 }, message: `x^n = (x^(n/2))², times one more x if n is odd. So each call halves the power: ${chain.join(" → ")}.${n0 < 0 ? ` n is negative, so compute x^${n} and take one over it.` : ""}` });
    let asked = 0;
    const power = (m: number, d: number): number => {
      stack.push(`power(${x}, ${m})`);
      if (m === 0) {
        t.step({ title: "power(0)", line: 7, array: arr, tones: { [d]: "found" }, stack: [...stack], vars: { n: 0 }, message: `x⁰ = 1: the bottom of the recursion.` });
        stack.pop();
        return 1;
      }
      let ask: Ask = {};
      if (asked < 1 && d > 0) { asked++; const opts = [`${Math.floor(m / 2)}`, `${m - 1}`]; if (opts[0] !== opts[1]) { const o2 = opts; ask = { ask: { q: `power(${x}, ${m}) calls itself with which power?`, options: o2, answer: 0 } }; } }
      t.step({ ...ask, title: `power(${m})`, line: 8, array: arr, tones: { [d]: "compare" }, stack: [...stack], vars: { n: m }, message: `To get x^${m}, first get x^${Math.floor(m / 2)}.` });
      const half = power(Math.floor(m / 2), d + 1);
      t.op();
      const even = m % 2 === 0, v = even ? half * half : half * half * x;
      let ask2: Ask = {};
      if (asked < 3 && asked >= 1) { asked++; const opts = [even ? "half × half" : "half × half × x", even ? "half × half × x" : "half × half"], o2 = asked % 2 ? opts : [...opts].reverse(); ask2 = { ask: { q: `x^${Math.floor(m / 2)} = ${fmt(half)} is back. How is x^${m} made from it?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      const tones: Record<number, Tone> = { [d]: "found" };
      for (let k = d + 1; k < chain.length; k++) tones[k] = "settled";
      t.step({ ...ask2, title: `x^${m}`, line: even ? 10 : 11, array: arr, tones, stack: [...stack], vars: { half: fmt(half), result: fmt(v) },
        message: `${m} is ${even ? "even" : "odd"}: x^${m} = ${fmt(half)} × ${fmt(half)}${even ? "" : ` × ${x}`} = ${fmt(v)}.` });
      stack.pop();
      return v;
    };
    let r = power(n, 0);
    if (n0 < 0) { r = 1 / r; t.step({ title: "1 / result", line: 3, array: arr, vars: { result: fmt(r) }, message: `n was negative: 1 / x^${n} = ${fmt(r)}.` }); }
    t.step({ title: "Answer", line: n0 < 0 ? 3 : 4, array: arr, vars: { answer: fmt(r) }, done: "found", message: `${fmt(r)}, with one or two multiplications per halving: O(log n) multiplications and O(log n) calls deep.` });
  },
};

export const approaches = { loop, fast };

export const growth = measureGrowth(
  [{ approach: loop, slot: 1 }, { approach: fast, slot: 2 }],
  (n) => ({ x: 1.0001, n }),
  [16, 64, 256, 1000],
);
