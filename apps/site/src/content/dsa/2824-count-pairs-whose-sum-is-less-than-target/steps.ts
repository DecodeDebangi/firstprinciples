import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; target: number };

export const example: Input = { nums: [-2, 4, 1, 3, -1], target: 2 };

export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length < 2) return { error: "Give at least 2 numbers." };
  if (raw.nums.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  return { input: raw };
}

const allPairs: Approach<Input> = {
  id: "pairs",
  name: "Check every pair",
  code: `function countPairs(nums, target)
    count ← 0
    for each i < j
        if nums[i] + nums[j] < target
            count += 1
    return count
`,
  run({ nums, target }, t) {
    const n = nums.length;
    let count = 0;
    t.step({ title: "Start", line: 2, array: nums, vars: { target, count }, message: `Count the pairs of positions whose numbers add up to less than ${target}.` });
    for (let i = 0; i < n - 1; i++) {
      const hits: number[] = [];
      for (let j = i + 1; j < n; j++) { t.op(); if (nums[i] + nums[j] < target) { count++; hits.push(j); } }
      t.step({ title: `Pairs from ${i}`, line: 5, array: nums, pointers: { i }, tones: { [i]: "active", ...Object.fromEntries(hits.map((j) => [j, "found" as Tone])) }, range: [i, n - 1], vars: { added: hits.length, count },
        message: `${nums[i]} with each later number: ${hits.length ? `${hits.map((j) => nums[j]).join(", ")} keep${hits.length === 1 ? "s" : ""} the sum below ${target}` : "no sum is small enough"}. count = ${count}.` });
    }
    t.step({ title: "Answer", line: 6, array: nums, vars: { answer: count }, done: "found", message: `${count} pairs, after checking all n(n − 1)/2 of them: O(n²).` });
  },
};

const sortedWalk: Approach<Input> = {
  id: "sorted",
  name: "Sort, then count whole runs with two pointers",
  code: `function countPairs(nums, target)
    sort nums
    lo ← 0, hi ← n - 1, count ← 0
    while lo < hi
        if nums[lo] + nums[hi] < target
            count += hi - lo  // every partner to hi
            lo += 1
        else
            hi -= 1
    return count
`,
  run({ nums: input, target }, t) {
    const a = [...input].sort((x, y) => x - y), n = a.length;
    t.op(Math.ceil(n * Math.log2(n)));
    let lo = 0, hi = n - 1, count = 0, asked = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Sort", line: 3, array: a, pointers: { lo, hi }, vars: { count }, message: `Sorted: [${a.join(", ")}]. If the smallest plus the largest is below ${target}, then the smallest plus anything is too: count the whole run at once.` });
    while (lo < hi) {
      t.op();
      const s = a[lo] + a[hi], ok = s < target;
      let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
      if (ok && asked < 3) { asked++; const right = String(hi - lo); const opts = [...new Set([right, "1", String(hi - lo + 1)])]; const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${a[lo]} + ${a[hi]} = ${s} < ${target}. How many pairs does ${a[lo]} make with numbers up to position ${hi}?`, options: ord, answer: ord.indexOf(right) } }; }
      if (ok) {
        count += hi - lo;
        done[lo] = "settled";
        t.step({ ...ask, title: `Count ${hi - lo}`, line: 6, array: a, pointers: { lo, hi }, tones: { ...done, [lo]: "found", ...Object.fromEntries(Array.from({ length: hi - lo }, (_, k) => [lo + 1 + k, "compare" as Tone])) }, range: [lo, hi], badge: { at: hi, text: `${s} < ${target}` }, vars: { count },
          message: `${a[lo]} + ${a[hi]} = ${s} < ${target}, and everything between is smaller than ${a[hi]}: ${a[lo]} pairs with all ${hi - lo}. count = ${count}. Move lo.` });
        lo++;
      } else {
        done[hi] = "discard";
        t.step({ title: `Drop ${a[hi]}`, line: 9, array: a, pointers: { lo, hi }, tones: { ...done, [hi]: "miss" }, range: [lo, hi], badge: { at: hi, text: `${s} ≥ ${target}` }, vars: { count },
          message: `${a[lo]} + ${a[hi]} = ${s} ≥ ${target}. Even the smallest number left is too big with ${a[hi]}, so ${a[hi]} pairs with nothing more. Move hi.` });
        hi--;
      }
    }
    t.step({ title: "Answer", line: 10, array: a, tones: done, vars: { answer: count }, done: "found", message: `${count} pairs. The sort costs O(n log n), the walk O(n).` });
  },
};

export const approaches = { pairs: allPairs, sorted: sortedWalk };

export const growth = measureGrowth(
  [{ approach: allPairs, slot: 1 }, { approach: sortedWalk, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7) % n), target: n }),
  [8, 16, 32, 64, 128],
);
