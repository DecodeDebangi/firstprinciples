import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { dpGrid } from "../../concepts/55-one-dimensional-dp/steps";

export type Input = { nums: number[]; target: number };

export const example: Input = { nums: [1, 3, 4], target: 5 };

export const fields: InputField[] = [
  { key: "nums", label: "nums (distinct)", kind: "numbers" },
  { key: "target", label: "target", kind: "number" },
];

/** Calls the plain recursion makes. */
export function callsFor(nums: number[], target: number) {
  const memo = new Map<number, number>();
  const c = (a: number): number => { if (a === 0) return 1; if (memo.has(a)) return memo.get(a)!; let s = 1; for (const x of nums) if (x <= a) s += c(a - x); memo.set(a, s); return s; };
  return c(target);
}

export function prepare(raw: Input): Prepared<Input> {
  const c = raw.nums;
  if (!c.length || c.length > 4) return { error: "Use 1 to 4 numbers." };
  if (c.some((x) => !Number.isInteger(x) || x < 1 || x > 20)) return { error: "Numbers are whole numbers from 1 to 20." };
  if (new Set(c).size !== c.length) return { error: "The numbers must be distinct." };
  if (!Number.isInteger(raw.target) || raw.target < 1 || raw.target > 12) return { error: "Use a target from 1 to 12 so the table fits." };
  const k = callsFor(c, raw.target);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Try a smaller target or bigger numbers.` };
  return { input: { nums: [...c].sort((a, b) => a - b), target: raw.target } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: try each number first",
  code: `function combinationSum4(nums, target)
    return ways(target)
function ways(t)  // sequences adding to t
    if t = 0
        return 1  // the empty sequence
    count ← 0
    for each x in nums  // x goes first
        if x ≤ t
            count += ways(t - x)
    return count
`,
  run({ nums, target }, t) {
    const tree = new CallTree(), seen = new Set<number>(), label = new Map<string, string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, a: number): number => {
      const id = tree.add(parent, a);
      label.set(id, `ways(${a})`);
      if (a === 0) { tree.log({ id, kind: "solution", line: 5, title: "0: 1 way", note: "1", vars: { t: a, returns: 1 }, message: "The numbers so far add up exactly: that's one complete sequence. Return 1." }); return 1; }
      const again = seen.has(a);
      seen.add(a);
      if (again) repeats++;
      const fit = nums.filter((x) => x <= a);
      tree.log({ id, kind: again ? "prune" : "call", line: fit.length ? 9 : 10, title: `ways(${a})`, vars: { t: a },
        message: `${again ? `${a} again, counted from scratch a second time. ` : ""}${fit.length ? `A sequence adding to ${a} starts with ${fit.join(", ")}. Count the sequences after each first number.` : `Every number is bigger than ${a}: no sequence fits. Return 0.`}` });
      if (!fit.length) return 0;
      const parts = fit.map((x) => ({ x, r: go(id, a - x) }));
      const v = parts.reduce((s, p) => s + p.r, 0);
      let ask: Ask = {};
      if (parts.length > 1 && asked < 2) {
        asked++;
        const o = [`${v}`, `${Math.max(...parts.map((p) => p.r))}`, `${v + 1}`].filter((x, k, arr) => arr.indexOf(x) === k);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `${parts.map((p) => `Starting with ${p.x} leaves ${p.r} way${p.r === 1 ? "" : "s"}`).join("; ")}. How many sequences add to ${a}?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      tree.log({ id, kind: "call", line: 10, title: `ways(${a}) = ${v}`, note: String(v), ...ask, vars: { t: a, returns: v },
        message: `${parts.map((p) => `first ${p.x}: ${p.r}`).join(", ")}. Different first numbers make different sequences, so add: ${v}.` });
      return v;
    };
    const ans = go(null, target);
    tree.replay(t, {
      intro: { line: 2, title: "Start", vars: { nums: nums.join(", "), target },
        message: `Count the sequences of numbers from [${nums.join(", ")}] (each usable any number of times) that add to ${target}. Order matters: 1 + 3 and 3 + 1 are different. Pick the first number, then count the ways to finish. The number under each node is its count.` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, vars: { answer: ans }, done: ans ? "found" : "notfound",
        message: `${ans} sequence${ans === 1 ? "" : "s"} add to ${target}. But ${tree.nodes.length} calls answered only ${seen.size + 1} different totals${repeats ? `; ${repeats} were repeats (red)` : ""}. The calls grow exponentially with the target.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table for every total up to the target",
  code: `function combinationSum4(nums, target)
    dp ← array of target + 1, all 0
    dp[0] ← 1  // the empty sequence
    for a ← 1 to target  // totals on the outside
        for each x in nums  // last number x
            if x ≤ a
                dp[a] += dp[a - x]
    return dp[target]
`,
  run({ nums, target }, t) {
    const totals = Array.from({ length: target + 1 }, (_, i) => i), dp = Array(target + 1).fill(0) as number[];
    dp[0] = 1;
    const g = (upTo: number, tones: Record<string, Tone> = {}) => dpGrid(totals, dp.map((v, k) => (k <= upTo ? v : "?")), tones, ["total", "ways"]);
    t.step({ title: "dp[0] = 1", line: 3, array: [], grid: g(0, { "1,0": "found" }), vars: { nums: nums.join(", ") },
      message: `dp[a] counts the ordered sequences that add to a. dp[0] = 1: the empty sequence. For each total, every number that fits could be the last one, leaving a − x, which already has its count.` });
    let asked = 0;
    for (let a = 1; a <= target; a++) {
      const fit = nums.filter((x) => { t.op(); return x <= a; });
      const v = fit.reduce((s, x) => s + dp[a - x], 0);
      let ask: Ask = {};
      if (fit.length > 1 && asked < 2) {
        asked++;
        const o = [`${v}`, `${Math.max(...fit.map((x) => dp[a - x]))}`, `${v + 1}`].filter((x, k, arr) => arr.indexOf(x) === k);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Total ${a}: ${fit.map((x) => `dp[${a - x}] = ${dp[a - x]}`).join(", ")}. What's dp[${a}]?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      dp[a] = v;
      t.step({ ...ask, title: `dp[${a}] = ${v}`, line: 7, array: [], grid: g(a, { ...Object.fromEntries(fit.map((x) => [`1,${a - x}`, "compare" as Tone])), [`1,${a}`]: v ? "found" : "miss" }), vars: { a, [`dp[${a}]`]: v },
        message: fit.length ? `Total ${a}, ending with ${fit.map((x) => `${x}: dp[${a - x}] = ${dp[a - x]}`).join("; ")}. Sum: ${v}.` : `Total ${a}: every number is bigger, so 0.` });
    }
    const ans = dp[target];
    t.step({ title: `Answer ${ans}`, line: 8, array: [], grid: g(target, { [`1,${target}`]: ans ? "found" : "miss" }), vars: { answer: ans }, done: ans ? "found" : "notfound",
      message: `dp[${target}] = ${ans}. Each of the ${target} totals tried each of the ${nums.length} numbers once: O(target · k) time, O(target) space.` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ nums: [1, 2, 3], target: n }),
  [4, 6, 8, 10, 12],
);
