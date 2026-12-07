import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [2, 4, 1, 1, 1, 3, 1, 1] };

export const fields: InputField[] = [{ key: "nums", label: "nums (max jump from each spot)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const { nums } = raw;
  if (!nums.length || nums.length > 10) return { error: "Use 1 to 10 numbers so the animation fits." };
  if (nums.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return { error: "Jump lengths are whole numbers from 0 to 9." };
  let far = 0;
  for (let i = 0; i < nums.length - 1; i++) { if (i > far) break; far = Math.max(far, i + nums[i]); }
  if (far < nums.length - 1 && nums.length > 1) return { error: "The last spot must be reachable (the problem promises it)." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const fmt = (x: number) => (x === Infinity ? "∞" : x);

const dp: Approach<Input> = {
  id: "dp",
  name: "Fewest jumps to every spot",
  code: `function jump(nums)
    n ← length(nums)
    best ← array of n, all ∞
    best[0] ← 0
    for i ← 0 to n - 1
        for j ← i + 1 to min(i + nums[i], n - 1)
            best[j] ← min(best[j], best[i] + 1)
    return best[n - 1]
`,
  run({ nums }, t) {
    const n = nums.length, best = Array(n).fill(Infinity);
    best[0] = 0;
    const panel = (tones: Record<string, Tone> = {}) => ({ title: "best[i]: fewest jumps to reach i", rows: [best.map(fmt)], colLabels: best.map((_, i) => i), tones });
    t.step({ title: "best[0] = 0", line: 4, array: nums, grid: panel({ "0,0": "found" }), vars: {},
      message: "best[i] is the fewest jumps that reach spot i. The start needs 0. From each spot, every spot within its jump can be reached with one more jump." });
    for (let i = 0; i < n; i++) {
      const last = Math.min(i + nums[i], n - 1);
      const improved: number[] = [];
      for (let j = i + 1; j <= last; j++) { t.op(); if (best[i] + 1 < best[j]) { best[j] = best[i] + 1; improved.push(j); } }
      const hl: Record<string, Tone> = { [`0,${i}`]: "compare" };
      for (let j = i + 1; j <= last; j++) hl[`0,${j}`] = improved.includes(j) ? "found" : "miss";
      t.step({ title: `From ${i}`, line: 7, array: nums, pointers: { i }, range: last > i ? [i + 1, last] : undefined, tones: { [i]: "active" }, grid: panel(hl), vars: { i, "best[i]": fmt(best[i]) },
        message: last > i ? `From ${i} (reached in ${best[i]}), jumps reach ${i + 1} to ${last}, in ${best[i] + 1}. ${improved.length ? `That improves ${improved.join(", ")}.` : "None of them improves."}` : `From ${i} nothing new is in reach.` });
    }
    t.step({ title: `Answer ${best[n - 1]}`, line: 8, array: nums, grid: panel({ [`0,${n - 1}`]: "found" }), vars: { answer: best[n - 1] }, done: "found",
      message: `The last spot needs ${best[n - 1]} jump${best[n - 1] === 1 ? "" : "s"}. Each spot tried every spot in its reach: O(n²) when jumps are long.` });
  },
};

const greedy: Approach<Input> = {
  id: "greedy",
  name: "Jump by levels",
  code: `function jump(nums)
    jumps ← 0, end ← 0, far ← 0
    for i ← 0 to length(nums) - 2
        far ← max(far, i + nums[i])
        if i = end  // the edge of this jump's reach
            jumps += 1
            end ← far
    return jumps
`,
  run({ nums }, t) {
    const n = nums.length;
    let jumps = 0, end = 0, far = 0, asked = 0, start = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: nums, vars: { jumps, end, far },
      message: "Think in levels: spots reachable with 0 jumps (just spot 0), with 1 jump, with 2… Walk through the current level, tracking the farthest any of its spots can reach; that's where the next level ends." });
    for (let i = 0; i < n - 1; i++) {
      t.op();
      const f0 = far;
      far = Math.max(far, i + nums[i]);
      const edge = i === end;
      let ask: Ask = {};
      if (asked < 3 && i > 0) { asked++; const o = [`${far}`, `${far === f0 ? i + nums[i] : f0}`].filter((x, k, a) => a.indexOf(x) === k); if (o.length === 2) { const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `far is ${f0}. Spot ${i} can jump ${nums[i]}. What is far now?`, options: opts, answer: opts.indexOf(o[0]) } }; } }
      done[i] = "visited";
      if (edge) { jumps++; end = far; }
      t.step({ ...ask, title: edge ? `Edge at ${i}: jump ${jumps}` : `Spot ${i}: far ${far}`, key: edge, line: edge ? 7 : 4, array: nums, pointers: { i }, range: edge ? [i + 1, end] : [start, end], tones: { ...done, [i]: edge ? "found" : "active" }, vars: { jumps, end, far },
        message: `${i} + ${nums[i]} = ${i + nums[i]}, so far is ${far}.${edge ? ` Spot ${i} is the last spot this many jumps can reach, so one more jump is needed: jump ${jumps} reaches up to ${end}.` : ""}` });
      if (edge) start = i + 1;
    }
    t.step({ title: `Answer ${jumps}`, line: 8, array: nums, tones: done, vars: { answer: jumps }, done: "found",
      message: `${jumps} jump${jumps === 1 ? "" : "s"}. Each spot looked at once: O(n) time, O(1) space.` });
  },
};

export const approaches = { dp, greedy };

export const growth = measureGrowth(
  [{ approach: dp, slot: 1 }, { approach: greedy, slot: 2 }],
  (n) => ({ nums: Array(n).fill(n) }),
  [8, 16, 32, 64, 128],
);
