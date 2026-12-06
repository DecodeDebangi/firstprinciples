import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; batteries: number[] };

export const example: Input = { n: 3, batteries: [9, 2, 4, 3, 1] };

export const fields: InputField[] = [
  { key: "n", label: "n (computers)", kind: "number" },
  { key: "batteries", label: "battery minutes", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, batteries: b } = raw;
  if (!b.length || b.length > 10) return { error: "Give 1 to 10 batteries." };
  if (b.some((x) => !Number.isInteger(x) || x < 1 || x > 30)) return { error: "Battery minutes are whole numbers from 1 to 30." };
  if (!Number.isInteger(n) || n < 1 || n > b.length) return { error: `n must be from 1 to ${b.length}, the number of batteries.` };
  return { input: raw };
}

/** Minutes each battery can give towards running for T minutes: no more than T, since one battery can't power two computers at once. */
const useful = (b: number[], T: number) => b.map((x) => Math.min(x, T));
type Ask = { ask?: { q: string; options: string[]; answer: number } };
const CHECK = `
function canRun(T)  // can all n run T minutes?
    usable ← sum of min(battery, T) over all
    return usable ≥ n * T
`;

const countUp: Approach<Input> = {
  id: "linear",
  name: "Try every running time",
  code: `function maxRunTime(n, batteries)
    T ← 0
    while canRun(T + 1)
        T += 1
    return T
${CHECK}`,
  run({ n, batteries: b }, t) {
    let T = 0;
    t.step({ title: "Start", line: 2, array: b, vars: { n, T }, message: `Batteries can be swapped freely, but one battery can't run two computers at the same time. So for a target of T minutes, a battery helps with at most T of its minutes. T works when those minutes add up to n × T.` });
    for (;;) {
      t.op(b.length);
      const u = useful(b, T + 1), s = u.reduce((a, c) => a + c, 0), ok = s >= n * (T + 1);
      if (!ok) { t.step({ title: `Try ${T + 1}`, line: 5, array: b, labels: u.map((x) => `uses ${x}`), tones: Object.fromEntries(b.map((x, i) => [i, (x > T + 1 ? "discard" : "settled") as Tone])), vars: { T: T + 1, usable: s, needed: n * (T + 1), answer: T }, done: "found", message: `T = ${T + 1}: usable ${s} < ${n} × ${T + 1} = ${n * (T + 1)}. The answer is ${T}. Up to sum / n tries.` }); return; }
      T++;
      t.step({ title: `Try ${T}`, line: 4, array: b, labels: u.map((x) => `uses ${x}`), tones: Object.fromEntries(b.map((x, i) => [i, (x > T ? "discard" : "settled") as Tone])), vars: { T, usable: s, needed: n * T }, message: `T = ${T}: usable ${s} ≥ ${n * T}. It works.` });
    }
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the running time",
  code: `function maxRunTime(n, batteries)
    lo ← 0, hi ← sum(batteries) div n
    while lo < hi
        mid ← (lo + hi + 1) div 2  // round up
        if canRun(mid)
            lo ← mid
        else
            hi ← mid - 1
    return lo
${CHECK}`,
  run({ n, batteries: b }, t) {
    const total = b.reduce((a, c) => a + c, 0);
    let lo = 0, hi = Math.floor(total / n), asked = 0;
    t.step({ title: "Start", line: 2, array: b, vars: { lo, hi }, message: `No running time can beat total ÷ n = ${hi}. If T works, anything shorter works, so binary search for the largest T that passes the check.` });
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      t.op(b.length);
      const u = useful(b, mid), s = u.reduce((a, c) => a + c, 0), ok = s >= n * mid;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `T = ${mid}: usable minutes ${s}, needed ${n} × ${mid} = ${n * mid}. Which half is left?`, options: [`${mid}..${hi}`, `${lo}..${mid - 1}`], answer: ok ? 0 : 1 } }; }
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 6 : 8, array: b, labels: u.map((x) => `uses ${x}`), tones: Object.fromEntries(b.map((x, i) => [i, (x > mid ? "discard" : "settled") as Tone])), vars: { lo: ok ? mid : lo, hi: ok ? hi : mid - 1, usable: s, needed: n * mid },
        message: `${b.filter((x) => x > mid).length ? `Batteries over ${mid} minutes only count ${mid} (dimmed). ` : ""}Usable ${s} ${ok ? "≥" : "<"} ${n * mid}: ${ok ? "it works; maybe longer does too" : "too long"}.` });
      if (ok) lo = mid; else hi = mid - 1;
    }
    t.step({ title: "Answer", line: 9, array: b, labels: useful(b, lo).map((x) => `uses ${x}`), vars: { answer: lo }, done: "found", message: `${lo} minutes. log(sum) checks of O(m): O(m log(sum)).` });
  },
};

export const approaches = { linear: countUp, binary };

export const growth = measureGrowth(
  [{ approach: countUp, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ n: 2, batteries: [n, n, n] }),
  [8, 16, 32, 64, 128],
);
