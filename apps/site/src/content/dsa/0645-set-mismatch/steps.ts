import type { Approach, InputField, Prepared, Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, 1, 4, 4, 5] };

export const fields: InputField[] = [{ key: "nums", label: "nums (1 to n, one repeated)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const { nums } = raw, n = nums.length;
  if (n < 2) return { error: "Give at least 2 numbers." };
  if (n > 9) return { error: "Use at most 9 numbers so the animation fits." };
  if (nums.some((v) => !Number.isInteger(v) || v < 1 || v > n)) return { error: `Every number must be from 1 to n = ${n}.` };
  const count = Array(n + 1).fill(0);
  for (const v of nums) count[v]++;
  if (count.filter((c) => c === 2).length !== 1 || count.some((c) => c > 2)) return { error: `Exactly one number from 1 to ${n} should appear twice (and so one is missing).` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const b = (x: number) => x.toString(2).padStart(4, "0");

const counting: Approach<Input> = {
  id: "counting",
  name: "Count each number",
  code: `function findErrorNums(nums)
    n ← length(nums)
    count ← array of n + 1, all 0
    for each v in nums
        count[v] += 1
    for v ← 1 to n
        if count[v] = 2
            dup ← v
        if count[v] = 0
            missing ← v
    return [dup, missing]
`,
  run({ nums }, t) {
    const n = nums.length, count = Array(n + 1).fill(0);
    const panel = (tones: Record<string, Tone> = {}) => ({ title: "count[v]", rows: [count.slice(1)], colLabels: count.slice(1).map((_, i) => i + 1), tones });
    let dup = 0, missing = 0, asked = 0;
    t.step({ title: "Start", line: 3, array: nums, grid: panel(), vars: {},
      message: `The numbers should be 1 to ${n}, once each, but one was copied over another. Count how often each value appears: the duplicate shows 2, the missing one 0.` });
    nums.forEach((v, i) => {
      t.op();
      count[v]++;
      t.step({ title: `Count ${v}`, line: 5, array: nums, pointers: { i }, tones: { [i]: count[v] === 2 ? "miss" : "active" }, grid: panel({ [`0,${v - 1}`]: count[v] === 2 ? "miss" : "found" }), vars: { v },
        message: count[v] === 2 ? `${v} again: count[${v}] is now 2. That's the duplicate.` : `count[${v}] becomes 1.` });
    });
    for (let v = 1; v <= n; v++) {
      t.op();
      if (count[v] === 1) continue;
      let ask: Ask = {};
      if (asked < 1) { asked++; ask = { ask: { q: `count[${v}] is ${count[v]}. What does that make ${v}?`, options: count[v] === 2 ? ["The duplicate", "The missing number"] : ["The missing number", "The duplicate"], answer: 0 } }; }
      if (count[v] === 2) dup = v; else missing = v;
      t.step({ ...ask, title: count[v] === 2 ? `${v} is twice` : `${v} is missing`, key: true, line: count[v] === 2 ? 8 : 10, array: nums, grid: panel({ [`0,${v - 1}`]: count[v] === 2 ? "miss" : "found" }), vars: { dup: dup || "—", missing: missing || "—" },
        message: count[v] === 2 ? `count[${v}] = 2: ${v} is the duplicate.` : `count[${v}] = 0: ${v} is missing.` });
    }
    t.step({ title: `Answer [${dup}, ${missing}]`, line: 11, array: nums, grid: panel(), vars: { answer: JSON.stringify([dup, missing]) }, done: "found",
      message: `Duplicate ${dup}, missing ${missing}. Two passes: O(n) time, but the counts take O(n) extra space.` });
  },
};

const xor: Approach<Input> = {
  id: "xor",
  name: "XOR, then split by a bit",
  code: `function findErrorNums(nums)
    n ← length(nums)
    x ← 0
    for i ← 1 to n
        x ← x xor i xor nums[i - 1]
    // x = dup xor missing, not 0
    bit ← x & -x  // lowest 1 of x
    a ← 0, b ← 0
    for each v in nums, then in 1 to n
        if v & bit ≠ 0
            a ← a xor v
        else
            b ← b xor v
    if a is in nums
        return [a, b]
    return [b, a]
`,
  run({ nums }, t) {
    const n = nums.length;
    let x = 0;
    t.step({ title: "Start", line: 3, array: nums, vars: { x: `0 (${b(0)})` },
      message: `XOR every number in nums and every number from 1 to ${n}. A value that appears twice cancels (v xor v = 0), so everything cancels except the duplicate and the missing number.` });
    for (let i = 1; i <= n; i++) {
      t.op();
      const x0 = x;
      x ^= i ^ nums[i - 1];
      t.step({ title: `xor ${i} and ${nums[i - 1]}`, line: 5, array: nums, pointers: { i: i - 1 }, tones: { [i - 1]: "active" }, vars: { x: `${x} (${b(x)})` },
        message: `${x0} xor ${i} xor ${nums[i - 1]} = ${x}.` });
    }
    const bit = x & -x;
    t.op();
    t.step({ ask: { q: `x is ${x} (${b(x)}). Which bit does x & -x keep?`, options: [`${bit} (${b(bit)})`, `${x === bit ? 2 * bit : x} (${b(x === bit ? 2 * bit : x)})`], answer: 0 }, title: `Split by bit ${bit}`, key: true, line: 7, array: nums, vars: { x: `${x} (${b(x)})`, bit: `${bit} (${b(bit)})` },
      message: `x = ${x} (${b(x)}) is dup xor missing. They differ wherever x has a 1, so pick its lowest 1: bit = ${bit}. The duplicate and the missing number fall on different sides of it.` });
    let a = 0, c = 0;
    const side = (v: number): Tone => (v & bit ? "side-a" : "side-b");
    nums.forEach((v) => { t.op(); if (v & bit) a ^= v; else c ^= v; });
    t.step({ title: "Split nums", line: 11, array: nums, tones: Object.fromEntries(nums.map((v, i) => [i, side(v)])), vars: { a, b: c },
      message: `Values with bit ${bit} set (${nums.filter((v) => v & bit).join(", ") || "none"}) go into a; the rest (${nums.filter((v) => !(v & bit)).join(", ") || "none"}) into b. So far a = ${a}, b = ${c}.` });
    const ones = Array.from({ length: n }, (_, i) => i + 1);
    ones.forEach((v) => { t.op(); if (v & bit) a ^= v; else c ^= v; });
    t.step({ title: "Split 1 to n", line: 13, array: ones, tones: Object.fromEntries(ones.map((v, i) => [i, side(v)])), vars: { a, b: c },
      message: `The same for 1 to ${n}. Within each side, everything appears twice except one of the two answers, so a = ${a} and b = ${c}.` });
    t.op(nums.length);
    const aIn = nums.includes(a);
    const ans = aIn ? [a, c] : [c, a];
    t.step({ ask: { q: `Is ${a} in nums?`, options: aIn ? ["Yes", "No"] : ["No", "Yes"], answer: 0 }, title: `${a} ${aIn ? "is" : "isn't"} in nums`, line: aIn ? 15 : 16, array: nums, tones: Object.fromEntries(nums.map((v, i) => [i, v === ans[0] ? "miss" : "visited"]).filter(([, tn]) => tn === "miss")), vars: { a, b: c },
      message: aIn ? `${a} is in nums, so it's the duplicate and ${c} is missing.` : `${a} isn't in nums, so it's the missing one and ${c} is the duplicate.` });
    t.step({ title: `Answer [${ans[0]}, ${ans[1]}]`, line: aIn ? 15 : 16, array: nums, vars: { answer: JSON.stringify(ans) }, done: "found",
      message: `Duplicate ${ans[0]}, missing ${ans[1]}. A few passes: O(n) time, and only a handful of numbers: O(1) extra space.` });
  },
};

export const approaches = { counting, xor };
