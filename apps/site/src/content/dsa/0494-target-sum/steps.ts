import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; target: number };
export const example: Input = { nums: [3, 1, 2], target: 0 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 4) return { error: "Use 1 to 4 numbers: 4 already makes 16 sign choices." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return { error: "Use whole numbers from 0 to 9." };
  if (!Number.isInteger(raw.target) || Math.abs(raw.target) > 40) return { error: "target must be a whole number from -40 to 40." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const sgn = (v: number) => (v < 0 ? `−${-v}` : `+${v}`);
const num = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

const signs: Approach<Input> = {
  id: "signs",
  name: "Try every sign",
  code: `function findTargetSumWays(nums, target)
    function signs(i, sum)
        if i = length(nums)
            return 1 if sum = target, else 0
        return signs(i + 1, sum + nums[i])
             + signs(i + 1, sum - nums[i])
    return signs(0, 0)
`,
  run({ nums, target }, t) {
    const tree = new CallTree(), n = nums.length;
    const label = new Map<string, string>();
    let found = 0, asked = 0;
    const go = (parent: string | null, i: number, sum: number, chosen: number[]) => {
      const id = tree.add(parent, parent ? sgn(chosen[chosen.length - 1]) : "0");
      label.set(id, `signs(${i}, ${sum})`);
      if (i === n) {
        const hit = sum === target;
        if (hit) found++;
        tree.log({ id, kind: hit ? "solution" : "prune", title: `${chosen.map(sgn).join(" ")} = ${num(sum)}`, line: 4, note: String(sum), vars: { sum, ways: found },
          message: hit ? `${chosen.map(sgn).join(" ")} = ${num(sum)}, the target: count 1 way (${found} so far).` : `${chosen.map(sgn).join(" ")} = ${num(sum)}, not ${num(target)}: 0 ways.` });
        return;
      }
      let ask: Ask = {};
      if (parent && asked < 3 && i < n) { asked++; const opts = [`${sum + nums[i]} and ${sum - nums[i]}`, `${sum + nums[i]} only`]; const o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `sum is ${sum} before nums[${i}] = ${nums[i]}. Which sums do the two branches carry on with?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      tree.log({ id, kind: "call", ...ask, title: parent ? `${chosen.map(sgn).join(" ")}` : "Start", line: 5, note: String(sum), vars: { i, sum },
        message: `${i ? `So far ${chosen.map(sgn).join(" ")} = ${sum}. ` : ""}nums[${i}] = ${nums[i]} can be added or subtracted: try both.` });
      go(id, i + 1, sum + nums[i], [...chosen, nums[i]]);
      go(id, i + 1, sum - nums[i], [...chosen, -nums[i]]);
    };
    go(null, 0, 0, []);
    tree.replay(t, {
      intro: { title: "Plan", line: 7, message: `Each number gets a + or a −. Branch on both for every number: 2^${n} = ${2 ** n} sign choices, then count the ones that hit ${target}.`, vars: { target } },
      finish: () => ({ title: "Answer", line: 7, message: `${found} way${found === 1 ? "" : "s"} to reach ${target}, after trying all 2ⁿ sign choices: O(2ⁿ).`, vars: { answer: found }, done: found ? "found" : "notfound" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const subset: Approach<Input> = {
  id: "subset",
  name: "Count subsets with DP",
  code: `function findTargetSumWays(nums, target)
    total ← sum of nums
    if total + target is odd or |target| > total
        return 0
    want ← (total + target) / 2  // the + side
    ways ← array of want + 1, all 0
    ways[0] ← 1  // the empty choice
    for each x in nums
        for s ← want down to x
            ways[s] += ways[s - x]
    return ways[want]
`,
  run({ nums, target }, t) {
    const total = nums.reduce((a, b) => a + b, 0);
    t.step({ title: "Plus and minus", line: 2, array: [...nums], vars: { total, target }, message: `Call P the numbers given + and M the rest. P + M = ${total} and P − M = ${target}, so P must add up to (${total} + ${target}) / 2. Count the subsets with that sum.` });
    if ((total + target) % 2 !== 0 || Math.abs(target) > total) {
      t.step({ title: "Impossible", line: 4, array: [...nums], vars: { answer: 0 }, done: "notfound", message: Math.abs(target) > total ? `Even all + or all − only reaches ±${total}: 0 ways.` : `${total} + ${target} is odd, so no subset can add up to half of it: 0 ways.` });
      return;
    }
    const want = (total + target) / 2;
    const ways = Array(want + 1).fill(0); ways[0] = 1;
    const lab = ways.map((_, s) => `sum ${s}`);
    t.step({ title: `Want ${want}`, line: 7, array: [...ways], labels: lab, tones: { 0: "found" }, vars: { want }, message: `ways[s] counts the subsets so far that add up to s. Before any number, only the empty subset exists: ways[0] = 1.` });
    let asked = 0;
    nums.forEach((x, k) => {
      const before = [...ways];
      const tones: Record<number, Tone> = {};
      for (let s = want; s >= x; s--) { t.op(); if (ways[s - x]) { ways[s] += ways[s - x]; tones[s] = "found"; } }
      let ask: Ask = {};
      if (asked < 2 && k > 0 && want >= x) { asked++; const right = `${ways[want]}`, wrong = `${before[want]}` === right ? `${ways[want] + 1}` : `${before[want]}`; const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `ways[${want}] is ${before[want]} and ways[${want - x}] is ${before[want - x]}. After adding ${x}, what is ways[${want}]?`, options: o2, answer: o2.indexOf(right) } }; }
      t.step({ ...ask, title: `Add ${x}`, line: 10, array: [...ways], labels: lab, tones, vars: { x },
        message: `Every subset that made s − ${x} can take ${x} too and make s. Going from s = ${want} down so each ${x} is used once: ${Object.keys(tones).length ? Object.keys(tones).map((s) => `ways[${s}] = ${ways[Number(s)]}`).join(", ") : "nothing changes"}.` });
    });
    t.step({ title: "Answer", line: 11, array: [...ways], labels: lab, tones: { [want]: "found" }, vars: { answer: ways[want] }, done: ways[want] ? "found" : "notfound", message: `${ways[want]} subset${ways[want] === 1 ? "" : "s"} add up to ${want}, so ${ways[want]} sign choice${ways[want] === 1 ? "" : "s"} reach ${target}. O(n · want) time, O(want) space.` });
  },
};

export const approaches = { signs, subset };

export const growth = measureGrowth(
  [{ approach: signs, slot: 1 }, { approach: subset, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3) + 1), target: n % 2 }),
  [4, 8, 12, 16],
);
