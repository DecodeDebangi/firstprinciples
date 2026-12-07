import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[]; k: number };

export const example: Input = { arr: [7, 3, 7, 9, 3, 7, 4, 9], k: 3 };

export const fields: InputField[] = [
  { key: "arr", label: "arr", kind: "numbers" },
  { key: "k", label: "removals k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.arr.length) return { error: "Give at least one number." };
  if (raw.arr.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  if (!Number.isInteger(raw.k) || raw.k < 0 || raw.k > raw.arr.length) return { error: `k is a whole number from 0 to ${raw.arr.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

function counted(arr: number[], t: { op: (n?: number) => void }) {
  const count = new Map<number, number>();
  for (const x of arr) { t.op(); count.set(x, (count.get(x) ?? 0) + 1); }
  return count;
}

const sorted: Approach<Input> = {
  id: "sorted",
  name: "Sort the counts",
  code: `function findLeastNumOfUniqueInts(arr, k)
    count ← map of value → how many times
    sizes ← the counts, sorted small to large
    left ← length(sizes)
    for each c in sizes
        if c > k
            break
        k -= c
        left -= 1
    return left
`,
  run({ arr, k: k0 }, t) {
    const count = counted(arr, t);
    const groups = [...count.entries()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    t.op(Math.ceil(groups.length * Math.log2(groups.length + 1)));
    let k = k0, left = groups.length, asked = 0;
    const gone = new Set<number>();
    const arrT = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(arr.map((x, i) => [i, (gone.has(x) ? "discard" : "visited") as Tone]).filter(([, tn]) => tn === "discard")), ...extra });
    const panel = (hl: Record<string, Tone> = {}) => ({ title: "counts, smallest first", rows: [groups.map(([, c]) => c)], colLabels: groups.map(([v]) => v), tones: { ...Object.fromEntries(groups.map(([v], j) => [`0,${j}`, (gone.has(v) ? "discard" : "visited") as Tone]).filter(([, tn]) => tn === "discard")), ...hl } });
    t.step({ title: "Count and sort", line: 3, array: arr, grid: panel(), vars: { k, left },
      message: `${groups.length} different values. To get rid of a value you must remove every copy, so the cheapest values to drop are the rarest. Counts, smallest first: ${groups.map(([v, c]) => `${v} ×${c}`).join(", ")}.` });
    for (let j = 0; j < groups.length; j++) {
      t.op();
      const [v, c] = groups[j];
      const fits = c <= k;
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = asked % 2 ? ["Yes: drop it", "No: stop here"] : ["No: stop here", "Yes: drop it"]; ask = { ask: { q: `${k} removal${k === 1 ? "" : "s"} left. The next value, ${v}, appears ${c} time${c === 1 ? "" : "s"}. Can you drop it?`, options: opts, answer: opts.indexOf(fits ? "Yes: drop it" : "No: stop here") } }; }
      if (!fits) {
        t.step({ ...ask, title: `${v} ×${c}: too many`, line: 7, array: arr, tones: arrT(Object.fromEntries(arr.map((x, i) => [i, x === v ? "miss" : null]).filter(([, tn]) => tn))), grid: panel({ [`0,${j}`]: "miss" }), vars: { k, left },
          message: `${v} appears ${c} times but only ${k} removal${k === 1 ? "" : "s"} remain${k === 1 ? "s" : ""}. Every value after it appears at least as often, so stop.` });
        break;
      }
      const kb = k;
      k -= c; left--; gone.add(v);
      t.step({ ...ask, title: `Drop ${v} ×${c}`, key: true, line: 9, array: arr, tones: arrT(Object.fromEntries(arr.map((x, i) => [i, x === v ? "found" : null]).filter(([, tn]) => tn))), grid: panel({ [`0,${j}`]: "found" }), vars: { k, left },
        message: `${v} appears ${c} time${c === 1 ? "" : "s"}, and ${kb} removal${kb === 1 ? "" : "s"} remain${kb === 1 ? "s" : ""}: remove ${c === 1 ? "it" : "them all"}. ${kb} - ${c} = ${k} left, and ${left} different value${left === 1 ? "" : "s"} remain${left === 1 ? "s" : ""}.` });
    }
    t.step({ title: `Answer ${left}`, line: 10, array: arr, tones: arrT(), grid: panel(), vars: { answer: left }, done: "found",
      message: `${left} different value${left === 1 ? "" : "s"} left. Counting is O(n); sorting the counts is O(n log n).` });
  },
};

const buckets: Approach<Input> = {
  id: "buckets",
  name: "Buckets by count",
  code: `function findLeastNumOfUniqueInts(arr, k)
    count ← map of value → how many times
    n ← length(arr)
    many ← array of n + 1, all 0
    for each c in count's values
        many[c] += 1  // values seen c times
    left ← size of count
    for c ← 1 to n
        take ← min(many[c], floor(k / c))
        k -= take × c
        left -= take
        if take < many[c]
            break  // can't afford any bigger group
    return left
`,
  run({ arr, k: k0 }, t) {
    const count = counted(arr, t);
    const n = arr.length;
    const many = Array(n + 1).fill(0);
    for (const c of count.values()) { t.op(); many[c]++; }
    let k = k0, left = count.size, asked = 0;
    const tones: Record<string, Tone> = {};
    const panel = (hl: Record<string, Tone> = {}) => ({ title: "many[c]: values seen c times", rows: [many.slice(1)], colLabels: many.slice(1).map((_, i) => i + 1), tones: { ...tones, ...hl } });
    t.step({ title: "Count the counts", line: 6, array: arr, grid: panel(), vars: { k, left },
      message: `Counts: ${[...count.entries()].map(([v, c]) => `${v} ×${c}`).join(", ")}. No count can exceed n = ${n}, so instead of sorting, tally how many values have each count: no sort needed.` });
    for (let c = 1; c <= n; c++) {
      t.op();
      if (!many[c]) continue;
      const take = Math.min(many[c], Math.floor(k / c));
      const kb = k;
      let ask: Ask = {};
      if (asked < 2) { asked++; const o = [`${take}`, `${many[c]}`, `${take === 0 ? 1 : 0}`].filter((x, i, a) => a.indexOf(x) === i); const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `${many[c]} value${many[c] === 1 ? "" : "s"} appear${many[c] === 1 ? "s" : ""} ${c} time${c === 1 ? "" : "s"}, and ${k} removal${k === 1 ? "" : "s"} remain. How many of them can you drop?`, options: opts, answer: opts.indexOf(`${take}`) } }; }
      k -= take * c; left -= take;
      const stop = take < many[c];
      tones[`0,${c - 1}`] = take ? "settled" : "discard";
      t.step({ ...ask, title: `Count ${c}: drop ${take}`, key: true, line: stop ? 13 : 11, array: arr, grid: panel({ [`0,${c - 1}`]: take ? "found" : "miss" }), vars: { c, take, k, left },
        message: `${many[c]} value${many[c] === 1 ? "" : "s"} appear${many[c] === 1 ? "s" : ""} ${c} time${c === 1 ? "" : "s"}. With ${kb} removal${kb === 1 ? "" : "s"}, drop min(${many[c]}, ${kb} / ${c}) = ${take}, using ${take * c}. ${left} left.${stop ? " Not all of this group could go, so no bigger group can: stop." : ""}` });
      if (stop) break;
    }
    t.step({ title: `Answer ${left}`, line: 14, array: arr, grid: panel(), vars: { answer: left }, done: "found",
      message: `${left} different value${left === 1 ? "" : "s"} left. Counting, tallying and the walk over c are each O(n): O(n) in all.` });
  },
};

export const approaches = { sorted, buckets };

export const growth = measureGrowth(
  [{ approach: sorted, slot: 1 }, { approach: buckets, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => i), k: Math.floor(n / 2) }),
  [8, 16, 32, 64, 128, 256],
);
