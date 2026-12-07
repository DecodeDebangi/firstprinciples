import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; multipliers: number[] };
export const example: Input = { nums: [4, -3, 8, 1], multipliers: [1, 2, -1] };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "multipliers", label: "multipliers", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { nums, multipliers: m } = raw;
  if (nums.length < 1 || nums.length > 8) return { error: "Use 1 to 8 numbers in nums." };
  if (m.length < 1 || m.length > Math.min(4, nums.length)) return { error: "Use 1 to 4 multipliers, and no more than nums has numbers." };
  if ([...nums, ...m].some((x) => !Number.isInteger(x) || Math.abs(x) > 20)) return { error: "Use whole numbers from -20 to 20." };
  return { input: { nums, multipliers: m } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
/** nums with the taken ends greyed and the two candidates lit. */
const numsPanel = (nums: number[], i: number, left: number, mult: number[]) => {
  const r = nums.length - 1 - (i - left), tones: Record<string, Tone> = {};
  nums.forEach((_, k) => { if (k < left || k > r) tones[`0,${k}`] = "discard"; });
  if (i < mult.length) { tones[`0,${left}`] = "compare"; tones[`0,${r}`] = "compare"; }
  return { title: i < mult.length ? `nums (next multiplier ${mult[i]})` : "nums", rows: [nums], colLabels: nums.map((_, k) => k), dense: true, tones };
};

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try both ends",
  code: `function maximumScore(nums, mult)
    return best(0, 0)
function best(i, left)  // i used; left from left
    if i = m
        return 0
    r ← n - 1 - (i - left)  // next on the right
    a ← nums[left] * mult[i]
    takeL ← a + best(i + 1, left + 1)
    b ← nums[r] * mult[i]
    takeR ← b + best(i + 1, left)
    return max(takeL, takeR)
`,
  run({ nums, multipliers: mult }, t) {
    const m = mult.length, n = nums.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, left: number): number => {
      calls++;
      const id = tree.add(parent, `${i},${left}`);
      label.set(id, `best(${i}, ${left})`);
      const again = seen.has(`${i},${left}`);
      seen.add(`${i},${left}`);
      const panel = numsPanel(nums, i, left, mult);
      if (i === m) {
        tree.log({ id, kind: again ? "prune" : "call", line: 5, title: "All used", note: "0", grid: panel, vars: { i, left, returns: 0 }, message: `${again ? "Reached again. " : ""}Every multiplier is used: nothing more to add.` });
        return 0;
      }
      const r = n - 1 - (i - left), a = nums[left] * mult[i], b = nums[r] * mult[i];
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `best(${i}, ${left})`, grid: panel, vars: { i, left, r },
        message: `${again ? `best(${i}, ${left}) again: the same ends, reached by another order, worked out from scratch. ` : ""}Multiplier ${mult[i]} goes on the left end, ${nums[left]} (${a}), or the right end, ${nums[r]} (${b}). Try the left first.` });
      const L = a + go(id, i + 1, left + 1);
      const R = b + go(id, i + 1, left);
      const v = Math.max(L, R);
      let ask: Ask = {};
      if (asked < 2 && L !== R) { asked++; ask = { ask: { q: `Taking the left end scores ${L} in all, the right end ${R}. best(${i}, ${left})?`, ...pick(`${v}`, `${Math.min(L, R)}`, asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `best(${i}, ${left}) = ${v}`, note: String(v), ...ask, grid: panel, vars: { i, left, takeL: L, takeR: R, returns: v }, message: `Left: ${a} + ${L - a} = ${L}. Right: ${b} + ${R - b} = ${R}. Keep ${v}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: numsPanel(nums, 0, 0, mult), vars: { m }, message: `Use the multipliers in order; each one takes a number from either end of nums. After i turns with "left" of them from the left, the right end is fixed too, so best(i, left) says everything. Each node "i,left" is a call, with its best score under it.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `The best score is ${ans}, after ${calls} calls: 2 choices per multiplier, 2^m ways. Red calls were the same (i, left) reached in a different order.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table of (i, left)",
  code: `function maximumScore(nums, mult)
    dp ← (m + 1) × (m + 1) grid, all 0
    for i ← m - 1 down to 0
        for left ← i down to 0
            r ← n - 1 - (i - left)
            a ← nums[left] * mult[i]
            b ← nums[r] * mult[i]
            useL ← a + dp[i + 1][left + 1]
            useR ← b + dp[i + 1][left]
            dp[i][left] ← max(useL, useR)
    return dp[0][0]
`,
  run({ nums, multipliers: mult }, t) {
    const m = mult.length, n = nums.length;
    const dp: (number | string)[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, l) => (i === m && l <= m ? 0 : "")));
    const done: Record<string, Tone> = Object.fromEntries(Array.from({ length: m + 1 }, (_, l) => [`${m},${l}`, "settled" as Tone]));
    const board = (hl: Record<string, Tone>) => ({ rows: [["", ...Array.from({ length: m + 1 }, (_, l) => `L${l}`)], ...dp.map((row, i) => [`i${i}`, ...row])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, v]; })) });
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: board({}), grid: numsPanel(nums, 0, 0, mult), vars: { m },
      message: `dp[i][left] (row i, column L·left) is the best score still to come after i multipliers, "left" of them taken from the left. Row ${m} is all 0: nothing left to use. Fill the rows upwards.` });
    for (let i = m - 1; i >= 0; i--) for (let left = i; left >= 0; left--) {
      t.op();
      const r = n - 1 - (i - left), a = nums[left] * mult[i], b = nums[r] * mult[i];
      const L = a + (dp[i + 1][left + 1] as number), R = b + (dp[i + 1][left] as number), v = Math.max(L, R);
      let ask: Ask = {};
      if (asked < 2 && L !== R) { asked++; ask = { ask: { q: `Left end: ${a} + ${dp[i + 1][left + 1]}. Right end: ${b} + ${dp[i + 1][left]}. dp[${i}][${left}]?`, ...pick(`${v}`, `${Math.min(L, R)}`, asked) } }; }
      dp[i][left] = v;
      t.step({ ...ask, title: `dp[${i}][${left}] = ${v}`, key: i === 0, line: 10, array: [], board: board({ [`${i},${left}`]: "found", [`${i + 1},${left + 1}`]: L >= R ? "compare" : "visited", [`${i + 1},${left}`]: R > L ? "compare" : "visited" }), grid: numsPanel(nums, i, left, mult), vars: { i, left, useL: L, useR: R },
        message: `Multiplier ${mult[i]}: the left end ${nums[left]} gives ${a} + ${dp[i + 1][left + 1]} = ${L}; the right end ${nums[r]} gives ${b} + ${dp[i + 1][left]} = ${R}. Keep ${v}.` });
      done[`${i},${left}`] = "settled";
    }
    t.step({ title: `Answer ${dp[0][0]}`, line: 11, array: [], board: board({ "0,0": "found" }), grid: numsPanel(nums, 0, 0, mult), vars: { answer: dp[0][0] }, done: "found",
      message: `dp[0][0] = ${dp[0][0]}: the best score from the start. About m² / 2 cells, each in O(1): O(m²) time and space, whatever the length of nums.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (m) => ({ nums: Array.from({ length: m + 2 }, (_, k) => ((k * 7) % 11) - 5), multipliers: Array.from({ length: m }, (_, k) => ((k * 5) % 7) - 3) }),
  [2, 4, 6, 8, 10, 12],
);
