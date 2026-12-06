import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [2, 1, 2, 3, 3, 1], k: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "different values k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (!Number.isInteger(raw.k) || raw.k < 1) return { error: "k must be a whole number, 1 or more." };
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
  name: "Grow from every start",
  code: `function subarraysWithKDistinct(nums, k)
    count ← 0
    for i ← 0 to n - 1
        seen ← empty set
        for j ← i to n - 1
            seen.add(nums[j])
            if size of seen = k
                count += 1
            else if size of seen > k
                break
    return count
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let count = 0;
    t.step({ title: "Start", line: 2, array: [...nums], vars: { k, count }, message: `Count the runs with exactly ${k} different values. From every start, grow the run and stop once it has more than ${k}.` });
    for (let i = 0; i < n; i++) {
      const seen = new Set<number>();
      let here = 0, j = i;
      const tones: Record<number, Tone> = {};
      for (; j < n; j++) { t.op(); seen.add(nums[j]); if (seen.size > k) { tones[j] = "miss"; break; } if (seen.size === k) { here++; tones[j] = "found"; } else tones[j] = "compare"; }
      count += here;
      t.step({ title: `From ${i}`, line: j < n ? 10 : 8, array: [...nums], range: [i, Math.min(j, n - 1)], tones, pointers: { i }, vars: { i, here, count },
        message: `${here ? `From ${i}, ${here} end${here > 1 ? "s" : ""} (green) give exactly ${k} values.` : `No run from ${i} has exactly ${k} values.`}${j < n ? ` ${nums[j]} at ${j} makes ${k + 1}: stop.` : ""} count = ${count}.` });
    }
    t.step({ title: "Answer", line: 11, array: [...nums], vars: { answer: count }, done: "found", message: `${count} runs. Up to n ends from each start: O(n²).` });
  },
};

const twoWindows: Approach<Input> = {
  id: "window",
  name: "At most k minus at most k - 1",
  code: `function atMost(nums, g)
    count ← empty map, left ← 0, total ← 0
    for right ← 0 to n - 1
        count[nums[right]] += 1
        while count has more than g keys
            count[nums[left]] -= 1
            if count[nums[left]] = 0
                remove nums[left] from count
            left += 1
        total += right - left + 1
    return total

function subarraysWithKDistinct(nums, k)
    most ← atMost(nums, k)
    return most - atMost(nums, k - 1)
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let asked = 0;
    t.step({ title: "Start", line: 14, array: [...nums], vars: { k }, message: `Runs with at most g different values are easy to count with a window. Exactly ${k} = at most ${k} - at most ${k - 1}.` });
    const atMost = (g: number): number => {
      const count = new Map<number, number>();
      let left = 0, total = 0;
      const map = (hl: number) => ({ title: `count (≤ ${g} values)`, entries: [...count].map(([a, b]) => [String(a), String(b)] as [string, string]), highlight: String(hl) });
      for (let right = 0; right < n; right++) {
        t.op();
        count.set(nums[right], (count.get(nums[right]) ?? 0) + 1);
        const from = left;
        while (count.size > g) { t.op(); const x = nums[left]; count.set(x, count.get(x)! - 1); if (!count.get(x)) count.delete(x); left++; }
        const add = right - left + 1;
        const ask = asked < 3 && right > 0 ? (asked++, numAsk(`Window ${left}..${right} has ${count.size} value${count.size === 1 ? "" : "s"} (≤ ${g}). How many runs end at ${right} with at most ${g}?`, add, asked)) : {};
        total += add;
        t.step({ ...ask, title: `≤ ${g}: end ${right}`, line: 10, array: [...nums], range: [left, right], tones: { ...span(from, left - 1, "discard"), ...span(left, right, "compare") }, pointers: { left, right }, map: map(nums[right]), vars: { g, total },
          message: `${left > from ? `More than ${g} values, so left moves to ${left}. ` : ""}Starts ${left} to ${right} keep at most ${g}: +${add}, ${total} so far.` });
      }
      return total;
    };
    const hi = atMost(k), lo = atMost(k - 1), ans = hi - lo;
    t.step({ title: "Answer", line: 15, array: [...nums], vars: { atMostK: hi, atMostBelow: lo, answer: ans }, done: "found", message: `${hi} - ${lo} = ${ans} runs have exactly ${k} different values. Two O(n) passes.` });
  },
};

export const approaches = { brute, window: twoWindows };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: twoWindows, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i % 3), k: 3 }),
  [8, 16, 32, 64],
);
