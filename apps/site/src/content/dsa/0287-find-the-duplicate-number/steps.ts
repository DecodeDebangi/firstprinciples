import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [2, 5, 1, 4, 3, 5] };

export const fields: InputField[] = [{ key: "nums", label: "nums (n + 1 numbers from 1 to n)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums, n = v.length - 1;
  if (n < 1) return { error: "Give at least 2 numbers." };
  if (v.length > 12) return { error: "Use at most 12 numbers so the animation fits." };
  if (v.some((x) => !Number.isInteger(x) || x < 1 || x > n)) return { error: `With ${v.length} numbers, each must be from 1 to ${n}.` };
  const repeated = new Set(v.filter((x, i) => v.indexOf(x) !== i));
  if (repeated.size !== 1) return { error: "Exactly one value should repeat (it may appear more than twice)." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const seenSet: Approach<Input> = {
  id: "set",
  name: "Remember what you've seen",
  code: `function findDuplicate(nums)
    seen ← empty set
    for each x in nums
        if x in seen
            return x
        add x to seen
`,
  run({ nums }, t) {
    const seen = new Set<number>();
    const done: Record<number, Tone> = {};
    const panel = (hl?: number) => ({ title: "seen", entries: [...seen].map((v) => [String(v), "✓"] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: nums, map: panel(), vars: {}, message: "Walk the list and remember each value. The first one you've already seen is the repeat." });
    for (let i = 0; i < nums.length; i++) {
      t.op();
      const x = nums[i];
      if (seen.has(x)) { t.step({ title: `Repeat ${x}`, line: 5, array: nums, pointers: { i }, tones: { ...done, [i]: "found" }, map: panel(x), vars: { answer: x }, done: "found", message: `${x} is already in the set: it's the repeat. O(n) time, but O(n) extra space, which the problem forbids.` }); return; }
      seen.add(x); done[i] = "settled";
      t.step({ title: `Add ${x}`, line: 6, array: nums, pointers: { i }, tones: { ...done, [i]: "active" }, map: panel(x), vars: { x }, message: `${x} is new: remember it.` });
    }
  },
};

const countSearch: Approach<Input> = {
  id: "count",
  name: "Binary search on the value, by counting",
  code: `function findDuplicate(nums)
    lo ← 1, hi ← n  // n = len(nums) - 1
    while lo < hi
        mid ← (lo + hi) div 2
        c ← how many numbers are ≤ mid
        if c > mid
            hi ← mid  // too many: repeat is ≤ mid
        else
            lo ← mid + 1
    return lo
`,
  run({ nums }, t) {
    let lo = 1, hi = nums.length - 1, asked = 0;
    t.step({ title: "Start", line: 2, array: nums, vars: { lo, hi }, message: `Values run from 1 to ${hi}. If no value at or below mid repeated, at most mid numbers would be ≤ mid. More than mid means the repeat is ≤ mid. Binary search on the value.` });
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      let c = 0;
      const tones: Record<number, Tone> = {};
      nums.forEach((x, i) => { t.op(); if (x <= mid) { c++; tones[i] = "side-a"; } });
      const over = c > mid;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `${c} numbers are ≤ ${mid}. Where is the repeat?`, options: [`From ${lo} to ${mid}`, `From ${mid + 1} to ${hi}`], answer: over ? 0 : 1 } }; }
      t.step({ ...ask, title: `Count ≤ ${mid}`, line: over ? 7 : 9, array: nums, tones, vars: { lo: over ? lo : mid + 1, hi: over ? mid : hi, mid, c },
        message: over ? `${c} numbers are ≤ ${mid}, more than ${mid}: some value from ${lo} to ${mid} repeats.` : `${c} numbers are ≤ ${mid}, no more than ${mid}: the repeat is above ${mid}.` });
      if (over) hi = mid; else lo = mid + 1;
    }
    t.step({ title: "Answer", line: 10, array: nums, tones: Object.fromEntries(nums.map((x, i) => [i, (x === lo ? "found" : "discard") as Tone])), vars: { answer: lo }, done: "found", message: `lo = hi = ${lo}: the repeat. log n rounds of counting: O(n log n) time, O(1) space.` });
  },
};

const floyd: Approach<Input> = {
  id: "floyd",
  name: "Treat values as links, find the cycle",
  code: `function findDuplicate(nums)
    slow ← nums[0], fast ← nums[nums[0]]
    while slow ≠ fast
        slow ← nums[slow]
        fast ← nums[nums[fast]]
    slow ← 0
    while slow ≠ fast
        slow ← nums[slow]
        fast ← nums[fast]
    return slow
`,
  run({ nums }, t) {
    const labels = nums.map((x) => `→${x}`);
    let slow = nums[0], fast = nums[nums[0]], asked = 0;
    t.op(2);
    t.step({ title: "Start", line: 2, array: nums, labels, pointers: slow === fast ? { "slow = fast": slow } : { slow, fast }, vars: { slow, fast },
      message: "Read each position i as a link to position nums[i] (shown under each cell). Two positions link to the repeated value, so following links from 0 runs into a cycle, and the cycle's entrance is the repeat. Slow takes one link per step, fast two." });
    while (slow !== fast) {
      t.op(3);
      const ns = nums[slow], nf = nums[nums[fast]];
      let ask: Ask = {};
      if (asked < 2) { asked++; const opts = [...new Set([String(nf), String(nums[fast]), String(ns)])]; const ord = asked % 2 ? opts : [...opts].reverse(); if (ord.length > 1) ask = { ask: { q: `fast is at ${fast}. Where does it land after two links?`, options: ord, answer: ord.indexOf(String(nf)) } }; }
      slow = ns; fast = nf;
      t.step({ ...ask, title: `Step ${slow}, ${fast}`, line: 5, array: nums, labels, pointers: slow === fast ? { "slow = fast": slow } : { slow, fast }, tones: { [slow]: "side-a", [fast]: "side-b" }, vars: { slow, fast },
        message: `slow follows one link to ${slow}; fast follows two to ${fast}.${slow === fast ? " They meet inside the cycle." : ""}` });
    }
    slow = 0;
    t.step({ title: "Reset slow", line: 6, array: nums, labels, pointers: { slow, fast }, tones: { [fast]: "side-b" }, vars: { slow, fast }, message: "Send slow back to position 0. Now both move one link at a time; they meet exactly at the cycle's entrance." });
    while (slow !== fast) {
      t.op(2);
      slow = nums[slow]; fast = nums[fast];
      t.step({ title: `Walk ${slow}, ${fast}`, line: 9, array: nums, labels, pointers: slow === fast ? { "slow = fast": slow } : { slow, fast }, tones: { [slow]: slow === fast ? "found" : "side-a", [fast]: slow === fast ? "found" : "side-b" }, vars: { slow, fast },
        message: slow === fast ? `They meet at ${slow}: the entrance of the cycle, which is the repeated value.` : `slow → ${slow}, fast → ${fast}.` });
    }
    t.step({ title: "Answer", line: 10, array: nums, labels, tones: Object.fromEntries(nums.map((x, i) => [i, (x === slow ? "found" : "discard") as Tone])), vars: { answer: slow }, done: "found", message: `${slow} repeats. O(n) time, O(1) space, and nums is never changed.` });
  },
};

export const approaches = { set: seenSet, count: countSearch, floyd };

export const growth = measureGrowth(
  [{ approach: seenSet, slot: 1 }, { approach: countSearch, slot: 2 }, { approach: floyd, slot: 3 }],
  (n) => ({ nums: [...Array.from({ length: n }, (_, i) => i + 1), n] }),
  [8, 16, 32, 64, 128],
);
