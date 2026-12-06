import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[] };

export const example: Input = { arr: [8, 3, 12, 5, 10] };

export const fields: InputField[] = [{ key: "arr", label: "arr (all different)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.arr.length < 2) return { error: "Give at least two numbers." };
  if (new Set(raw.arr).size !== raw.arr.length) return { error: "The numbers must all be different." };
  if (raw.arr.length > 9) return { error: "Use at most 9 numbers so the steps stay short." };
  return { input: raw };
}

const fmt = (ps: number[][]) => `[${ps.map((p) => `[${p.join(", ")}]`).join(", ")}]`;

const allPairs: Approach<Input> = {
  id: "pairs",
  name: "Check every pair",
  code: `function minimumAbsDifference(arr)
    best ← infinity
    pairs ← empty list
    for i ← 0 to length(arr) - 1
        for j ← i + 1 to length(arr) - 1
            d ← |arr[i] - arr[j]|
            if d < best
                best ← d
                pairs ← [(min, max of the two)]
            else if d = best
                pairs.push((min, max of the two))
    sort pairs
    return pairs
`,
  run({ arr }, t) {
    const n = arr.length;
    let best = Infinity, pairs: number[][] = [];
    t.step({ title: "Start", line: 3, array: [...arr], vars: { best: "∞" }, message: "Compare every pair of numbers and keep the pairs with the smallest difference." });
    for (let i = 0; i < n; i++) {
      let line = 6;
      for (let j = i + 1; j < n; j++) {
        t.op();
        const d = Math.abs(arr[i] - arr[j]);
        const p = [Math.min(arr[i], arr[j]), Math.max(arr[i], arr[j])];
        if (d < best) { best = d; pairs = [p]; line = 9; } else if (d === best) { pairs.push(p); line = 11; }
      }
      if (i < n - 1) t.step({ title: `From ${arr[i]}`, line, array: [...arr], pointers: { i }, tones: { [i]: "active", ...Object.fromEntries(arr.slice(i + 1).map((_, k) => [i + 1 + k, "compare" as Tone])) }, vars: { best, found: pairs.length },
        message: `Compare ${arr[i]} with the ${n - 1 - i} number${n - 1 - i === 1 ? "" : "s"} after it. Smallest difference so far: ${best}, from ${fmt(pairs)}.` });
    }
    pairs.sort((p, q) => p[0] - q[0]);
    t.op(pairs.length);
    t.step({ title: "Answer", line: 13, array: [...arr], vars: { answer: JSON.stringify(pairs) }, done: "found", message: `${fmt(pairs)}. That took n(n − 1)/2 = ${(n * (n - 1)) / 2} comparisons.` });
  },
};

const sortNeighbours: Approach<Input> = {
  id: "sort",
  name: "Sort, then compare neighbours",
  code: `function minimumAbsDifference(arr)
    sort arr
    best ← infinity
    for i ← 1 to length(arr) - 1
        best ← min(best, arr[i] - arr[i - 1])
    pairs ← empty list
    for i ← 1 to length(arr) - 1
        if arr[i] - arr[i - 1] = best
            pairs.push((arr[i - 1], arr[i]))
    return pairs
`,
  run({ arr }, t) {
    const a = [...arr].sort((p, q) => p - q), n = a.length;
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    t.step({ title: "Sort", line: 2, array: [...a], vars: {}, message: `Sorted: [${a.join(", ")}]. The closest partner of any number is now its neighbour, so only n − 1 pairs can be the closest.` });
    let best = Infinity;
    for (let i = 1; i < n; i++) {
      t.op();
      const d = a[i] - a[i - 1], before = best;
      best = Math.min(best, d);
      t.step({ ask: i <= 2 ? { q: `Neighbours ${a[i - 1]} and ${a[i]}; the best so far is ${before === Infinity ? "∞" : before}. What's the best now?`, options: [String(Math.min(before, d)), String(d + 1), before === Infinity ? "∞" : String(Math.max(before, d))].filter((o, k, q) => q.indexOf(o) === k), answer: 0 } : undefined,
        title: `Gap ${a[i - 1]}–${a[i]}`, line: 5, array: [...a], pointers: { i }, tones: { [i - 1]: "compare", [i]: "compare" }, badge: { at: i, text: `${d}` }, vars: { best },
        message: `${a[i]} − ${a[i - 1]} = ${d}.${d < before ? ` New smallest gap: ${best}.` : ` The smallest stays ${best}.`}` });
    }
    const pairs: number[][] = [];
    const tones: Record<number, Tone> = {};
    for (let i = 1; i < n; i++) { t.op(); if (a[i] - a[i - 1] === best) { pairs.push([a[i - 1], a[i]]); tones[i - 1] = tones[i] = "found"; } }
    t.step({ title: "Collect", line: 9, array: [...a], tones, vars: { best }, message: `Second pass: keep every neighbour pair with gap ${best}: ${fmt(pairs)}. They come out in order already.` });
    t.step({ title: "Answer", line: 10, array: [...a], tones, vars: { answer: JSON.stringify(pairs) }, done: "found", message: `${fmt(pairs)}, in O(n log n), almost all of it the sort.` });
  },
};

export const approaches = { pairs: allPairs, sort: sortNeighbours };

export const growth = measureGrowth(
  [{ approach: allPairs, slot: 1 }, { approach: sortNeighbours, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => (i * 7919) % 10007) }),
  [8, 16, 32, 64, 128],
);
