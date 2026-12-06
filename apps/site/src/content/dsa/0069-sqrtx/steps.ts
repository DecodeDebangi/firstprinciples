import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { x: number };

export const example: Input = { x: 13 };

export const fields: InputField[] = [{ key: "x", label: "x", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.x) || raw.x < 0 || raw.x > 15) return { error: "Pick x from 0 to 15, so every candidate fits on screen." };
  return { input: raw };
}

const cands = (x: number) => Array.from({ length: x + 1 }, (_, r) => r);
const sq = (x: number) => cands(x).map((r) => `${r * r}`);
type Ask = { ask?: { q: string; options: string[]; answer: number } };

const countUp: Approach<Input> = {
  id: "linear",
  name: "Count up until the square is too big",
  code: `function mySqrt(x)
    r ← 0
    while (r + 1) * (r + 1) ≤ x
        r += 1
    return r
`,
  run({ x }, t) {
    let r = 0;
    const tones: Record<number, Tone> = { 0: "settled" };
    t.step({ title: "Start", line: 2, array: cands(x), labels: sq(x), pointers: { r }, tones: { ...tones }, vars: { r, x }, message: `Under each candidate r is r². We want the largest r with r² ≤ ${x}. Try r + 1 while its square still fits.` });
    for (;;) {
      t.op();
      const fits = (r + 1) * (r + 1) <= x;
      if (!fits) break;
      r++;
      tones[r] = "settled";
      t.step({ title: `Try ${r}`, line: 4, array: cands(x), labels: sq(x), pointers: { r }, tones: { ...tones }, vars: { r, square: r * r }, message: `${r}² = ${r * r} ≤ ${x}: ${r} works, keep going.` });
    }
    t.step({ title: "Answer", line: 5, array: cands(x), labels: sq(x), pointers: { r }, tones: { ...tones, [r]: "found", ...(r + 1 <= x ? { [r + 1]: "miss" } : {}) }, vars: { answer: r }, done: "found",
      message: `${r + 1}² = ${(r + 1) * (r + 1)} > ${x}, so the answer is ${r}. That took about √x steps.` });
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the answer",
  code: `function mySqrt(x)
    lo ← 0, hi ← x
    while lo < hi
        mid ← (lo + hi + 1) div 2  // round up
        if mid * mid ≤ x
            lo ← mid  // mid works; maybe more
        else
            hi ← mid - 1  // mid is too big
    return lo
`,
  run({ x }, t) {
    let lo = 0, hi = x, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: cands(x), labels: sq(x), pointers: { lo, hi }, range: [lo, hi], vars: { lo, hi }, message: `Candidates that work (r² ≤ ${x}) come first, then all fail. Binary search for the last one that works.` });
    while (lo < hi) {
      t.op();
      const mid = (lo + hi + 1) >> 1;
      const ok = mid * mid <= x;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `mid = ${mid}, and ${mid}² = ${mid * mid}. Which half stays?`, options: [`${mid} works: keep ${mid}..${hi}`, `Too big: keep ${lo}..${mid - 1}`], answer: ok ? 0 : 1 } }; }
      if (ok) { for (let k = lo; k < mid; k++) out[k] = "discard"; } else { for (let k = mid; k <= hi; k++) out[k] = "discard"; }
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 6 : 8, array: cands(x), labels: sq(x), pointers: { lo, mid, hi }, tones: { ...out, [mid]: ok ? "found" : "miss" }, range: ok ? [mid, hi] : [lo, mid - 1], badge: { at: mid, text: `${mid * mid} ${ok ? "≤" : ">"} ${x}` }, vars: { lo: ok ? mid : lo, hi: ok ? hi : mid - 1, mid },
        message: ok ? `${mid}² = ${mid * mid} ≤ ${x}: ${mid} works, and maybe something bigger does too. lo = ${mid}.` : `${mid}² = ${mid * mid} > ${x}: ${mid} and everything above it fail. hi = ${mid - 1}.` });
      if (ok) lo = mid; else hi = mid - 1;
    }
    t.step({ title: "Answer", line: 9, array: cands(x), labels: sq(x), pointers: { lo }, tones: { ...out, [lo]: "found" }, vars: { answer: lo }, done: "found", message: `lo = hi = ${lo}: the answer. Each step halves the candidates: O(log x).` });
  },
};

export const approaches = { linear: countUp, binary };

export const growth = measureGrowth(
  [{ approach: countUp, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ x: n * n * n }),
  [4, 8, 16, 32, 64],
);
