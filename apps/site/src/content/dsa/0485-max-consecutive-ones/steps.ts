import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [1, 1, 0, 1, 1, 1, 0, 1] };

export const fields: InputField[] = [{ key: "nums", label: "nums (0s and 1s)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length === 0) return { error: "Give at least one number." };
  if (raw.nums.some((x) => x !== 0 && x !== 1)) return { error: "Use only 0s and 1s." };
  return { input: raw };
}

const everyStart: Approach<Input> = {
  id: "starts",
  name: "Count from every start",
  code: `function findMaxConsecutiveOnes(nums)
    best ← 0
    for i ← 0 to length(nums) - 1
        run ← 0
        j ← i
        while j < length(nums) and nums[j] = 1
            run += 1
            j += 1
        best ← max(best, run)
    return best
`,
  run({ nums }, t) {
    const n = nums.length;
    let best = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { best }, message: "Try every position as the start of a run, and count how many 1s follow it." });
    for (let i = 0; i < n; i++) {
      let j = i;
      t.op();
      while (j < n && nums[j] === 1) { j++; t.op(); }
      const run = j - i;
      const before = best;
      best = Math.max(best, run);
      const tones: Record<number, Tone> = {};
      for (let k = i; k < j; k++) tones[k] = "found";
      if (run === 0) tones[i] = "discard";
      t.step({ title: `Start ${i}`, line: 9, array: [...nums], pointers: { i, ...(run ? { j: Math.min(j, n - 1) } : {}) }, tones, range: run ? [i, j - 1] : null, vars: { i, run, best },
        message: run === 0 ? `nums[${i}] is 0, so no run starts here.` : `From index ${i}, ${run} one${run > 1 ? "s" : ""} in a row${best > before ? `: the best so far is now ${best}` : `, not more than ${best}`}. Many of these were already counted from an earlier start.` });
    }
    t.step({ title: "Answer", line: 10, array: [...nums], vars: { answer: best }, done: "found", message: `The longest run is ${best}. Counting again from every start costs up to n²/2 checks.` });
  },
};

const onePass: Approach<Input> = {
  id: "pass",
  name: "One pass, reset on 0",
  code: `function findMaxConsecutiveOnes(nums)
    best ← 0
    run ← 0
    for each x in nums
        if x = 1
            run += 1
            best ← max(best, run)
        else
            run ← 0
    return best
`,
  run({ nums }, t) {
    let best = 0, run = 0;
    t.step({ title: "Start", line: 3, array: [...nums], vars: { run, best }, message: "Walk once. run is the length of the run of 1s that ends at the current number; a 0 ends it." });
    let start = 0;
    nums.forEach((x, i) => {
      t.op();
      const ask = { q: `nums[${i}] = ${x} and run = ${run}. What is run after this number?`, options: [String(run + 1), "0", String(run)].filter((o, k, a) => a.indexOf(o) === k), answer: x === 1 ? 0 : 1 };
      if (x === 1) {
        if (run === 0) start = i;
        run++;
        const before = best;
        best = Math.max(best, run);
        const tones: Record<number, Tone> = {};
        for (let k = start; k <= i; k++) tones[k] = k === i ? "found" : "settled";
        t.step({ ask, title: `Take ${i}`, line: best > before ? 7 : 6, array: [...nums], pointers: { i }, tones, range: [start, i], vars: { run, best },
          message: `A 1: the run grows to ${run}.${best > before ? ` That beats the best, which becomes ${best}.` : ` The best stays ${best}.`}` });
      } else {
        run = 0;
        t.step({ ask, title: `Reset ${i}`, line: 9, array: [...nums], pointers: { i }, tones: { [i]: "discard" }, vars: { run, best },
          message: `A 0 breaks the run, so run goes back to 0. best keeps ${best}.` });
      }
    });
    t.step({ title: "Answer", line: 10, array: [...nums], vars: { answer: best }, done: "found", message: `The longest run is ${best}, found in one pass with two counters.` });
  },
};

export const approaches = { starts: everyStart, pass: onePass };

/** All 1s: every start counts to the end. */
export const growth = measureGrowth(
  [{ approach: everyStart, slot: 1 }, { approach: onePass, slot: 2 }],
  (n) => ({ nums: Array(n).fill(1) }),
  [8, 16, 32, 64, 96, 128],
);
