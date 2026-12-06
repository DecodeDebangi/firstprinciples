import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[]; k: number; threshold: number };
export const example: Input = { arr: [3, 1, 4, 6, 2, 5, 1, 7], k: 3, threshold: 4 };
export const fields: InputField[] = [
  { key: "arr", label: "arr", kind: "numbers" },
  { key: "k", label: "window length k", kind: "number" },
  { key: "threshold", label: "threshold", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.arr.length) return { error: "Give at least one number." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.arr.length) return { error: `k must be between 1 and ${raw.arr.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Add up every window",
  code: `function numOfSubarrays(arr, k, threshold)
    count ← 0
    for i ← 0 to n - k
        sum ← 0
        for j ← i to i + k - 1
            sum += arr[j]
        if sum ≥ k × threshold
            count += 1
    return count
`,
  run({ arr, k, threshold }, t) {
    const n = arr.length, need = k * threshold;
    let count = 0;
    t.step({ title: "Start", line: 2, array: [...arr], vars: { need }, message: `An average of at least ${threshold} over ${k} numbers means a sum of at least ${k} × ${threshold} = ${need}. Add up each window from scratch.` });
    for (let i = 0; i + k <= n; i++) {
      let sum = 0;
      for (let j = i; j < i + k; j++) { t.op(); sum += arr[j]; }
      const ok = sum >= need;
      if (ok) count++;
      t.step({ title: `Window ${i}`, line: ok ? 8 : 7, array: [...arr], range: [i, i + k - 1], tones: span(i, i + k - 1, ok ? "found" : "compare"), pointers: { i }, vars: { sum, need, count }, badge: { at: i + k - 1, text: `${sum} ${ok ? "≥" : "<"} ${need}` },
        message: `${arr.slice(i, i + k).join(" + ")} = ${sum}, ${ok ? `at least ${need}: count it` : `below ${need}`}. count = ${count}.` });
    }
    t.step({ title: "Answer", line: 9, array: [...arr], vars: { answer: count }, done: "found", message: `${count} windows. Each window re-adds k numbers: O(n·k).` });
  },
};

const slide: Approach<Input> = {
  id: "window",
  name: "Slide a running sum",
  code: `function numOfSubarrays(arr, k, threshold)
    sum ← arr[0] + … + arr[k - 1]
    count ← 1 if sum ≥ k × threshold, else 0
    for right ← k to n - 1
        sum += arr[right] - arr[right - k]
        if sum ≥ k × threshold
            count += 1
    return count
`,
  run({ arr, k, threshold }, t) {
    const n = arr.length, need = k * threshold;
    let sum = 0, asked = 0;
    for (let j = 0; j < k; j++) { t.op(); sum += arr[j]; }
    let count = sum >= need ? 1 : 0;
    t.step({ title: "First window", line: 3, array: [...arr], range: [0, k - 1], tones: span(0, k - 1, count ? "found" : "compare"), vars: { sum, need, count }, badge: { at: k - 1, text: `${sum} ${count ? "≥" : "<"} ${need}` },
      message: `Compare sums with k × threshold = ${need}. The first window sums to ${sum}${count ? ": count it" : ", too small"}. After this, each move adds one number and drops one.` });
    for (let right = k; right < n; right++) {
      t.op();
      const prev = sum;
      sum += arr[right] - arr[right - k];
      const ok = sum >= need;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Sum ${prev}. Add ${arr[right]}, drop ${arr[right - k]}. At least ${need}?`, options: ["Yes", "No"], answer: ok ? 0 : 1 } }; }
      if (ok) count++;
      const lo = right - k + 1;
      t.step({ ...ask, title: `Slide to ${lo}`, line: ok ? 7 : 6, array: [...arr], range: [lo, right], tones: { ...span(lo, right, ok ? "found" : "compare"), [right - k]: "discard" }, pointers: { right }, vars: { sum, need, count }, badge: { at: right, text: `${sum} ${ok ? "≥" : "<"} ${need}` },
        message: `${prev} + ${arr[right]} - ${arr[right - k]} = ${sum}${ok ? `, at least ${need}: count it` : `, below ${need}`}. count = ${count}.` });
    }
    t.step({ title: "Answer", line: 8, array: [...arr], vars: { answer: count }, done: "found", message: `${count} windows. Two operations per move: O(n).` });
  },
};

export const approaches = { brute, window: slide };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: slide, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => i % 7), k: Math.floor(n / 2), threshold: 3 }),
  [8, 16, 32, 64],
);
