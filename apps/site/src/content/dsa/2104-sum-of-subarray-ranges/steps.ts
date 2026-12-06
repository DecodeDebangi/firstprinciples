import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, 1, 4, 2] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the animation fits." };
  return { input: raw };
}

const extend: Approach<Input> = {
  id: "extend",
  name: "Grow every subarray, track min and max",
  code: `function subArrayRanges(nums)
    sum ← 0
    for i ← 0 to n - 1
        lo ← nums[i], hi ← nums[i]
        for j ← i to n - 1
            lo ← min(lo, nums[j])
            hi ← max(hi, nums[j])
            sum += hi - lo
    return sum
`,
  run({ nums }, t) {
    const n = nums.length;
    let sum = 0;
    t.step({ title: "Start", line: 2, array: nums, vars: { sum }, message: "A subarray's range is its largest number minus its smallest. Start at each i and grow to the right, keeping the min and max so far." });
    for (let i = 0; i < n; i++) {
      let lo = nums[i], hi = nums[i], part = 0;
      const parts: string[] = [];
      for (let j = i; j < n; j++) { t.op(); lo = Math.min(lo, nums[j]); hi = Math.max(hi, nums[j]); part += hi - lo; parts.push(String(hi - lo)); }
      sum += part;
      t.step({ title: `Start ${i}`, line: 8, array: nums, pointers: { i }, tones: { [i]: "active" }, range: [i, n - 1], vars: { added: part, sum },
        message: `Subarrays starting at ${i}: ranges ${parts.join(" + ")} = ${part}. sum = ${sum}.` });
    }
    t.step({ title: "Answer", line: 9, array: nums, vars: { answer: sum }, done: "found", message: `${sum}, after visiting all n(n + 1)/2 = ${(n * (n + 1)) / 2} subarrays: O(n²).` });
  },
};

const mono: Approach<Input> = {
  id: "stack",
  name: "Monotonic stack: count where each is max or min",
  code: `function subArrayRanges(nums)
    return total(max) - total(min)

function total(kind)  // kind is max or min
    sum ← 0, st ← empty stack of positions
    for i ← 0 to n  // i = n empties the stack
        while st not empty and (i = n or
              nums[i] beats or ties nums[st.top])
            j ← st.pop()
            k ← st.top, or -1 if empty
            sum += nums[j] * (j - k) * (i - j)
        push i
    return sum
`,
  run({ nums }, t) {
    const n = nums.length;
    const totals: Record<string, number> = {};
    let asked = 0;
    for (const kind of ["max", "min"] as const) {
      const beats = (x: number, y: number) => (kind === "max" ? x >= y : x <= y);
      const st: number[] = [];
      let sum = 0;
      const done: Record<number, Tone> = {};
      t.step({ title: kind === "max" ? "Sum of maximums" : "Sum of minimums", line: 5, array: nums, stack: [], stackTitle: "Stack (positions)", vars: { kind, sum: 0 },
        message: kind === "max" ? "Instead of each subarray, ask each number: in how many subarrays is it the maximum? If the nearest bigger number on the left is at k and the next one at least as big on the right is at i, that's (j − k) × (i − j) subarrays. A stack of falling values finds both ends." : "Same again for minimums, with \"beats\" meaning smaller. The answer is the sum of maximums minus the sum of minimums." });
      for (let i = 0; i <= n; i++) {
        while (st.length && (i === n || beats(nums[i], nums[st[st.length - 1]]))) {
          t.op();
          const j = st.pop()!;
          const k = st.length ? st[st.length - 1] : -1;
          const cnt = (j - k) * (i - j);
          sum += nums[j] * cnt;
          done[j] = "settled";
          let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
          if (asked < 2 && cnt > 1) { asked++; const opts = [...new Set([String(cnt), String((j - k) + (i - j)), String(i - k), String(cnt + 1)])].slice(0, 3); const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${nums[j]} at ${j} is the ${kind} of subarrays from after ${k} up to before ${i}. How many subarrays is that?`, options: ord, answer: ord.indexOf(String(cnt)) } }; }
          t.step({ ...ask, title: `${kind} ${nums[j]}`, line: 11, array: nums, pointers: { ...(k >= 0 ? { k } : {}), j, ...(i < n ? { i } : {}) }, tones: { ...done, [j]: "found" }, range: [k + 1, i - 1], stack: st.map(String), stackTitle: "Stack (positions)", vars: { kind, count: cnt, sum },
            message: `${i < n ? `${nums[i]} at ${i} ${kind === "max" ? "is at least" : "is at most"} ${nums[j]}, so pop ${j}.` : `End of the list: pop ${j}.`} ${nums[j]} is the ${kind} of every subarray that starts after ${k} and ends before ${i}: ${j - k} × ${i - j} = ${cnt} subarrays, adding ${nums[j]} × ${cnt}. sum = ${sum}.` });
        }
        if (i < n) st.push(i);
      }
      totals[kind] = sum;
    }
    const ans = totals.max - totals.min;
    t.step({ title: "Answer", line: 2, array: nums, vars: { maxes: totals.max, mins: totals.min, answer: ans }, done: "found", message: `Sum of maximums ${totals.max} − sum of minimums ${totals.min} = ${ans}. Each number is pushed and popped once per pass: O(n).` });
  },
};

export const approaches = { extend, stack: mono };

export const growth = measureGrowth(
  [{ approach: extend, slot: 1 }, { approach: mono, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 128],
);
