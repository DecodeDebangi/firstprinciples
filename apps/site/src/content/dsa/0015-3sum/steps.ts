import { measureGrowth, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [-3, 1, 2, -1, 0, 2, 1] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length < 3) return { error: "Give at least 3 numbers." };
  if (raw.nums.length > 8) return { error: "Use at most 8 numbers so the animation fits." };
  return { input: raw };
}

const lex = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const show = (out: number[][]) => (out.length ? out.map((x) => `[${x.join(",")}]`).join(" ") : "—");

const brute: Approach<Input> = {
  id: "brute",
  name: "Try every triple",
  code: `function threeSum(nums)
    found ← empty set
    for each i < j < k
        if nums[i] + nums[j] + nums[k] = 0
            add the triple, sorted, to found
    return found as a list
`,
  run({ nums }, t) {
    const n = nums.length, found = new Map<string, number[]>();
    t.step({ title: "Start", line: 2, array: nums, vars: { found: "—" }, message: "Try every choice of three positions. A set of sorted triples removes repeats like [−1, 0, 1] found twice." });
    for (let i = 0; i < n - 2; i++) {
      const hits: number[][] = [];
      for (let j = i + 1; j < n - 1; j++) for (let k = j + 1; k < n; k++) {
        t.op();
        if (nums[i] + nums[j] + nums[k] === 0) { const tr = [nums[i], nums[j], nums[k]].sort((a, b) => a - b); hits.push(tr); found.set(tr.join(","), tr); }
      }
      const cnt = ((n - i - 1) * (n - i - 2)) / 2;
      t.step({ title: `First ${nums[i]}`, line: 5, array: nums, pointers: { i }, tones: { [i]: "active" }, range: [i, n - 1], vars: { checked: cnt, found: show([...found.values()].sort(lex)) },
        message: `With nums[${i}] = ${nums[i]} first, check all ${cnt} pairs after it: ${hits.length ? `zero sums ${show(hits)}` : "no zero sum"}.` });
    }
    const out = [...found.values()].sort(lex);
    t.step({ title: "Answer", line: 6, array: nums, vars: { answer: JSON.stringify(out) }, done: "found", message: `${show(out)}, after checking every triple: O(n³).` });
  },
};

const twoPointers: Approach<Input> = {
  id: "sorted",
  name: "Sort, fix one, two pointers for the rest",
  code: `function threeSum(nums)
    sort nums
    out ← []
    for i ← 0 to n - 3
        if i > 0 and nums[i] = nums[i - 1]
            continue  // same first number
        lo ← i + 1, hi ← n - 1
        while lo < hi
            s ← nums[i] + nums[lo] + nums[hi]
            if s < 0
                lo += 1
            else if s > 0
                hi -= 1
            else
                append [nums[i], nums[lo], nums[hi]]
                lo += 1
                skip equal values at lo
    return out
`,
  run({ nums: input }, t) {
    const a = [...input].sort((x, y) => x - y), n = a.length, out: number[][] = [];
    t.op(Math.ceil(n * Math.log2(n)));
    let asked = 0;
    t.step({ title: "Sort", line: 2, array: a, vars: { found: "—" }, message: `Sorted: [${a.join(", ")}]. Fix the first number nums[i]; the other two must add up to −nums[i], which is Two Sum on a sorted list: pointers from both ends.` });
    for (let i = 0; i < n - 2; i++) {
      if (i > 0 && a[i] === a[i - 1]) {
        t.step({ title: `Skip ${a[i]}`, line: 6, array: a, pointers: { i }, tones: { [i]: "discard" }, vars: { found: show(out) }, message: `${a[i]} was already tried as the first number: skip it, or the same triples come out again.` });
        continue;
      }
      let lo = i + 1, hi = n - 1;
      while (lo < hi) {
        t.op();
        const s = a[i] + a[lo] + a[hi];
        const kind = s < 0 ? 0 : s > 0 ? 1 : 2;
        const ask = asked < 4 ? (asked++, { ask: { q: `${a[i]} + ${a[lo]} + ${a[hi]} = ${s}. What next?`, options: ["Move lo right", "Move hi left", "Record it"], answer: kind } }) : {};
        if (kind === 2) out.push([a[i], a[lo], a[hi]]);
        t.step({ ...ask, title: kind === 2 ? `Found ${a[i]},${a[lo]},${a[hi]}` : `Sum ${s}`, line: kind === 0 ? 11 : kind === 1 ? 13 : 15, array: a, pointers: { i, lo, hi }, tones: { [i]: "active", [lo]: kind === 2 ? "found" : "compare", [hi]: kind === 2 ? "found" : "compare" }, range: [lo, hi], badge: { at: lo, text: `sum ${s}` }, vars: { s, found: show(out) },
          message: kind === 0 ? `${s} < 0: too small. Only a bigger nums[lo] can help, so move lo right.` : kind === 1 ? `${s} > 0: too big. Move hi left to a smaller number.` : `${s} = 0: record [${a[i]}, ${a[lo]}, ${a[hi]}]. Move lo right past any copies of ${a[lo]}.` });
        if (kind === 0) lo++;
        else if (kind === 1) hi--;
        else { lo++; while (lo < hi && a[lo] === a[lo - 1]) { t.op(); lo++; } }
      }
    }
    t.step({ title: "Answer", line: 18, array: a, vars: { answer: JSON.stringify(out) }, done: "found", message: `${show(out)}. Sorting is O(n log n); each fixed i walks the rest once: O(n²) in all.` });
  },
};

export const approaches = { brute, sorted: twoPointers };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: twoPointers, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i - Math.floor(n / 2)) }),
  [8, 16, 32, 64],
);
