import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** flowers flat: start0, end0, ... (both days included). */
export type Input = { flowers: number[]; people: number[] };

export const example: Input = { flowers: [1, 5, 3, 8, 6, 9, 4, 4], people: [2, 4, 6, 10] };

export const fields: InputField[] = [
  { key: "flowers", label: "flowers (start, end pairs)", kind: "numbers" },
  { key: "people", label: "arrival days", kind: "numbers" },
];

type Iv = [number, number];
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as Iv);
const txt = ([a, b]: Iv) => `${a}–${b}`;

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.flowers;
  if (!v.length || v.length % 2) return { error: "Give the flowers as start, end pairs." };
  if (v.length > 16) return { error: "Use at most 8 flowers." };
  if (pairsOf(v).some(([a, b]) => a > b)) return { error: "Each flower's start must be at most its end." };
  if (!raw.people.length || raw.people.length > 6) return { error: "Give 1 to 6 arrival days." };
  return { input: raw };
}

/** How many sorted values are ≤ x (or < x when strict), by binary search. */
const countUpTo = (a: number[], x: number, strict: boolean, op: () => void) => { let lo = 0, hi = a.length; while (lo < hi) { op(); const mid = (lo + hi) >> 1; if (strict ? a[mid] < x : a[mid] <= x) lo = mid + 1; else hi = mid; } return lo; };

const each: Approach<Input> = {
  id: "scan",
  name: "Check every flower for every person",
  code: `function fullBloomFlowers(flowers, people)
    for each day t in people
        ans ← number of flowers with start ≤ t ≤ end
    return the answers
`,
  run({ flowers, people }, t) {
    const fs = pairsOf(flowers), cells = fs.map(txt), ans: number[] = [];
    t.step({ title: "Start", line: 2, array: cells, vars: {}, message: "Each person arrives on a day and counts the flowers in bloom, ends included. Check every flower for every person." });
    for (const d of people) {
      const tones: Record<number, Tone> = {};
      let c = 0;
      fs.forEach(([a, b], i) => { t.op(); const on = a <= d && d <= b; if (on) c++; tones[i] = on ? "found" : "discard"; });
      ans.push(c);
      t.step({ title: `Day ${d}`, line: 3, array: cells, tones, vars: { day: d, blooming: c }, message: `On day ${d}, ${c} flower${c === 1 ? " is" : "s are"} in bloom.` });
    }
    t.step({ title: "Answer", line: 4, array: cells, vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}], after ${fs.length} × ${people.length} checks: O(n·m).` });
  },
};

const sortedEnds: Approach<Input> = {
  id: "binary",
  name: "Count started minus finished, by binary search",
  code: `function fullBloomFlowers(flowers, people)
    starts ← sorted starts, ends ← sorted ends
    for each day t in people
        started ← how many starts ≤ t
        finished ← how many ends < t
        ans ← started - finished
    return the answers
`,
  run({ flowers, people }, t) {
    const fs = pairsOf(flowers);
    const starts = fs.map((f) => f[0]).sort((a, b) => a - b), ends = fs.map((f) => f[1]).sort((a, b) => a - b);
    t.op(Math.ceil(2 * fs.length * Math.log2(Math.max(2, fs.length))));
    const ans: number[] = [];
    let asked = 0;
    const grid = (s: number, e: number) => ({ title: "sorted", rows: [starts, ends], rowLabels: ["starts", "ends"], tones: { ...Object.fromEntries(starts.map((_, i) => [`0,${i}`, (i < s ? "found" : "discard") as Tone])), ...Object.fromEntries(ends.map((_, i) => [`1,${i}`, (i < e ? "miss" : "discard") as Tone])) } });
    t.step({ title: "Sort", line: 2, array: people, labels: people.map(() => "day"), grid: grid(0, 0), vars: {}, message: "Flowers in bloom on day t = flowers that have started by t, minus those that already ended before t. Sort the starts and the ends separately; each count is then a binary search." });
    people.forEach((d, i) => {
      const s = countUpTo(starts, d, false, () => t.op()), e = countUpTo(ends, d, true, () => t.op());
      ans.push(s - e);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3) { asked++; const right = String(s - e); const opts = [...new Set([right, String(s), String(s - e + 1), String(Math.max(0, s - e - 1))])].slice(0, 3); const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Day ${d}: ${s} flower${s === 1 ? " has" : "s have"} started and ${e} ended before it. How many bloom?`, options: ord, answer: ord.indexOf(right) } }; }
      t.step({ ...ask, title: `Day ${d}`, line: 6, array: people, labels: people.map(() => "day"), pointers: { i }, tones: { [i]: "found" }, grid: grid(s, e), vars: { started: s, finished: e, blooming: s - e },
        message: `Starts ≤ ${d}: ${s}. Ends < ${d}: ${e}. So ${s} − ${e} = ${s - e} in bloom.` });
    });
    t.step({ title: "Answer", line: 7, array: people, labels: people.map(() => "day"), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Sorting costs O(n log n), then two O(log n) searches per person.` });
  },
};

export const approaches = { scan: each, binary: sortedEnds };

export const growth = measureGrowth(
  [{ approach: each, slot: 1 }, { approach: sortedEnds, slot: 2 }],
  (n) => ({ flowers: Array.from({ length: n }, (_, i) => [i, i + 3]).flat(), people: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64, 128],
);
