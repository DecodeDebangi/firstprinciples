import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, 5, 2, 5, 5, 1, 5, 4] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 10) return { error: "Use 1 to 10 numbers so the animation fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 1 || x > 255)) return { error: "Use whole numbers from 1 to 255." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const bin = (x: number) => x.toString(2).padStart(3, "0");

const allSubarrays: Approach<Input> = {
  id: "allSubarrays",
  name: "AND every subarray",
  code: `function longestSubarray(nums)
    n ← length(nums)
    best ← 0, size ← 0
    for i ← 0 to n - 1
        a ← all bits set
        for j ← i to n - 1
            a ← a & nums[j]
            if a > best
                best ← a, size ← j - i + 1
            else if a = best
                size ← max(size, j - i + 1)
    return size
`,
  run({ nums }, t) {
    const n = nums.length;
    let best = 0, size = 0, at: [number, number] = [0, 0];
    t.step({ title: "Start", line: 3, array: nums, vars: { best, size },
      message: "AND keeps a bit only if every number has it. Try every start i, extend the subarray to the right while tracking its AND, and keep the largest AND seen and the longest subarray reaching it." });
    for (let i = 0; i < n; i++) {
      let a = -1;
      const ands: number[] = [];
      for (let j = i; j < n; j++) {
        t.op();
        a &= nums[j];
        ands.push(a);
        if (a > best) { best = a; size = j - i + 1; at = [i, j]; } else if (a === best && j - i + 1 > size) { size = j - i + 1; at = [i, j]; }
      }
      t.step({ title: `Start at ${i}`, line: 11, array: nums, pointers: { i }, range: at, tones: { [i]: "active" }, vars: { best, size },
        message: `From ${i}, the running AND is ${ands.join(", ")}: it can only stay the same or drop as the subarray grows. Best so far: AND ${best}, longest ${size} (from ${at[0]} to ${at[1]}).` });
    }
    t.step({ title: `Answer ${size}`, line: 12, array: nums, range: at, tones: Object.fromEntries(Array.from({ length: at[1] - at[0] + 1 }, (_, k) => [at[0] + k, "found" as Tone])), vars: { answer: size }, done: "found",
      message: `The largest AND is ${best}, longest reached by ${size} number${size === 1 ? "" : "s"}. All n(n + 1) / 2 subarrays: O(n²).` });
  },
};

const longestRun: Approach<Input> = {
  id: "longestRun",
  name: "Longest run of the maximum",
  code: `function longestSubarray(nums)
    top ← max of nums
    size ← 0, run ← 0
    for each x in nums
        if x = top
            run += 1
            size ← max(size, run)
        else
            run ← 0
    return size
`,
  run({ nums }, t) {
    const top = Math.max(...nums);
    t.op(nums.length);
    let size = 0, run = 0, asked = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: `Max is ${top}`, line: 2, array: nums, tones: Object.fromEntries(nums.map((x, i) => [i, x === top ? "compare" : null]).filter(([, tn]) => tn)), vars: { top },
      message: `x & y is never bigger than x or y: it only keeps bits they share. So no subarray's AND beats the largest number, ${top} (${bin(top)}), and only subarrays made entirely of ${top}s reach it. Find the longest run of ${top}s.` });
    nums.forEach((x, i) => {
      t.op();
      const hit = x === top;
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const nextRun = hit ? run + 1 : 0; const o = [`${nextRun}`, `${hit ? 0 : run + 1}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `The run of ${top}s is ${run}. The next number is ${x}. What's the run now?`, options: opts, answer: opts.indexOf(o[0]) } }; }
      if (hit) { run++; size = Math.max(size, run); tones[i] = "settled"; } else { run = 0; tones[i] = "discard"; }
      t.step({ ...ask, title: hit ? `${x}: run ${run}` : `${x}: reset`, line: hit ? 7 : 9, array: nums, pointers: { i }, tones: { ...tones, [i]: hit ? "found" : "miss" }, ...(hit ? { range: [i - run + 1, i] as [number, number] } : {}), vars: { run, size },
        message: hit ? `${x} is the maximum: the run grows to ${run}. Longest so far: ${size}.` : `${x} is less than ${top}; any subarray containing it has a smaller AND. The run resets to 0.` });
    });
    t.step({ title: `Answer ${size}`, line: 10, array: nums, tones, vars: { answer: size }, done: "found",
      message: `The longest run of ${top}s has length ${size}. Two passes: O(n) time, O(1) space.` });
  },
};

export const approaches = { allSubarrays, longestRun };

export const growth = measureGrowth(
  [{ approach: allSubarrays, slot: 1 }, { approach: longestRun, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 ? 7 : 5)) }),
  [8, 16, 32, 64, 128],
);
