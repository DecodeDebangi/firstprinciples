import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[] };

export const example: Input = { arr: [17, 18, 5, 4, 6, 1] };

export const fields: InputField[] = [{ key: "arr", label: "arr", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.arr.length === 0) return { error: "Give at least one number." };
  return { input: raw };
}

const show = (a: number[]) => `[${a.join(", ")}]`;

const scanRight: Approach<Input> = {
  id: "scan",
  name: "Scan the right side for each",
  code: `function replaceElements(arr)
    n ← length(arr)
    out ← array of n, all -1
    for i ← 0 to n - 2
        best ← arr[i + 1]
        for j ← i + 2 to n - 1
            best ← max(best, arr[j])
        out[i] ← best
    return out
`,
  run({ arr }, t) {
    const n = arr.length;
    const out = Array(n).fill(-1);
    t.step({ title: "Start", line: 3, array: [...arr], labels: arr.map((_, k) => `out ${k === n - 1 ? -1 : "?"}`), vars: { n }, message: "For each position, look at everything to its right and keep the largest. The last position has nothing to its right, so it gets -1." });
    for (let i = 0; i < n - 1; i++) {
      let best = arr[i + 1], at = i + 1;
      t.op();
      for (let j = i + 2; j < n; j++) { t.op(); if (arr[j] > best) { best = arr[j]; at = j; } }
      out[i] = best;
      const tones: Record<number, Tone> = { [i]: "active", [at]: "found" };
      for (let j = i + 1; j < n; j++) if (j !== at) tones[j] = "compare";
      t.step({ title: `Fill ${i}`, line: 8, array: [...arr], labels: arr.map((_, k) => `out ${k <= i || k === n - 1 ? out[k] : "?"}`), pointers: { i }, tones, range: [i + 1, n - 1], vars: { i, best },
        message: `Right of index ${i}: the biggest of ${show(arr.slice(i + 1))} is ${best}. That's ${n - 1 - i} look${n - 1 - i > 1 ? "s" : ""}, most of them repeated from the last position.` });
    }
    t.step({ title: "Answer", line: 9, array: [...out], tones: { [n - 1]: "settled" }, vars: { answer: JSON.stringify(out) }, done: "found", message: `${show(out)}. Each position re-scanned its whole right side: O(n²).` });
  },
};

const fromRight: Approach<Input> = {
  id: "right",
  name: "Walk from the right, carry the max",
  code: `function replaceElements(arr)
    best ← -1  // biggest seen to the right
    for i ← length(arr) - 1 down to 0
        x ← arr[i]
        arr[i] ← best
        best ← max(best, x)
    return arr
`,
  run({ arr }, t) {
    const a = [...arr];
    const n = a.length;
    let best = -1;
    t.step({ title: "Start", line: 2, array: [...a], vars: { best }, message: "Walk from the right end. best is the largest number to the right of the current position; nothing is to the right of the last one, so it starts at -1." });
    for (let i = n - 1; i >= 0; i--) {
      t.op();
      const x = a[i];
      const ask = { q: `best = ${best} and arr[${i}] = ${x}. What is best after this position?`, options: [String(Math.max(best, x)), String(Math.min(best, x)), String(x + best)].filter((o, k, arr2) => arr2.indexOf(o) === k), answer: 0 };
      a[i] = best;
      const prev = best;
      best = Math.max(best, x);
      const tones: Record<number, Tone> = {};
      for (let k = i + 1; k < n; k++) tones[k] = "settled";
      tones[i] = "found";
      t.step({ ask, title: `Fill ${i}`, line: 6, array: [...a], pointers: { i }, tones, badge: { at: i, text: `was ${x}` }, vars: { x, best },
        message: `Write best (${prev}) into position ${i}. Then ${x} joins the right side: best is ${x > prev ? `now ${best}` : `still ${best}`}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...a], tones: Object.fromEntries(a.map((_, k) => [k, "settled" as Tone])), vars: { answer: JSON.stringify(a) }, done: "found", message: `${show(a)}, in one pass from the right.` });
  },
};

export const approaches = { scan: scanRight, right: fromRight };

export const growth = measureGrowth(
  [{ approach: scanRight, slot: 1 }, { approach: fromRight, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 96, 128],
);
