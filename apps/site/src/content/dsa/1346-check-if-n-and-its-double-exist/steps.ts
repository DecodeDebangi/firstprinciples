import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[] };

export const example: Input = { arr: [6, 5, 11, 3, 8] };

export const fields: InputField[] = [{ key: "arr", label: "arr", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.arr.length < 2) return { error: "Give at least 2 numbers." };
  if (raw.arr.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  return { input: raw };
}

const allPairs: Approach<Input> = {
  id: "pairs",
  name: "Check every pair",
  code: `function checkIfExist(arr)
    for each i ≠ j
        if arr[i] = 2 * arr[j]
            return true
    return false
`,
  run({ arr }, t) {
    const n = arr.length;
    t.step({ title: "Start", line: 2, array: arr, vars: {}, message: "Look for two different positions where one number is exactly twice the other." });
    for (let i = 0; i < n; i++) {
      let hit = -1;
      for (let j = 0; j < n; j++) { if (j === i) continue; t.op(); if (arr[i] === 2 * arr[j]) { hit = j; break; } }
      if (hit >= 0) { t.step({ title: `Found ${arr[i]}`, line: 4, array: arr, pointers: { i, j: hit }, tones: { [i]: "found", [hit]: "found" }, vars: { answer: true }, done: "found", message: `${arr[i]} = 2 × ${arr[hit]}: true.` }); return; }
      t.step({ title: `Try ${arr[i]}`, line: 3, array: arr, pointers: { i }, tones: { [i]: "miss" }, vars: { half: arr[i] / 2 }, message: `No other number is half of ${arr[i]}.` });
    }
    t.step({ title: "Answer", line: 5, array: arr, vars: { answer: false }, done: "notfound", message: "false, after checking every pair: O(n²)." });
  },
};

const withSet: Approach<Input> = {
  id: "set",
  name: "Set of numbers seen so far",
  code: `function checkIfExist(arr)
    seen ← empty set
    for each x in arr
        if 2 * x in seen
            return true
        if x is even and x / 2 in seen
            return true
        add x to seen
    return false
`,
  run({ arr }, t) {
    const seen = new Set<number>();
    let asked = 0;
    const done: Record<number, Tone> = {};
    const panel = (hl?: number) => ({ title: "seen", entries: [...seen].map((v) => [String(v), "✓"] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: arr, map: panel(), vars: {}, message: "For each number x, ask the set: have I already seen its double or its half? That covers the pair whichever one comes first." });
    for (let i = 0; i < arr.length; i++) {
      t.op();
      const x = arr[i];
      const dbl = seen.has(2 * x), half = x % 2 === 0 && seen.has(x / 2);
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (asked < 3 && seen.size) { asked++; ask = { ask: { q: `x = ${x}, seen = {${[...seen].join(", ")}}. Is its double or half there?`, options: ["Yes: return true", "No: add x"], answer: dbl || half ? 0 : 1 } }; }
      if (dbl || half) { t.step({ ...ask, title: `Match ${x}`, line: dbl ? 5 : 7, array: arr, pointers: { i }, tones: { ...done, [i]: "found" }, map: panel(dbl ? 2 * x : x / 2), vars: { x, answer: true }, done: "found", message: `${dbl ? `${2 * x}, the double of ${x},` : `${x / 2}, half of ${x},`} was seen earlier: true. O(n).` }); return; }
      seen.add(x); done[i] = "settled";
      t.step({ ...ask, title: `Add ${x}`, line: 8, array: arr, pointers: { i }, tones: { ...done, [i]: "active" }, map: panel(x), vars: { x }, message: `Neither ${2 * x}${x % 2 === 0 ? ` nor ${x / 2}` : ""} is in the set${x % 2 ? ` (${x} is odd, so it has no whole half)` : ""}. Add ${x}.` });
    }
    t.step({ title: "Answer", line: 9, array: arr, tones: done, map: panel(), vars: { answer: false }, done: "notfound", message: "false: no number met its double. One pass: O(n)." });
  },
};

export const approaches = { pairs: allPairs, set: withSet };

export const growth = measureGrowth(
  [{ approach: allPairs, slot: 1 }, { approach: withSet, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => 2 * i + 1) }),
  [8, 16, 32, 64, 128],
);
