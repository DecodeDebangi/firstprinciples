import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [3, 2, 5, 4, 6, 7], k: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "odd numbers wanted k", kind: "number" },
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
const odd = (x: number) => (Math.abs(x) % 2 === 1 ? 1 : 0);
const oddTones = (nums: number[]): Record<number, Tone> => Object.fromEntries(nums.map((x, i) => [i, odd(x) ? "side-b" : "side-a"] as [number, Tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Count odds from every start",
  code: `function numberOfSubarrays(nums, k)
    count ← 0
    for i ← 0 to n - 1
        odds ← 0
        for j ← i to n - 1
            if nums[j] is odd
                odds += 1
            if odds = k
                count += 1
    return count
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let count = 0;
    t.step({ title: "Start", line: 2, array: [...nums], tones: oddTones(nums), vars: { k, count }, message: `A run is "nice" when it holds exactly ${k} odd numbers (odd cells are tinted). From every start, count odds as the run grows.` });
    for (let i = 0; i < n; i++) {
      let odds = 0, here = 0;
      const tones: Record<number, Tone> = {};
      for (let j = i; j < n; j++) { t.op(); odds += odd(nums[j]); if (odds === k) { here++; tones[j] = "found"; } else tones[j] = "compare"; }
      count += here;
      t.step({ title: `From ${i}`, line: 9, array: [...nums], range: [i, n - 1], tones, pointers: { i }, vars: { i, here, count },
        message: here ? `From ${i}, ${here} end${here > 1 ? "s" : ""} (green) give exactly ${k} odd numbers. count = ${count}.` : `No run from ${i} has exactly ${k} odd numbers.` });
    }
    t.step({ title: "Answer", line: 10, array: [...nums], vars: { answer: count }, done: "found", message: `${count} nice subarrays. Every start re-scans the rest: O(n²).` });
  },
};

const prefix: Approach<Input> = {
  id: "prefix",
  name: "Odd counts so far in a map",
  code: `function numberOfSubarrays(nums, k)
    seen ← map {0: 1}, odds ← 0, count ← 0
    for each x in nums
        if x is odd
            odds += 1
        count += seen[odds - k]  // 0 if absent
        seen[odds] += 1
    return count
`,
  run({ nums, k }, t) {
    const seen = new Map<number, number>([[0, 1]]);
    let odds = 0, count = 0, asked = 0;
    const map = (hl?: number) => ({ title: "seen (odds so far → times)", entries: [...seen].map(([a, b]) => [String(a), String(b)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: [...nums], tones: oddTones(nums), map: map(), vars: { odds, count }, message: `Count the odd numbers seen so far. A run ending here has ${k} odds when an earlier point had ${k} fewer.` });
    nums.forEach((x, i) => {
      t.op();
      odds += odd(x);
      const add = seen.get(odds - k) ?? 0;
      const ask = asked < 3 && i > 0 ? (asked++, numAsk(`${odds} odd so far. How many earlier points had ${odds} - ${k} = ${odds - k}?`, add, asked)) : {};
      count += add;
      t.step({ ...ask, title: `Index ${i}`, line: 6, array: [...nums], range: [0, i], tones: { [i]: add ? "found" : "compare" }, map: map(odds - k), vars: { odds, need: odds - k, count },
        message: `${x} is ${odd(x) ? "odd" : "even"}: ${odds} odd so far. Earlier points with ${odds - k}: ${add}, so +${add}. count = ${count}.` });
      seen.set(odds, (seen.get(odds) ?? 0) + 1);
    });
    t.step({ title: "Answer", line: 8, array: [...nums], map: map(), vars: { answer: count }, done: "found", message: `${count} nice subarrays. O(n) time, O(n) space for the map.` });
  },
};

const twoWindows: Approach<Input> = {
  id: "window",
  name: "At most k minus at most k - 1",
  code: `function atMost(nums, g)
    left ← 0, odds ← 0, count ← 0
    for right ← 0 to n - 1
        if nums[right] is odd
            odds += 1
        while odds > g
            if nums[left] is odd
                odds -= 1
            left += 1
        count += right - left + 1
    return count

function numberOfSubarrays(nums, k)
    most ← atMost(nums, k)
    return most - atMost(nums, k - 1)
`,
  run({ nums, k }, t) {
    const n = nums.length;
    let asked = 0;
    t.step({ title: "Start", line: 14, array: [...nums], tones: oddTones(nums), vars: { k }, message: `Runs with at most g odd numbers are easy to count with a window. Exactly ${k} = at most ${k} - at most ${k - 1}.` });
    const atMost = (g: number): number => {
      let left = 0, odds = 0, count = 0;
      for (let right = 0; right < n; right++) {
        t.op();
        odds += odd(nums[right]);
        const from = left;
        while (odds > g) { t.op(); odds -= odd(nums[left]); left++; }
        const add = right - left + 1;
        const ask = asked < 3 && right > 0 ? (asked++, numAsk(`Window ${left}..${right} has ${odds} odd (≤ ${g}). How many runs end at ${right} with at most ${g} odd?`, add, asked)) : {};
        count += add;
        t.step({ ...ask, title: `≤ ${g}: end ${right}`, line: 10, array: [...nums], range: [left, right], tones: { ...span(from, left - 1, "discard"), ...span(left, right, "compare") }, pointers: { left, right }, vars: { g, odds, count },
          message: `${left > from ? `Too many odd numbers, so left moves to ${left}. ` : ""}Starts ${left} to ${right} keep at most ${g} odd: +${add}, ${count} so far.` });
      }
      return count;
    };
    const hi = atMost(k), lo = atMost(k - 1), ans = hi - lo;
    t.step({ title: "Answer", line: 15, array: [...nums], vars: { atMostK: hi, atMostBelow: lo, answer: ans }, done: "found", message: `${hi} - ${lo} = ${ans} runs have exactly ${k} odd numbers. Two O(n) passes, O(1) space.` });
  },
};

export const approaches = { brute, prefix, window: twoWindows };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: prefix, slot: 2 }, { approach: twoWindows, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i), k: 2 }),
  [8, 16, 32, 64],
);
