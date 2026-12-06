import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [3, 9, 6, 1, 7], k: 5 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "increments allowed k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (!Number.isInteger(raw.k) || raw.k < 0) return { error: "k must be a whole number, 0 or more." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Sort, then reach left from each target",
  code: `function maxFrequency(nums, k)
    sort nums
    best ← 0
    for r ← 0 to n - 1
        cost ← 0, l ← r
        while l > 0
            extra ← nums[r] - nums[l - 1]
            if cost + extra > k
                break
            cost += extra, l -= 1
        best ← max(best, r - l + 1)
    return best
`,
  run(input, t) {
    const a = [...input.nums].sort((x, y) => x - y), n = a.length, k = input.k;
    let best = 0, bl = 0, br = 0;
    t.step({ title: "Sort", line: 2, array: [...a], vars: { k }, message: `Numbers can only go up, so the best target is some number already there, raised to by its nearest smaller neighbours. Sort first: [${a.join(", ")}].` });
    for (let r = 0; r < n; r++) {
      let cost = 0, l = r;
      while (l > 0) { t.op(); const c = a[r] - a[l - 1]; if (cost + c > k) break; cost += c; l--; }
      if (r - l + 1 > best) { best = r - l + 1; bl = l; br = r; }
      t.step({ title: `Target ${a[r]}`, line: 11, array: [...a], range: [l, r], tones: { ...span(l, r - 1, "compare"), [r]: "active", ...(l > 0 ? { [l - 1]: "miss" } : {}) }, pointers: { r }, vars: { target: a[r], cost, best },
        message: `Raise ${r - l} number${r - l === 1 ? "" : "s"} to ${a[r]} for ${cost} of ${k}${l > 0 ? `; ${a[l - 1]} would cost ${a[r] - a[l - 1]} more` : ""}. ${r - l + 1} copies${r - l + 1 === best ? ": the best so far" : ""}.` });
    }
    t.step({ title: "Answer", line: 12, array: [...a], range: [bl, br], tones: span(bl, br, "found"), vars: { answer: best }, done: "found", message: `${best}. Each target walks left on its own: O(n²) after sorting.` });
  },
};

const sliding: Approach<Input> = {
  id: "window",
  name: "Sort, then slide a window",
  code: `function maxFrequency(nums, k)
    sort nums
    left ← 0, sum ← 0, best ← 0
    for right ← 0 to n - 1
        sum += nums[right]
        // raising all to nums[right] costs
        // nums[right] × (right - left + 1) - sum
        while that cost > k
            sum -= nums[left], left += 1
        best ← max(best, right - left + 1)
    return best
`,
  run(input, t) {
    const a = [...input.nums].sort((x, y) => x - y), n = a.length, k = input.k;
    let left = 0, sum = 0, best = 0, bl = 0, br = 0, asked = 0;
    t.step({ title: "Sort", line: 2, array: [...a], vars: { k }, message: `Sort: [${a.join(", ")}]. Keep a window whose numbers can all be raised to its right end within ${k}. Raising costs right end × length - sum.` });
    for (let right = 0; right < n; right++) {
      t.op();
      sum += a[right];
      const cost0 = a[right] * (right - left + 1) - sum;
      let ask: Ask = {};
      if (asked < 3 && right > 0) { asked++; ask = { ask: { q: `Raise ${a.slice(left, right + 1).join(", ")} all to ${a[right]}: within ${k}?`, options: ["Yes", "No: shrink"], answer: cost0 <= k ? 0 : 1 } }; }
      const from = left;
      while (a[right] * (right - left + 1) - sum > k) { t.op(); sum -= a[left]; left++; }
      const len = right - left + 1, cost = a[right] * len - sum;
      if (len > best) { best = len; bl = left; br = right; }
      t.step({ ...ask, title: `Right ${right}`, line: 10, array: [...a], range: [left, right], tones: { ...span(from, left - 1, "discard"), ...span(left, right - 1, "compare"), [right]: "active" }, pointers: { left, right }, vars: { sum, cost, best }, badge: { at: right, text: `cost ${cost}` },
        message: `${left > from ? `${a[right]} × ${right - from + 1} - ${sum + a.slice(from, left).reduce((x, y) => x + y, 0)} = ${cost0} > ${k}, so drop ${a.slice(from, left).join(", ")}. ` : ""}${a[right]} × ${len} - ${sum} = ${cost} ≤ ${k}: ${len} copies${len === best ? ", the best so far" : ""}.` });
    }
    t.step({ title: "Answer", line: 11, array: [...a], range: [bl, br], tones: span(bl, br, "found"), vars: { answer: best }, done: "found", message: `${best}. Sorting is O(n log n); the window itself is O(n).` });
  },
};

export const approaches = { brute, window: sliding };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sliding, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i), k: n * n }),
  [8, 16, 32, 64],
);
