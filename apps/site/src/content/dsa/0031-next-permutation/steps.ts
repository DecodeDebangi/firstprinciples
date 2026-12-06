import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [2, 4, 3, 1] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 6) return { error: "Use at most 6 numbers: listing every ordering of more gets huge." };
  return { input: raw };
}

const key = (a: number[]) => a.join(",");

const listAll: Approach<Input> = {
  id: "all",
  name: "List every ordering",
  code: `function nextPermutation(nums)
    all ← every ordering of nums, no repeats
    sort all from smallest to largest
    k ← position of nums in all
    if k is the last position
        return all[0]
    return all[k + 1]
`,
  run({ nums }, t) {
    const out = new Set<string>();
    const go = (rest: number[], cur: number[]) => {
      if (!rest.length) { t.op(); out.add(key(cur)); return; }
      rest.forEach((x, i) => go([...rest.slice(0, i), ...rest.slice(i + 1)], [...cur, x]));
    };
    go(nums, []);
    const all = [...out].map((s) => s.split(",").map(Number)).sort((a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; });
    const k = all.findIndex((a) => key(a) === key(nums));
    const near = all.slice(Math.max(0, k - 2), k + 3).map((a, i) => [String(Math.max(0, k - 2) + i), a.join(" ")] as [string, string]);
    t.step({ title: "List all", line: 3, array: nums, vars: { orderings: all.length }, map: { title: "sorted orderings", entries: near, highlight: String(k) },
      message: `There are ${all.length} different orderings of these numbers. Sorted like dictionary words, the current one is number ${k}.` });
    const last = k === all.length - 1;
    const ans = last ? all[0] : all[k + 1];
    t.step({ title: "Answer", line: last ? 6 : 7, array: ans, tones: Object.fromEntries(ans.map((_, i) => [i, "found" as Tone])), vars: { answer: JSON.stringify(ans) }, map: { title: "sorted orderings", entries: near, highlight: String(last ? k : k + 1) }, done: "found",
      message: last ? `It's the largest ordering, so wrap around to the smallest: [${ans.join(", ")}].` : `The next one is [${ans.join(", ")}]. Listing n! orderings is hopeless beyond tiny lists.` });
  },
};

const inPlace: Approach<Input> = {
  id: "pivot",
  name: "Find the pivot, swap, reverse the tail",
  code: `function nextPermutation(nums)
    i ← n - 2
    while i ≥ 0 and nums[i] ≥ nums[i + 1]
        i -= 1  // the tail is falling
    if i ≥ 0
        j ← n - 1
        while nums[j] ≤ nums[i]
            j -= 1
        swap nums[i], nums[j]
    reverse nums[i + 1 .. n - 1]
    return nums
`,
  run({ nums: input }, t) {
    const a = [...input], n = a.length;
    let i = n - 2;
    t.step({ title: "Start", line: 2, array: [...a], pointers: i >= 0 ? { i } : {}, vars: { i }, message: "To make the next larger ordering, change as far right as possible. Walk left past the falling tail: that tail is already as large as it can be." });
    while (i >= 0 && a[i] >= a[i + 1]) {
      t.op();
      t.step({ title: `Skip ${a[i]}`, line: 4, array: [...a], pointers: { i }, range: [i, n - 1], badge: { at: i, text: `${a[i]} ≥ ${a[i + 1]}` }, vars: { i },
        message: `${a[i]} ≥ ${a[i + 1]}: still falling from the right, so nothing here can grow. Move left.` });
      i--;
    }
    if (i >= 0) {
      t.op();
      t.step({ title: `Pivot ${a[i]}`, line: 5, array: [...a], pointers: { i }, tones: { [i]: "active" }, range: [i + 1, n - 1], badge: { at: i, text: `${a[i]} < ${a[i + 1]}` }, vars: { i, pivot: a[i] },
        ask: { q: `nums[${i}] = ${a[i]} is smaller than the number after it. What's it for?`, options: ["It's the pivot: the place to make larger", "Skip it, keep walking left", "Reverse the whole list"], answer: 0 },
        message: `${a[i]} < ${a[i + 1]}: the pivot. Everything right of it falls, so making the ordering larger must start here.` });
      let j = n - 1;
      while (a[j] <= a[i]) { t.op(); j--; }
      const pv = a[i], sw = a[j];
      const right = [...new Set(a.slice(i + 1))].sort((x, y) => x - y);
      const wrongs = right.filter((x) => x !== sw).slice(0, 2).map(String);
      const opts = [String(sw), ...wrongs].sort((x, y) => Number(x) - Number(y));
      [a[i], a[j]] = [a[j], a[i]];
      t.step({ title: `Swap ${pv}, ${sw}`, line: 9, array: [...a], pointers: { i, j }, tones: { [i]: "found", [j]: "compare" }, move: { from: j, to: i }, vars: { i, j },
        ...(opts.length > 1 ? { ask: { q: `Which number to the right of ${pv} should swap with it?`, options: opts, answer: opts.indexOf(String(sw)) } } : {}),
        message: `From the right, the first number bigger than ${pv} is ${sw}: the smallest bigger one. Swap them.` });
    }
    let l = i + 1, r = n - 1;
    while (l < r) { t.op(); [a[l], a[r]] = [a[r], a[l]]; l++; r--; }
    t.step({ title: "Reverse tail", line: 10, array: [...a], tones: Object.fromEntries(a.map((_, k) => [k, (k > i ? "settled" : "found") as Tone])), range: [i + 1, n - 1], vars: { i },
      message: i >= 0 ? `The tail after position ${i} still falls; reverse it so it rises, giving the smallest tail: [${a.join(", ")}].` : `The whole list was falling: it's the largest ordering. Reversing it gives the smallest: [${a.join(", ")}].` });
    t.step({ title: "Answer", line: 11, array: [...a], vars: { answer: JSON.stringify(a) }, done: "found", message: `[${a.join(", ")}], in O(n) with no extra memory.` });
  },
};

export const approaches = { all: listAll, pivot: inPlace };

export const growth = measureGrowth(
  [{ approach: listAll, slot: 1 }, { approach: inPlace, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),
  [2, 3, 4, 5, 6],
);
