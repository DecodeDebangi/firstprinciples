import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** rolls stands in for the random draws, so a replay shows the same picks. */
export type Input = { w: number[]; rolls: number[] };

export const example: Input = { w: [1, 3, 2, 4], rolls: [4, 1, 7, 10] };

export const fields: InputField[] = [
  { key: "w", label: "weights w", kind: "numbers" },
  { key: "rolls", label: "random draws (1 to total)", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { w, rolls } = raw;
  if (!w.length || w.length > 10) return { error: "Give 1 to 10 weights." };
  if (w.some((x) => !Number.isInteger(x) || x < 1 || x > 20)) return { error: "Weights are whole numbers from 1 to 20." };
  const total = w.reduce((a, b) => a + b, 0);
  if (!rolls.length || rolls.length > 6) return { error: "Give 1 to 6 draws." };
  if (rolls.some((r) => !Number.isInteger(r) || r < 1 || r > total)) return { error: `Each draw is a whole number from 1 to ${total}, the total weight.` };
  return { input: raw };
}

const prefixOf = (w: number[]) => w.reduce<number[]>((acc, x) => [...acc, (acc.at(-1) ?? 0) + x], []);
const labelsOf = (w: number[]) => w.map((x, i) => `#${i} w=${x}`);
type Ask = { ask?: { q: string; options: string[]; answer: number } };

const SETUP = `class Solution(w)
    prefix ← running totals of w  // 1 3 2 → 1 4 6
    total ← last of prefix

`;

const walk: Approach<Input> = {
  id: "scan",
  name: "Walk the running totals",
  code: `${SETUP}function pickIndex()
    r ← random whole number from 1 to total
    for i ← 0 to n - 1
        if prefix[i] ≥ r
            return i
`,
  run({ w, rolls }, t) {
    const p = prefixOf(w), picks: number[] = [];
    t.op(w.length);
    t.step({ title: "Setup", line: 2, array: p, labels: labelsOf(w), vars: { total: p.at(-1)! }, message: `Lay the weights end to end: index i owns the draws from ${"prefix[i − 1] + 1"} to prefix[i]. Running totals [${p.join(", ")}] mark where each stretch ends. A heavier weight owns a longer stretch, so it's picked more often.` });
    for (const r of rolls) {
      let i = 0;
      while (p[i] < r) { t.op(); i++; }
      t.op();
      picks.push(i);
      t.step({ title: `Draw ${r}`, line: 9, array: p, labels: labelsOf(w), pointers: { i }, tones: { ...Object.fromEntries(Array.from({ length: i }, (_, k) => [k, "discard" as Tone])), [i]: "found" }, vars: { r, picked: i },
        message: `Draw ${r}: walk until a running total reaches it. prefix[${i}] = ${p[i]} ≥ ${r}${i ? ` (prefix[${i - 1}] = ${p[i - 1]} was too small)` : ""}, so pick ${i}. That walk is O(n) per pick.` });
    }
    t.step({ title: "Answer", line: 9, array: p, labels: labelsOf(w), vars: { answer: JSON.stringify(picks) }, done: "found", message: `Picks for these draws: [${picks.join(", ")}].` });
  },
};

const search: Approach<Input> = {
  id: "binary",
  name: "Binary search the running totals",
  code: `${SETUP}function pickIndex()
    r ← random whole number from 1 to total
    lo ← 0, hi ← n - 1
    while lo < hi
        mid ← (lo + hi) div 2
        if prefix[mid] < r
            lo ← mid + 1
        else
            hi ← mid
    return lo
`,
  run({ w, rolls }, t) {
    const p = prefixOf(w), picks: number[] = [];
    t.op(w.length);
    let asked = 0;
    t.step({ title: "Setup", line: 2, array: p, labels: labelsOf(w), vars: { total: p.at(-1)! }, message: `Running totals [${p.join(", ")}]. They only grow, so "the first total that reaches r" can be found by binary search.` });
    for (const r of rolls) {
      let lo = 0, hi = p.length - 1;
      const trail: string[] = [];
      let ask: Ask = {};
      while (lo < hi) {
        t.op();
        const mid = (lo + hi) >> 1;
        if (!("ask" in ask) && asked < 3) { asked++; ask = { ask: { q: `Draw ${r}. prefix[${mid}] = ${p[mid]}. Which side holds the pick?`, options: [`Right of ${mid}`, `${mid} or left`], answer: p[mid] < r ? 0 : 1 } }; }
        trail.push(`prefix[${mid}] = ${p[mid]} ${p[mid] < r ? "<" : "≥"} ${r}`);
        if (p[mid] < r) lo = mid + 1; else hi = mid;
      }
      picks.push(lo);
      t.step({ ...ask, title: `Draw ${r}`, line: 14, array: p, labels: labelsOf(w), pointers: { pick: lo }, tones: { [lo]: "found" }, vars: { r, picked: lo },
        message: `Draw ${r}: ${trail.length ? trail.join("; ") + ". " : ""}The first total reaching ${r} is prefix[${lo}] = ${p[lo]}: pick ${lo}. O(log n) per pick.` });
    }
    t.step({ title: "Answer", line: 14, array: p, labels: labelsOf(w), vars: { answer: JSON.stringify(picks) }, done: "found", message: `Picks for these draws: [${picks.join(", ")}].` });
  },
};

export const approaches = { scan: walk, binary: search };

export const growth = measureGrowth(
  [{ approach: walk, slot: 1 }, { approach: search, slot: 2 }],
  (n) => ({ w: Array.from({ length: n }, () => 1), rolls: [n, n - 1, n - 2] }),
  [16, 32, 64, 128, 256],
);
