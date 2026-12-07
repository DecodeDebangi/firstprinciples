import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };
export const example: Input = { nums: [2, 3, 5, 6] };
export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const nums = raw.nums;
  if (nums.length < 1 || nums.length > 6) return { error: "Use 1 to 6 numbers." };
  if (nums.some((x) => !Number.isInteger(x) || x < 1 || x > 12)) return { error: "Use whole numbers from 1 to 12." };
  if (nums.reduce((a, b) => a + b, 0) > 24) return { error: "Keep the total at 24 or less, so the table fits." };
  return { input: { nums } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const numsPanel = (nums: number[], i: number) => ({ title: "nums", rows: [nums], colLabels: nums.map((_, k) => k), tones: i < nums.length ? { [`0,${i}`]: "active" as Tone } : {} });

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Take or skip",
  code: `function canPartition(nums)
    total ← sum of nums
    if total is odd
        return false
    return can(0, total / 2)
function can(i, need)  // reach need with nums[i..]
    if need = 0
        return true
    if i = n or need < 0
        return false
    if can(i + 1, need - nums[i])  // take it
        return true
    return can(i + 1, need)  // skip it
`,
  run({ nums }, t) {
    const n = nums.length, total = sum(nums);
    if (total % 2) {
      t.step({ title: "Odd total", line: 4, array: [], grid: numsPanel(nums, n), vars: { total, answer: "false" }, done: "notfound",
        message: `The total is ${total}, which is odd, so it can't split into two equal whole halves: false.` });
      return;
    }
    const half = total / 2, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0;
    const go = (parent: string | null, i: number, need: number, how: string): boolean => {
      calls++;
      const id = tree.add(parent, need);
      label.set(id, `can(${i}, ${need})`);
      const again = seen.has(`${i},${need}`);
      seen.add(`${i},${need}`);
      if (need === 0) {
        tree.log({ id, kind: "solution", line: 8, title: "need 0: yes", note: "true", grid: numsPanel(nums, i), vars: { i, need, returns: "true" }, message: `${how}Nothing left to reach: the numbers taken so far add up to exactly ${half}.` });
        return true;
      }
      if (i === n || need < 0) {
        tree.log({ id, kind: again ? "prune" : "call", line: 10, title: need < 0 ? "Overshot" : "Out of numbers", note: "false", grid: numsPanel(nums, i), vars: { i, need, returns: "false" },
          message: `${how}${need < 0 ? `need is ${need}: the numbers taken went past ${half}.` : `No numbers left and ${need} still needed.`} A dead end: false.` });
        return false;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 11, title: `can(${i}, ${need})`, grid: numsPanel(nums, i), vars: { i, need },
        message: `${how}${again ? "Already tried this exact (i, need) on another branch, but it's worked out again. " : ""}Still need ${need}. First try taking nums[${i}] = ${nums[i]}.` });
      if (go(id, i + 1, need - nums[i], `Took ${nums[i]}: need ${need} - ${nums[i]} = ${need - nums[i]}. `)) {
        tree.log({ id, kind: "solution", line: 12, title: `can(${i}, ${need}) = true`, note: "true", grid: numsPanel(nums, i), vars: { i, need, returns: "true" }, message: `Taking ${nums[i]} worked, so can(${i}, ${need}) is true.` });
        return true;
      }
      tree.log({ id, kind: "call", line: 13, title: `Skip ${nums[i]}`, grid: numsPanel(nums, i), vars: { i, need }, message: `Taking ${nums[i]} led nowhere. Now try leaving it out, still needing ${need}.` });
      const r = go(id, i + 1, need, `Skipped ${nums[i]}. `);
      tree.log({ id, kind: r ? "solution" : "call", line: 13, title: `can(${i}, ${need}) = ${r}`, note: String(r), grid: numsPanel(nums, i), vars: { i, need, returns: String(r) }, message: `Skipping ${nums[i]} ${r ? "worked" : "failed too"}, so can(${i}, ${need}) is ${r}.` });
      return r;
    };
    const ans = go(null, 0, half, "");
    tree.replay(t, {
      intro: { line: 5, title: "Start", grid: numsPanel(nums, 0), vars: { total, half }, message: `The total is ${total}. Two equal groups each add up to ${half}, so the question is: can some of the numbers add up to exactly ${half}? Each number is either taken or skipped. Each node shows how much is still needed.` },
      finish: (gr) => ({ line: 5, title: `Answer ${ans}`, grid: gr, vars: { answer: String(ans), calls }, done: ans ? "found" : "notfound",
        message: `${ans ? `Yes: some numbers add up to ${half}, and the rest make the other ${half}.` : `No group adds up to ${half}.`} ${calls} calls; with n numbers, up to 2ⁿ ways to take or skip them.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const sums: Approach<Input> = {
  id: "sums",
  name: "Reachable sums",
  code: `function canPartition(nums)
    total ← sum of nums
    if total is odd
        return false
    half ← total / 2
    can ← array of half + 1, all false
    can[0] ← true  // take nothing
    for each x in nums
        for s ← half down to x
            if can[s - x]
                can[s] ← true
    return can[half]
`,
  run({ nums }, t) {
    const n = nums.length, total = sum(nums);
    if (total % 2) {
      t.step({ title: "Odd total", line: 4, array: [], grid: numsPanel(nums, n), vars: { total, answer: "false" }, done: "notfound",
        message: `The total is ${total}, which is odd, so it can't split into two equal whole halves: false.` });
      return;
    }
    const half = total / 2, can = Array(half + 1).fill(false); can[0] = true;
    const cells = () => can.map((v) => (v ? "✓" : "·"));
    const rest = (): Record<number, Tone> => Object.fromEntries(can.flatMap((v, s) => (v ? [[s, "settled" as Tone]] : [])));
    let asked = 0;
    t.step({ title: "Only 0", line: 7, array: cells(), labels: can.map((_, s) => `${s}`), tones: rest(), grid: numsPanel(nums, n), vars: { total, half },
      message: `Two equal groups each add up to ${half}, so ask: can some numbers add up to exactly ${half}? can[s] says whether some of the numbers seen so far add up to s. With none seen, only 0 (take nothing) is possible.` });
    nums.forEach((x, i) => {
      const before = [...can];
      t.step({ title: `Add ${x}`, line: 8, array: cells(), labels: can.map((_, s) => `${s}`), tones: rest(), grid: numsPanel(nums, i), vars: { x },
        message: `Number ${x}: every sum s reachable so far also gives s + ${x}. Go from ${half} down to ${x}, so each can[s - ${x}] read is from before ${x} was added, and ${x} is used at most once.` });
      for (let s = half; s >= x; s--) {
        t.op();
        if (!can[s - x] || can[s]) continue;
        can[s] = true;
        let ask: Ask = {};
        if (asked < 2) { asked++; const right = `Yes: ${s - x} + ${x}`, wrong = "No"; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Before ${x}, sum ${s - x} was reachable and ${s} wasn't. Is ${s} reachable now?`, options: o, answer: o.indexOf(right) } }; }
        t.step({ ...ask, title: `${s} = ${s - x} + ${x}`, key: s === half, line: 11, array: cells(), labels: can.map((_, k) => `${k}`), tones: { ...rest(), [s]: "found", [s - x]: "compare" }, pointers: { s }, grid: numsPanel(nums, i), vars: { x, s },
          message: `can[${s - x}] is true, so ${s - x} + ${x} = ${s} is reachable too.${s === half ? ` That's ${half}, half the total.` : ""}` });
      }
      if (can.every((v, s) => v === before[s])) t.step({ title: `${x}: nothing new`, line: 9, array: cells(), labels: can.map((_, s) => `${s}`), tones: rest(), grid: numsPanel(nums, i), vars: { x }, message: `${x} adds no new sum up to ${half}.` });
    });
    t.step({ title: `Answer ${can[half]}`, line: 12, array: cells(), labels: can.map((_, s) => `${s}`), tones: { ...rest(), [half]: can[half] ? "found" : "miss" }, grid: numsPanel(nums, n), vars: { answer: String(can[half]) }, done: can[half] ? "found" : "notfound",
      message: `can[${half}] is ${can[half]}: ${can[half] ? `some numbers add up to ${half}, and the rest make the other ${half}` : `no group adds up to ${half}`}. n numbers × ${half + 1} sums: O(n · total) time, O(total) space.` });
  },
};

export const approaches = { recursion, sums };

/** Numbers whose total is even but no half can be made, so every branch is tried. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: sums, slot: 3 }],
  (n) => ({ nums: [...Array(n - 1).fill(2), 2 * n + 2] }),
  [3, 5, 7, 9, 11],
);
