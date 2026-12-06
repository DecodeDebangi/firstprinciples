import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, 4, -1, 1, 9, 2] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length === 0) return { error: "Give at least one number." };
  return { input: raw };
}

const show = (a: number[]) => `[${a.join(", ")}]`;

const sorted: Approach<Input> = {
  id: "sort",
  name: "Sort, then count up",
  code: `function firstMissingPositive(nums)
    sort nums
    want ← 1
    for each x in nums
        if x = want
            want += 1
    return want
`,
  run({ nums }, t) {
    const a = [...nums].sort((p, q) => p - q);
    const n = a.length;
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    let want = 1;
    t.step({ title: "Sort", line: 2, array: [...a], vars: { want }, message: `Sorted: ${show(a)}. Now walk up, looking for 1, then 2, then 3, ...` });
    for (let i = 0; i < n; i++) {
      t.op();
      const x = a[i];
      const hit = x === want;
      if (hit) want++;
      t.step({ title: hit ? `Found ${x}` : `Skip ${x}`, line: hit ? 6 : 5, array: [...a], pointers: { i }, tones: { [i]: hit ? "found" : "discard" }, vars: { want },
        message: hit ? `${x} is the number we wanted. Now want ${want}.` : x < want ? `${x} is below ${want} (negative, zero or a repeat): skip it.` : `${x} jumps past ${want}, so ${want} is missing. (The loop just skips the rest.)` });
    }
    t.step({ title: "Answer", line: 7, array: [...a], vars: { answer: want }, done: "found", message: `The smallest missing positive is ${want}. Sorting cost O(n log n).` });
  },
};

const withSet: Approach<Input> = {
  id: "set",
  name: "Hash set, then count up",
  code: `function firstMissingPositive(nums)
    seen ← empty set
    for each x in nums
        seen.add(x)
    want ← 1
    while want in seen
        want += 1
    return want
`,
  run({ nums }, t) {
    const seen = new Set<number>();
    for (const x of nums) { t.op(); seen.add(x); }
    t.step({ title: "Fill set", line: 4, array: [...nums], map: { title: "seen", entries: [...seen].map((x) => [String(x), "✓"]) }, vars: {}, message: `Put every number in a set, so "is k present?" takes O(1).` });
    let want = 1;
    for (;;) {
      t.op();
      const has = seen.has(want);
      const at = nums.indexOf(want);
      t.step({ title: has ? `Has ${want}` : `No ${want}`, line: has ? 7 : 6, array: [...nums], tones: at >= 0 ? { [at]: "found" } : {}, map: { title: "seen", entries: [...seen].map((x) => [String(x), "✓"]), highlight: has ? String(want) : undefined }, vars: { want },
        message: has ? `${want} is in the set. Try ${want + 1}.` : `${want} isn't in the set.` });
      if (!has) break;
      want++;
    }
    t.step({ title: "Answer", line: 8, array: [...nums], vars: { answer: want }, done: "found", message: `${want}, in O(n) time, but the set holds up to n numbers: O(n) extra space.` });
  },
};

const place: Approach<Input> = {
  id: "place",
  name: "Put each number in its own slot",
  code: `function firstMissingPositive(nums)
    n ← length(nums)
    for i ← 0 to n - 1
        v ← nums[i]
        while 1 ≤ v ≤ n and nums[v - 1] ≠ v
            swap nums[i] and nums[v - 1]
            v ← nums[i]
    for i ← 0 to n - 1
        if nums[i] ≠ i + 1
            return i + 1
    return n + 1
`,
  run({ nums }, t) {
    const a = [...nums];
    const n = a.length;
    const labels = a.map((_, k) => `slot ${k + 1}`);
    const home = (): Record<number, Tone> => Object.fromEntries(a.map((v, k) => [k, (v === k + 1 ? "settled" : "discard") as Tone]).filter(([, tone]) => tone === "settled"));
    t.step({ title: "Start", line: 2, array: [...a], labels, vars: { n },
      message: `The answer is between 1 and n + 1 = ${n + 1}. So use the list itself as the "seen" set: value v belongs in slot v (index v − 1). Swap each number into its slot; numbers outside 1..${n} have no slot.` });
    let asked = 0;
    for (let i = 0; i < n; i++) {
      for (;;) {
        t.op();
        const v = a[i];
        const inRange = v >= 1 && v <= n;
        const there = inRange && a[v - 1] === v;
        const ask = asked < 4 ? { ask: { q: `nums[${i}] = ${v}. What happens?`, options: [`Swap it into slot ${inRange ? v : "v"}`, "Leave it and move on"], answer: inRange && !there ? 0 : 1 } } : {};
        asked++;
        if (!inRange || there) {
          t.step({ ...ask, title: `Leave ${v}`, line: 5, array: [...a], labels, pointers: { i }, tones: { ...home(), [i]: v === i + 1 ? "settled" : "discard" }, vars: { i, v },
            message: !inRange ? `${v} is outside 1..${n}: it can't be the answer's proof, so leave it.` : v === i + 1 ? `${v} is already in slot ${v}.` : `Slot ${v} already holds a ${v}, so this one is a repeat. Leave it.` });
          break;
        }
        [a[i], a[v - 1]] = [a[v - 1], a[i]];
        t.step({ ...ask, title: `${v} to slot ${v}`, line: 6, array: [...a], labels, pointers: { i }, tones: { ...home(), [v - 1]: "found", [i]: "compare" }, move: { from: i, to: v - 1 }, vars: { i, v },
          message: `Swap ${v} into slot ${v}. The ${a[i]} that was there comes to index ${i}; check it too.` });
      }
    }
    for (let i = 0; i < n; i++) {
      t.op();
      if (a[i] !== i + 1) {
        t.step({ title: "Answer", line: 10, array: [...a], labels, pointers: { i }, tones: { ...home(), [i]: "miss" }, vars: { answer: i + 1 }, done: "found",
          message: `Scan for the first slot without its number: slot ${i + 1} holds ${a[i]}. So ${i + 1} is missing. O(n) time and no extra space.` });
        return;
      }
    }
    t.step({ title: "Answer", line: 11, array: [...a], labels, tones: home(), vars: { answer: n + 1 }, done: "found", message: `Every slot 1..${n} holds its number, so the answer is ${n + 1}.` });
  },
};

export const approaches = { sort: sorted, set: withSet, place };

export const growth = measureGrowth(
  [{ approach: sorted, slot: 1 }, { approach: withSet, slot: 2 }, { approach: place, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),
  [8, 16, 32, 64, 128],
);
