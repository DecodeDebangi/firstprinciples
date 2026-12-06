import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [5, 8, 3, 2, 7, 4] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  if (v.some((x) => x < 0)) return { error: "Use numbers that are 0 or more." };
  return { input: raw };
}

const even = (x: number) => x % 2 === 0;
const parityTones = (a: number[]): Record<number, Tone> => Object.fromEntries(a.map((x, i) => [i, (even(x) ? "side-a" : "side-b") as Tone]));

const twoLists: Approach<Input> = {
  id: "lists",
  name: "Evens list, then odds list",
  code: `function sortArrayByParity(nums)
    evens ← [], odds ← []
    for each x in nums
        if x is even
            append x to evens
        else
            append x to odds
    return evens + odds
`,
  run({ nums }, t) {
    const evens: number[] = [], odds: number[] = [];
    const panel = () => ({ title: "Two lists", entries: [["evens", evens.join(", ") || "—"], ["odds", odds.join(", ") || "—"]] as [string, string][] });
    t.step({ title: "Start", line: 2, array: nums, tones: parityTones(nums), map: panel(), vars: {}, message: "Walk nums once. Put each even number in one list and each odd number in another, then join them." });
    nums.forEach((x, i) => {
      t.op();
      (even(x) ? evens : odds).push(x);
      t.step({ title: `See ${x}`, line: even(x) ? 5 : 7, array: nums, pointers: { i }, tones: parityTones(nums), map: { ...panel(), highlight: even(x) ? "evens" : "odds" }, vars: { x },
        message: `${x} is ${even(x) ? "even" : "odd"}: append it to ${even(x) ? "evens" : "odds"}.` });
    });
    const out = [...evens, ...odds];
    t.step({ title: "Answer", line: 8, array: out, tones: parityTones(out), map: panel(), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]: all evens, then all odds. O(n) time, but two extra lists.` });
  },
};

const inPlace: Approach<Input> = {
  id: "swap",
  name: "Two pointers, swap in place",
  code: `function sortArrayByParity(nums)
    l ← 0, r ← n - 1
    while l < r
        if nums[l] is even
            l += 1
        else if nums[r] is odd
            r -= 1
        else
            swap nums[l], nums[r]
    return nums
`,
  run({ nums: input }, t) {
    const a = [...input];
    let l = 0, r = a.length - 1, asked = 0;
    const done = (): Record<number, Tone> => Object.fromEntries(a.map((_, i) => [i, (i < l || i > r ? "settled" : "compare") as Tone]).filter(([, tn]) => tn === "settled"));
    t.step({ title: "Start", line: 2, array: [...a], pointers: { l, r }, tones: parityTones(a), vars: { l, r }, message: "Everything left of l is even and everything right of r is odd. Move l past evens, r past odds; when l sees an odd and r an even, swap them." });
    while (l < r) {
      t.op();
      const kind = even(a[l]) ? 0 : !even(a[r]) ? 1 : 2;
      const ask = asked < 4 ? (asked++, { ask: { q: `nums[l] = ${a[l]}, nums[r] = ${a[r]}. What happens?`, options: ["l moves right", "r moves left", "Swap them"], answer: kind } }) : {};
      if (kind === 0) {
        t.step({ ...ask, title: `Keep ${a[l]}`, line: 5, array: [...a], pointers: { l, r }, tones: { ...parityTones(a), ...done(), [l]: "found" }, vars: { l: l + 1, r }, message: `${a[l]} is even and already on the left: move l right.` });
        l++;
      } else if (kind === 1) {
        t.step({ ...ask, title: `Keep ${a[r]}`, line: 7, array: [...a], pointers: { l, r }, tones: { ...parityTones(a), ...done(), [r]: "found" }, vars: { l, r: r - 1 }, message: `${a[l]} is odd, but ${a[r]} is odd too and already on the right: move r left.` });
        r--;
      } else {
        const x = a[l], y = a[r];
        [a[l], a[r]] = [a[r], a[l]];
        t.step({ ...ask, title: `Swap ${x}, ${y}`, line: 9, array: [...a], pointers: { l, r }, tones: { ...parityTones(a), ...done(), [l]: "active", [r]: "active" }, move: { from: r, to: l }, vars: { l, r },
          message: `${x} is odd on the left and ${y} is even on the right: swap them. Now both are in the right half.` });
      }
    }
    t.step({ title: "Answer", line: 10, array: [...a], tones: parityTones(a), vars: { answer: JSON.stringify(a) }, done: "found", message: `[${a.join(", ")}]: evens first. One pass, no extra list: O(n) time, O(1) space.` });
  },
};

export const approaches = { lists: twoLists, swap: inPlace };

export const growth = measureGrowth(
  [{ approach: twoLists, slot: 1 }, { approach: inPlace, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64, 128],
);
