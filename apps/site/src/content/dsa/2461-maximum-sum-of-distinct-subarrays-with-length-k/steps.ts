import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [4, 2, 4, 5, 1, 5, 3], k: 3 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "window length k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.nums.length) return { error: `k must be between 1 and ${raw.nums.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Check every window",
  code: `function maximumSubarraySum(nums, k)
    best ← 0
    for i ← 0 to n - k
        seen ← empty set, sum ← 0
        for j ← i to i + k - 1
            seen.add(nums[j]), sum += nums[j]
        if size of seen = k
            best ← max(best, sum)
    return best
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let best = 0, bi = -1;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { best }, message: `Look at every run of ${k} numbers. It counts only if all ${k} are different; keep the biggest sum.` });
    for (let i = 0; i + k <= n; i++) {
      const seen = new Set<number>();
      let sum = 0;
      for (let j = i; j < i + k; j++) { t.op(); seen.add(nums[j]); sum += nums[j]; }
      const ok = seen.size === k;
      if (ok && sum > best) { best = sum; bi = i; }
      t.step({ title: `Window ${i}`, line: ok ? 8 : 7, array: [...nums], range: [i, i + k - 1], tones: span(i, i + k - 1, ok ? "compare" : "miss"), pointers: { i }, vars: { sum, best },
        message: ok ? `[${nums.slice(i, i + k).join(", ")}] are all different, sum ${sum}. best = ${best}.` : `[${nums.slice(i, i + k).join(", ")}] has a repeat, so it doesn't count.` });
    }
    t.step({ title: "Answer", line: 9, array: [...nums], ...(bi >= 0 ? { range: [bi, bi + k - 1] as [number, number], tones: span(bi, bi + k - 1, "found") } : {}), vars: { answer: best }, done: "found", message: `${best}. Every window is rebuilt from scratch: O(n·k).` });
  },
};

const slide: Approach<Input> = {
  id: "window",
  name: "Slide with counts and a running sum",
  code: `function maximumSubarraySum(nums, k)
    count ← empty map, sum ← 0, best ← 0
    for right ← 0 to n - 1
        count[nums[right]] += 1, sum += nums[right]
        if right ≥ k
            out ← nums[right - k]
            count[out] -= 1, sum -= out
            if count[out] = 0
                remove out from count
        if right ≥ k - 1 and count has k keys
            best ← max(best, sum)
    return best
`,
  run({ nums, k }, t) {
    const n = nums.length, count = new Map<number, number>();
    let sum = 0, best = 0, bi = -1, asked = 0;
    const map = (hl?: number) => ({ title: "count (value → times in window)", entries: [...count].map(([v, c]) => [String(v), String(c)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: [...nums], map: map(), vars: { sum, best }, message: `Slide a window of ${k}. Keep a running sum and a count per value: the window is all different exactly when the map has ${k} keys.` });
    for (let right = 0; right < n; right++) {
      t.op();
      const x = nums[right];
      count.set(x, (count.get(x) ?? 0) + 1);
      sum += x;
      let out: number | null = null;
      if (right >= k) { out = nums[right - k]; count.set(out, count.get(out)! - 1); sum -= out; if (!count.get(out)) count.delete(out); }
      const full = right >= k - 1, ok = full && count.size === k;
      let ask: Ask = {};
      if (full && asked < 3 && right >= k) { asked++; ask = { ask: { q: `Window [${nums.slice(right - k + 1, right + 1).join(", ")}]. Does it count?`, options: ["Yes: all different", "No: a repeat"], answer: ok ? 0 : 1 } }; }
      if (ok && sum > best) { best = sum; bi = right - k + 1; }
      const lo = Math.max(0, right - k + 1);
      t.step({ ...ask, title: full ? `Window ${lo}` : `Fill ${right}`, line: ok ? 11 : out !== null ? 7 : 4, array: [...nums], range: [lo, right], tones: { ...(full ? span(lo, right, ok ? "compare" : "miss") : { [right]: "active" }), ...(out !== null ? { [right - k]: "discard" } : {}) }, pointers: { right }, map: map(x), vars: { sum, keys: count.size, best },
        message: !full ? `Add ${x}. The window isn't ${k} long yet.` : `${out !== null ? `Add ${x}, drop ${out}. ` : ""}Sum ${sum}, ${count.size} different value${count.size > 1 ? "s" : ""}: ${ok ? `it counts. best = ${best}.` : "a repeat, skip it."}` });
    }
    t.step({ title: "Answer", line: 12, array: [...nums], ...(bi >= 0 ? { range: [bi, bi + k - 1] as [number, number], tones: span(bi, bi + k - 1, "found") } : {}), map: map(), vars: { answer: best }, done: "found", message: `${best}. Each number enters and leaves once: O(n).` });
  },
};

export const approaches = { brute, window: slide };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: slide, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i), k: Math.floor(n / 2) }),
  [8, 16, 32, 64],
);
