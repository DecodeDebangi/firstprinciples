import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; goal: number };
export const example: Input = { nums: [1, 0, 1, 0, 0, 1], goal: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums (0s and 1s)", kind: "numbers" },
  { key: "goal", label: "goal", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.some((x) => x !== 0 && x !== 1)) return { error: "Use only 0s and 1s." };
  if (!Number.isInteger(raw.goal) || raw.goal < 0) return { error: "goal must be a whole number, 0 or more." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));
function numAsk(q: string, k: number, asked: number): Ask {
  const opts = [k, k + 1, k > 0 ? k - 1 : k + 2].map(String), order = asked % 2 ? opts : [...opts].reverse();
  return { ask: { q, options: order, answer: order.indexOf(String(k)) } };
}

const brute: Approach<Input> = {
  id: "brute",
  name: "Sum from every start",
  code: `function numSubarraysWithSum(nums, goal)
    count ← 0
    for i ← 0 to n - 1
        sum ← 0
        for j ← i to n - 1
            sum += nums[j]
            if sum = goal
                count += 1
    return count
`,
  run({ nums, goal }, t) {
    const n = nums.length;
    let count = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { goal, count }, message: `Count the runs of numbers that add up to exactly ${goal}. From every start, add numbers one by one.` });
    for (let i = 0; i < n; i++) {
      let sum = 0, here = 0;
      const tones: Record<number, Tone> = {};
      for (let j = i; j < n; j++) { t.op(); sum += nums[j]; if (sum === goal) { here++; tones[j] = "found"; } else tones[j] = "compare"; }
      count += here;
      t.step({ title: `From ${i}`, line: 8, array: [...nums], range: [i, n - 1], tones, pointers: { i }, vars: { i, here, count },
        message: here ? `From ${i}, ${here} end${here > 1 ? "s" : ""} (green) make the sum exactly ${goal}. count = ${count}.` : `No run from ${i} adds to ${goal}.` });
    }
    t.step({ title: "Answer", line: 9, array: [...nums], vars: { answer: count }, done: "found", message: `${count} subarrays. Every start re-adds the rest: O(n²).` });
  },
};

const prefix: Approach<Input> = {
  id: "prefix",
  name: "Prefix sums in a map",
  code: `function numSubarraysWithSum(nums, goal)
    seen ← map {0: 1}, sum ← 0, count ← 0
    for each x in nums
        sum += x
        count += seen[sum - goal]  // 0 if absent
        seen[sum] += 1
    return count
`,
  run({ nums, goal }, t) {
    const seen = new Map<number, number>([[0, 1]]);
    let sum = 0, count = 0, asked = 0;
    const map = (hl?: number) => ({ title: "seen (prefix sum → times)", entries: [...seen].map(([k, v]) => [String(k), String(v)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: [...nums], map: map(), vars: { sum, count }, message: `A run ending here sums to ${goal} when the total up to here minus some earlier total is ${goal}. Count earlier totals equal to sum - ${goal}.` });
    nums.forEach((x, i) => {
      t.op();
      sum += x;
      const add = seen.get(sum - goal) ?? 0;
      const ask = asked < 3 && i > 0 ? (asked++, numAsk(`Sum so far ${sum}. How many earlier totals equal ${sum} - ${goal} = ${sum - goal}?`, add, asked)) : {};
      count += add;
      t.step({ ...ask, title: `Index ${i}`, line: 5, array: [...nums], range: [0, i], tones: { [i]: add ? "found" : "compare" }, map: map(sum - goal), vars: { sum, need: sum - goal, count },
        message: `Total ${sum}. Earlier totals of ${sum - goal}: ${add}, so ${add} run${add === 1 ? "" : "s"} end${add === 1 ? "s" : ""} here. count = ${count}.` });
      seen.set(sum, (seen.get(sum) ?? 0) + 1);
    });
    t.step({ title: "Answer", line: 7, array: [...nums], map: map(), vars: { answer: count }, done: "found", message: `${count} subarrays. One map lookup per number: O(n) time, O(n) space.` });
  },
};

const twoWindows: Approach<Input> = {
  id: "window",
  name: "At most goal minus at most goal - 1",
  code: `function atMost(nums, g)
    if g < 0
        return 0
    left ← 0, sum ← 0, count ← 0
    for right ← 0 to n - 1
        sum += nums[right]
        while sum > g
            sum -= nums[left], left += 1
        count += right - left + 1
    return count

function numSubarraysWithSum(nums, goal)
    most ← atMost(nums, goal)
    return most - atMost(nums, goal - 1)
`,
  run({ nums, goal }, t) {
    const n = nums.length;
    let asked = 0;
    t.step({ title: "Start", line: 13, array: [...nums], vars: { goal }, message: `"Exactly ${goal}" is hard to slide, but "at most g" is easy: shrink while the sum is too big. Exactly ${goal} = at most ${goal} - at most ${goal - 1}.` });
    const atMost = (g: number): number => {
      if (g < 0) { t.step({ title: `at most ${g}`, line: 3, array: [...nums], vars: { g }, message: `No run has a sum below 0: at most ${g} counts 0.` }); return 0; }
      let left = 0, sum = 0, count = 0;
      for (let right = 0; right < n; right++) {
        t.op();
        sum += nums[right];
        const from = left;
        while (sum > g) { t.op(); sum -= nums[left]; left++; }
        const add = right - left + 1;
        const ask = asked < 3 && right > 0 ? (asked++, numAsk(`Window ${left}..${right} has sum ${sum} ≤ ${g}. How many runs end at ${right} with sum ≤ ${g}?`, add, asked)) : {};
        count += add;
        t.step({ ...ask, title: `≤ ${g}: end ${right}`, line: 9, array: [...nums], range: [left, right], tones: { ...span(from, left - 1, "discard"), ...span(left, right, "compare") }, pointers: { left, right }, vars: { g, sum, count },
          message: `${left > from ? `Sum went over ${g}, so left moves to ${left}. ` : ""}Every start from ${left} to ${right} keeps the sum ≤ ${g}: +${add}, ${count} so far.` });
      }
      return count;
    };
    const hi = atMost(goal), lo = atMost(goal - 1), ans = hi - lo;
    t.step({ title: "Answer", line: 14, array: [...nums], vars: { atMostGoal: hi, atMostBelow: lo, answer: ans }, done: "found", message: `${hi} runs sum to at most ${goal}, ${lo} to at most ${goal - 1}: ${hi} - ${lo} = ${ans} sum to exactly ${goal}. Two O(n) passes and O(1) space.` });
  },
};

export const approaches = { brute, prefix, window: twoWindows };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: prefix, slot: 2 }, { approach: twoWindows, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 === 0 ? 1 : 0)), goal: 2 }),
  [8, 16, 32, 64],
);
