import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [4, -3, 6, 2, -8, -1] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length || v.length % 2) return { error: "Give an even number of numbers, half positive and half negative." };
  if (v.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  if (v.includes(0)) return { error: "Zero is neither positive nor negative: leave it out." };
  if (v.filter((x) => x > 0).length !== v.length / 2) return { error: "Exactly half the numbers must be positive." };
  return { input: raw };
}

const signTones = (a: (number | string)[]): Record<number, Tone> => Object.fromEntries(a.map((x, i) => [i, (typeof x === "string" ? "discard" : x > 0 ? "side-a" : "side-b") as Tone]));

const splitMerge: Approach<Input> = {
  id: "split",
  name: "Split by sign, then interleave",
  code: `function rearrangeArray(nums)
    pos ← positives of nums, in order
    neg ← negatives of nums, in order
    out ← []
    for k ← 0 to n/2 - 1
        append pos[k], then neg[k] to out
    return out
`,
  run({ nums }, t) {
    t.op(nums.length);
    const pos = nums.filter((x) => x > 0), neg = nums.filter((x) => x < 0);
    const panel = () => ({ title: "split", entries: [["pos", pos.join(", ")], ["neg", neg.join(", ")]] as [string, string][] });
    t.step({ title: "Split", line: 3, array: nums, tones: signTones(nums), map: panel(), vars: {}, message: `One pass collects the positives [${pos.join(", ")}] and another list the negatives [${neg.join(", ")}], each in its original order.` });
    const out: (number | string)[] = Array(nums.length).fill("·");
    for (let k = 0; k < pos.length; k++) {
      t.op(2);
      out[2 * k] = pos[k]; out[2 * k + 1] = neg[k];
      t.step({ title: `Pair ${k}`, line: 6, array: [...out], tones: { ...signTones(out), [2 * k]: "found", [2 * k + 1]: "found" }, map: panel(), vars: { k },
        message: `Take the next positive ${pos[k]} and the next negative ${neg[k]}: positions ${2 * k} and ${2 * k + 1}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...out], tones: signTones(out), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Two passes and two extra lists: O(n) time, O(n) space.` });
  },
};

const direct: Approach<Input> = {
  id: "direct",
  name: "Write each number straight to its slot",
  code: `function rearrangeArray(nums)
    out ← array of n
    p ← 0, q ← 1  // next even and odd slot
    for each x in nums
        if x > 0
            out[p] ← x
            p += 2
        else
            out[q] ← x
            q += 2
    return out
`,
  run({ nums }, t) {
    const out: (number | string)[] = Array(nums.length).fill("·");
    let p = 0, q = 1, asked = 0;
    const outGrid = (k = -1) => ({ title: "out", rows: [out], tones: Object.fromEntries(out.map((v, i) => [`0,${i}`, (i === k ? "found" : v === "·" ? "discard" : (v as number) > 0 ? "side-a" : "side-b") as Tone])) });
    t.step({ title: "Start", line: 3, array: nums, tones: signTones(nums), grid: outGrid(), vars: { p, q }, message: "Positives go to the even slots 0, 2, 4, … and negatives to the odd slots 1, 3, 5, …. Keep the next free slot of each kind." });
    nums.forEach((x, i) => {
      t.op();
      const slot = x > 0 ? p : q;
      const ask = asked < 3 ? (asked++, { ask: { q: `x = ${x}, p = ${p}, q = ${q}. Which slot does it go to?`, options: asked % 2 ? [String(p), String(q)] : [String(q), String(p)], answer: (asked % 2 ? 0 : 1) ^ (x > 0 ? 0 : 1) } }) : {};
      out[slot] = x;
      if (x > 0) p += 2; else q += 2;
      t.step({ ...ask, title: `Place ${x}`, line: x > 0 ? 6 : 9, array: nums, pointers: { i }, tones: { ...signTones(nums), [i]: "active" }, grid: outGrid(slot), vars: { x, p, q },
        message: `${x} is ${x > 0 ? "positive" : "negative"}: it goes to slot ${slot}, the next ${x > 0 ? "even" : "odd"} one. ${x > 0 ? "p" : "q"} moves to ${slot + 2}.` });
    });
    t.step({ title: "Answer", line: 11, array: [...out], tones: signTones(out), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}] in one pass, with only the output list.` });
  },
};

export const approaches = { split: splitMerge, direct };

export const growth = measureGrowth(
  [{ approach: splitMerge, slot: 1 }, { approach: direct, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 2 ? -(i + 1) : i + 1)) }),
  [8, 16, 32, 64, 128],
);
