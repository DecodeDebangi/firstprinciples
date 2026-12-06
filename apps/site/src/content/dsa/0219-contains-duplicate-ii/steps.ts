import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [5, 2, 8, 3, 2, 3], k: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "most steps apart k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (!Number.isInteger(raw.k) || raw.k < 0) return { error: "k must be a whole number, 0 or more." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const brute: Approach<Input> = {
  id: "brute",
  name: "Look back k places",
  code: `function containsNearbyDuplicate(nums, k)
    for j ← 0 to n - 1
        for i ← max(0, j - k) to j - 1
            if nums[i] = nums[j]
                return true
    return false
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k }, message: `Is there a value that appears twice at most ${k} places apart? For each number, look back at the ${k} before it.` });
    for (let j = 0; j < n; j++) {
      const lo = Math.max(0, j - k);
      let hit = -1;
      for (let i = lo; i < j; i++) { t.op(); if (nums[i] === nums[j]) { hit = i; break; } }
      const tones: Record<number, Tone> = { [j]: hit >= 0 ? "found" : "active" };
      for (let i = lo; i < j; i++) tones[i] = i === hit ? "found" : "compare";
      let ask: Ask = {};
      if (asked < 2 && j > 0) { asked++; ask = { ask: { q: `Does ${nums[j]} appear among [${nums.slice(lo, j).join(", ")}]?`, options: ["Yes", "No"], answer: hit >= 0 ? 0 : 1 } }; }
      if (hit >= 0) {
        t.step({ ...ask, title: `j = ${j}: match`, line: 5, array: [...nums], tones, pointers: { i: hit, j }, range: [lo, j], vars: { j, answer: true }, done: "found", message: `${nums[j]} also sits at ${hit}, ${j - hit} place${j - hit > 1 ? "s" : ""} back: true.` });
        return;
      }
      t.step({ ...ask, title: `j = ${j}`, line: 3, array: [...nums], tones, pointers: { j }, range: [lo, j], vars: { j }, message: j === lo ? `Nothing before ${nums[j]} to check.` : `${nums[j]} isn't among the ${j - lo} before it.` });
    }
    t.step({ title: "Answer", line: 6, array: [...nums], vars: { answer: false }, done: "notfound", message: `No close repeat: false. Up to k checks per number: O(n·k).` });
  },
};

const windowSet: Approach<Input> = {
  id: "window",
  name: "A set of the last k numbers",
  code: `function containsNearbyDuplicate(nums, k)
    window ← empty set
    for j ← 0 to n - 1
        if nums[j] in window
            return true
        window.add(nums[j])
        if size of window > k
            window.remove(nums[j - k])
    return false
`,
  run({ nums, k }, t) {
    const n = nums.length, win = new Set<number>();
    let asked = 0;
    const map = (hl?: number) => ({ title: `window (last ${k} numbers)`, entries: [...win].map((v) => [String(v), "in window"] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k }, map: map(), message: `Keep the last ${k} numbers in a set. A repeat inside the set is close enough; anything older has already left.` });
    for (let j = 0; j < n; j++) {
      t.op();
      const lo = Math.max(0, j - k);
      const hit = win.has(nums[j]);
      let ask: Ask = {};
      if (asked < 3 && j > 0) { asked++; ask = { ask: { q: `Is ${nums[j]} in the window {${[...win].join(", ")}}?`, options: ["Yes: true", "No: add it"], answer: hit ? 0 : 1 } }; }
      const tones: Record<number, Tone> = { [j]: hit ? "found" : "active" };
      if (hit) {
        const i = nums.lastIndexOf(nums[j], j - 1);
        tones[i] = "found";
        t.step({ ...ask, title: `${nums[j]}: in window`, line: 5, array: [...nums], tones, range: [lo, j], pointers: { j }, map: map(nums[j]), vars: { j, answer: true }, done: "found", message: `${nums[j]} is already in the window (at ${i}): true.` });
        return;
      }
      win.add(nums[j]);
      let out: number | null = null;
      if (win.size > k) { out = nums[j - k]; win.delete(out); t.op(); tones[j - k] = "discard"; }
      t.step({ ...ask, title: `Add ${nums[j]}`, line: out === null ? 6 : 8, array: [...nums], tones, range: [Math.min(j, Math.max(0, j - k + 1)), j], pointers: { j }, map: map(nums[j]), vars: { j },
        message: `${nums[j]} is new: add it.${out === null ? "" : ` The window holds k + 1 now, so drop ${out}, which is ${k} places back.`}` });
    }
    t.step({ title: "Answer", line: 9, array: [...nums], map: map(), vars: { answer: false }, done: "notfound", message: `No close repeat: false. One set check per number: O(n) time, O(k) space.` });
  },
};

export const approaches = { brute, window: windowSet };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: windowSet, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i), k: Math.floor(n / 2) }),
  [8, 16, 32, 64],
);
