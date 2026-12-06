import { measureGrowth, type Approach, type InputField, type Prepared, type Tone, type Tracer } from "@firstprinciples/ui";

export type Input = { weights: number[]; days: number };

export const example: Input = { weights: [4, 2, 5, 1, 3, 2], days: 2 };

export const fields: InputField[] = [
  { key: "weights", label: "weights (in loading order)", kind: "numbers" },
  { key: "days", label: "days", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const w = raw.weights;
  if (!w.length) return { error: "Give at least one weight." };
  if (w.length > 10) return { error: "Use at most 10 packages so the animation fits." };
  if (w.some((x) => !Number.isInteger(x) || x < 1 || x > 30)) return { error: "Weights must be whole numbers from 1 to 30." };
  if (!Number.isInteger(raw.days) || raw.days < 1 || raw.days > w.length) return { error: `days must be from 1 to ${w.length}.` };
  return { input: raw };
}

/** Days needed at this capacity, and which day each package ships on. */
function plan(weights: number[], cap: number, t: Tracer) {
  let need = 1, load = 0;
  const day: number[] = [];
  for (const w of weights) { t.op(); if (load + w > cap) { need++; load = 0; } load += w; day.push(need); }
  return { need, day };
}
const dayTones = (day: number[]): Record<number, Tone> => Object.fromEntries(day.map((d, i) => [i, (d % 2 ? "side-a" : "side-b") as Tone]));
const dayLabels = (day: number[]) => day.map((d) => `day ${d}`);
const HELPER = `
function daysNeeded(cap)
    need ← 1, load ← 0
    for each w in weights
        if load + w > cap
            need += 1, load ← 0  // next day
        load += w
    return need
`;

const countUp: Approach<Input> = {
  id: "linear",
  name: "Try capacities from the heaviest package up",
  code: `function shipWithinDays(weights, days)
    cap ← max(weights)
    while daysNeeded(cap) > days
        cap += 1
    return cap
${HELPER}`,
  run({ weights, days }, t) {
    let cap = Math.max(...weights);
    t.step({ title: "Start", line: 2, array: weights, vars: { days, cap }, message: `Packages ship in order; each day the ship takes as many as fit under its capacity. The capacity must be at least the heaviest package, ${cap}. Try ${cap}, ${cap + 1}, … until ${days} day${days === 1 ? "" : "s"} is enough.` });
    for (;;) {
      const { need, day } = plan(weights, cap, t);
      const ok = need <= days;
      t.step({ title: `Try ${cap}`, line: ok ? 5 : 4, array: weights, labels: dayLabels(day), tones: dayTones(day), vars: { cap, need, ...(ok ? { answer: cap } : {}) }, ...(ok ? { done: "found" as const } : {}),
        message: ok ? `Capacity ${cap} needs ${need} day${need === 1 ? "" : "s"} ≤ ${days}: the answer is ${cap}. Up to (sum − max) tries, each O(n).` : `Capacity ${cap} needs ${need} days > ${days}. Try ${cap + 1}.` });
      if (ok) return;
      cap++;
    }
  },
};

const binary: Approach<Input> = {
  id: "binary",
  name: "Binary search on the capacity",
  code: `function shipWithinDays(weights, days)
    lo ← max(weights), hi ← sum(weights)
    while lo < hi
        mid ← (lo + hi) div 2
        if daysNeeded(mid) ≤ days
            hi ← mid  // mid works; maybe less does
        else
            lo ← mid + 1  // mid is too small
    return lo
${HELPER}`,
  run({ weights, days }, t) {
    let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0), asked = 0;
    t.step({ title: "Start", line: 2, array: weights, vars: { days, lo, hi }, message: `A bigger ship never needs more days. So capacities from ${lo} (the heaviest package) to ${hi} (everything in one day) split into "too small", then "works". Binary search for the first that works.` });
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const { need, day } = plan(weights, mid, t);
      const ok = need <= days;
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Capacity ${mid} needs ${need} day${need === 1 ? "" : "s"}, and you have ${days}. Which half is left?`, options: [`${lo}..${mid}: ${mid} works`, `${mid + 1}..${hi}: ${mid} is too small`], answer: ok ? 0 : 1 } }; }
      t.step({ ...ask, title: `Mid ${mid}`, line: ok ? 6 : 8, array: weights, labels: dayLabels(day), tones: dayTones(day), vars: { lo: ok ? lo : mid + 1, hi: ok ? mid : hi, mid, need },
        message: ok ? `Capacity ${mid}: ${need} day${need === 1 ? "" : "s"} ≤ ${days}. It works, so the answer is ${mid} or less.` : `Capacity ${mid}: ${need} days > ${days}. Too small, so the answer is above ${mid}.` });
      if (ok) hi = mid; else lo = mid + 1;
    }
    const { day } = plan(weights, lo, t);
    t.step({ title: "Answer", line: 9, array: weights, labels: dayLabels(day), tones: dayTones(day), vars: { answer: lo }, done: "found", message: `lo = hi = ${lo}: the smallest capacity that ships everything in ${days} day${days === 1 ? "" : "s"}. O(n log(sum)).` });
  },
};

export const approaches = { linear: countUp, binary };

export const growth = measureGrowth(
  [{ approach: countUp, slot: 1 }, { approach: binary, slot: 2 }],
  (n) => ({ weights: Array.from({ length: n }, () => 5), days: 1 }),
  [4, 8, 16, 32, 64],
);
