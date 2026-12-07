import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** The numbers added, in order; getIntervals is asked after each one. */
export type Input = { stream: number[] };
export const example: Input = { stream: [4, 1, 9, 2, 8, 3, 4, 6] };
export const fields: InputField[] = [{ key: "stream", label: "numbers added, in order", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.stream.length || raw.stream.length > 10) return { error: "Add 1 to 10 numbers." };
  if (raw.stream.some((x) => !Number.isInteger(x) || x < 0 || x > 14)) return { error: "Use whole numbers from 0 to 14 so the number line fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const iv = (xs: [number, number][]) => xs.map(([a, b]) => `[${a}, ${b}]`).join(" ");
const line = (stream: number[]) => Array.from({ length: Math.max(...stream) + 1 }, (_, i) => i);
const lineTones = (L: number[], ivs: [number, number][], v?: number) => {
  const o: Record<number, Tone> = {};
  L.forEach((x) => (o[x] = "discard"));
  ivs.forEach(([a, b], k) => { for (let x = a; x <= b; x++) o[x] = k % 2 ? "side-b" : "side-a"; });
  if (v !== undefined) o[v] = "found";
  return o;
};

const sorted: Approach<Input> = {
  id: "sorted",
  name: "Sorted list, scan each time",
  code: `class SummaryRanges
    values ← empty sorted list
    function addNum(v)
        insert v into values, keeping it sorted
    function getIntervals()
        result ← []
        for each x in values
            if result not empty and x = last end + 1
                extend the last interval to x
            else if result empty or x > last end
                result.push([x, x])
        return result
`,
  run({ stream }, t) {
    const L = line(stream), values: number[] = [];
    let ivs: [number, number][] = [];
    t.step({ title: "Start", line: 2, array: L, tones: lineTones(L, []), vars: { intervals: "none" }, message: `Keep every number seen in a sorted list. Each time the intervals are asked for, walk the list and group runs of consecutive numbers.` });
    stream.forEach((v) => {
      let i = 0;
      while (i < values.length && values[i] < v) { t.op(); i++; }
      const dup = values[i] === v;
      if (!dup) values.splice(i, 0, v);
      ivs = [];
      for (const x of values) { t.op(); const last = ivs[ivs.length - 1]; if (last && x === last[1] + 1) last[1] = x; else if (!last || x > last[1]) ivs.push([x, x]); }
      t.step({ title: `Add ${v}`, line: 11, array: L, tones: lineTones(L, ivs, v), vars: { intervals: iv(ivs) },
        message: `${dup ? `${v} is already there, so nothing changes. ` : `Insert ${v} at position ${i}. `}Scan all ${values.length} values: ${iv(ivs)}.` });
    });
    t.step({ title: "Answer", line: 12, array: L, tones: lineTones(L, ivs), vars: { answer: JSON.stringify(ivs) }, done: "found", message: `${iv(ivs)}. Every getIntervals walked all n values, and every insert shifted the list: O(n) each.` });
  },
};

const uf: Approach<Input> = {
  id: "unionFind",
  name: "Union-find with interval ends",
  code: `class SummaryRanges
    parent, lo, hi ← empty maps
    function addNum(v)
        if v in parent
            return  // seen before
        parent[v] ← v, lo[v] ← v, hi[v] ← v
        if v - 1 in parent
            join(v - 1, v)
        if v + 1 in parent
            join(v, v + 1)
    function join(a, b)  // a's run is left of b's
        ra, rb ← find(a), find(b)
        parent[rb] ← ra, hi[ra] ← hi[rb]
    function getIntervals()
        return [lo[r], hi[r]] per root r, sorted
`,
  run({ stream }, t) {
    const L = line(stream);
    const parent = new Map<number, number>(), lo = new Map<number, number>(), hi = new Map<number, number>();
    const find = (x: number): number => { t.op(); const p = parent.get(x)!; if (p === x) return x; const r = find(p); parent.set(x, r); return r; };
    const ivs = (): [number, number][] => [...parent.keys()].filter((x) => parent.get(x) === x).sort((a, b) => a - b).map((r) => [lo.get(r)!, hi.get(r)!]);
    const panel = (hl?: string) => ({ title: "root → its interval", entries: [...parent.keys()].filter((x) => parent.get(x) === x).sort((a, b) => a - b).map((r) => [String(r), `[${lo.get(r)}, ${hi.get(r)}]`] as [string, string]), highlight: hl });
    t.step({ title: "Start", line: 2, array: L, tones: lineTones(L, []), map: panel(), vars: {}, message: `Each run of consecutive numbers is one union-find group, and its root remembers the run's lowest and highest number. A new number only needs to join with its neighbours v − 1 and v + 1.` });
    let asked = 0;
    for (const v of stream) {
      if (parent.has(v)) { t.op(); t.step({ title: `${v} again`, line: 5, array: L, tones: lineTones(L, ivs(), v), map: panel(), vars: { intervals: iv(ivs()) }, message: `${v} was added before: nothing changes.` }); continue; }
      parent.set(v, v); lo.set(v, v); hi.set(v, v);
      const left = parent.has(v - 1), right = parent.has(v + 1);
      let ask: Ask = {};
      if (asked < 3 && (left || right)) { asked++; const right2 = left && right ? "Both sides" : left ? `With ${v - 1}'s run` : `With ${v + 1}'s run`; const opts = [right2, "Neither: a new interval"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${v} is added. Which runs does it join?`, options: o2, answer: o2.indexOf(right2) } }; }
      const join = (a: number, b: number) => { const ra = find(a), rb = find(b); parent.set(rb, ra); hi.set(ra, hi.get(rb)!); };
      if (left) join(v - 1, v);
      if (right) join(v, v + 1);
      const r = find(v);
      t.step({ ...ask, title: `Add ${v}`, line: left || right ? (right ? 10 : 8) : 6, array: L, tones: lineTones(L, ivs(), v), map: panel(String(r)), vars: { intervals: iv(ivs()) },
        message: left || right ? `${[left ? `${v - 1}` : "", right ? `${v + 1}` : ""].filter(Boolean).join(" and ")} ${left && right ? "are" : "is"} already in, so ${v} joins ${left && right ? "both runs into one" : "that run"}: [${lo.get(r)}, ${hi.get(r)}].` : `Neither ${v - 1} nor ${v + 1} is in: ${v} starts its own interval [${v}, ${v}].` });
    }
    const out = ivs();
    t.step({ title: "Answer", line: 15, array: L, tones: lineTones(L, out), map: panel(), vars: { answer: JSON.stringify(out) }, done: "found", message: `${iv(out)}. Each addNum is a couple of near-constant finds; getIntervals sorts only the k roots: O(k log k).` });
  },
};

export const approaches = { sorted, unionFind: uf };

export const growth = measureGrowth(
  [{ approach: sorted, slot: 1 }, { approach: uf, slot: 2 }],
  (n) => ({ stream: Array.from({ length: n }, (_, i) => (i * 7) % n) }),
  [8, 16, 32, 64],
);
