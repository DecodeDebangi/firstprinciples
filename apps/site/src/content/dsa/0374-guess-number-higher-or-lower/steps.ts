import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; pick: number };

export const example: Input = { n: 12, pick: 9 };

export const fields: InputField[] = [
  { key: "n", label: "n (numbers 1 to n)", kind: "number" },
  { key: "pick", label: "the hidden pick", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 16) return { error: "Pick n from 1 to 16 so every number fits." };
  if (!Number.isInteger(raw.pick) || raw.pick < 1 || raw.pick > raw.n) return { error: `The pick must be from 1 to ${raw.n}.` };
  return { input: raw };
}

const nums = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const reply = (g: number, pick: number) => (g > pick ? -1 : g < pick ? 1 : 0);

const oneByOne: Approach<Input> = {
  id: "linear",
  name: "Guess 1, 2, 3, …",
  code: `function guessNumber(n)
    for g ← 1 to n
        if guess(g) = 0
            return g
`,
  run({ n, pick }, t) {
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums(n), vars: { n }, message: "guess(g) answers −1 if g is too high, 1 if too low and 0 if right. The simplest plan ignores the hint and tries every number." });
    for (let g = 1; g <= n; g++) {
      t.op();
      const r = reply(g, pick);
      tones[g - 1] = r === 0 ? "found" : "discard";
      if (r === 0) { t.step({ title: `Guess ${g}`, line: 4, array: nums(n), pointers: { g: g - 1 }, tones: { ...tones }, vars: { guesses: g, answer: g }, done: "found", message: `guess(${g}) = 0: found it after ${g} guesses. Up to n guesses: O(n).` }); return; }
      t.step({ title: `Guess ${g}`, line: 3, array: nums(n), pointers: { g: g - 1 }, tones: { ...tones }, vars: { guesses: g }, message: `guess(${g}) = 1: too low. Try the next number.` });
    }
  },
};

const halve: Approach<Input> = {
  id: "binary",
  name: "Guess the middle, keep the right half",
  code: `function guessNumber(n)
    lo ← 1, hi ← n
    while true
        mid ← (lo + hi) div 2
        r ← guess(mid)
        if r = 0
            return mid
        else if r < 0  // mid is too high
            hi ← mid - 1
        else           // mid is too low
            lo ← mid + 1
`,
  run({ n, pick }, t) {
    let lo = 1, hi = n, k = 0, asked = 0;
    const out: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums(n), pointers: { lo: 0, hi: n - 1 }, range: [0, n - 1], vars: { lo, hi }, message: "Each answer tells you which side the pick is on. Guess the middle, and half the numbers are ruled out whatever the answer." });
    for (;;) {
      t.op(); k++;
      const mid = (lo + hi) >> 1, r = reply(mid, pick);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (r !== 0 && asked < 3) { asked++; ask = { ask: { q: `guess(${mid}) = ${r}. Where is the pick?`, options: [`Below ${mid}`, `Above ${mid}`], answer: r < 0 ? 0 : 1 } }; }
      if (r === 0) { t.step({ title: `Guess ${mid}`, line: 7, array: nums(n), pointers: { mid: mid - 1 }, tones: { ...out, [mid - 1]: "found" }, vars: { guesses: k, answer: mid }, done: "found", message: `guess(${mid}) = 0: found it after ${k} guess${k === 1 ? "" : "es"}. At most about log₂ n: O(log n).` }); return; }
      if (r < 0) for (let v = mid; v <= hi; v++) out[v - 1] = "discard"; else for (let v = lo; v <= mid; v++) out[v - 1] = "discard";
      const nlo = r < 0 ? lo : mid + 1, nhi = r < 0 ? mid - 1 : hi;
      t.step({ ...ask, title: `Guess ${mid}`, line: r < 0 ? 9 : 11, array: nums(n), pointers: { lo: lo - 1, mid: mid - 1, hi: hi - 1 }, tones: { ...out, [mid - 1]: "miss" }, range: [nlo - 1, nhi - 1], vars: { lo: nlo, hi: nhi },
        message: r < 0 ? `guess(${mid}) = −1: ${mid} is too high. The pick is in ${nlo}..${nhi}.` : `guess(${mid}) = 1: ${mid} is too low. The pick is in ${nlo}..${nhi}.` });
      lo = nlo; hi = nhi;
    }
  },
};

export const approaches = { linear: oneByOne, binary: halve };

export const growth = measureGrowth(
  [{ approach: oneByOne, slot: 1 }, { approach: halve, slot: 2 }],
  (n) => ({ n, pick: n }),
  [16, 32, 64, 128, 256],
);
