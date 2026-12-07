import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [6, 1, 1, 5, 7] };

export const fields: InputField[] = [{ key: "nums", label: "money in each house (in a circle)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 7) return { error: "Use 1 to 7 houses so the animation fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Amounts are whole numbers from 0 to 99." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const subsets: Approach<Input> = {
  id: "subsets",
  name: "Try every allowed set",
  code: `function rob(nums)
    n ← length(nums), best ← 0
    for each set of houses
        if no two chosen houses are neighbours
            // the last and first are neighbours
            best ← max(best, sum of the set)
    return best
`,
  run({ nums }, t) {
    const n = nums.length;
    let best = 0, bestSet: number[] = [];
    t.step({ title: "Start", line: 2, array: nums, vars: { best },
      message: "The houses stand in a circle, so the last house is next to the first. Try every set of houses; keep those with no two neighbours, and the best total among them." });
    for (let m = 1; m < 1 << n; m++) {
      t.op();
      const set = Array.from({ length: n }, (_, i) => i).filter((i) => m & (1 << i));
      const ok = set.every((i) => !(m & (1 << ((i + 1) % n))) || n === 1);
      if (!ok) continue;
      const sum = set.reduce((s, i) => s + nums[i], 0);
      const better = sum > best;
      if (better) { best = sum; bestSet = set; }
      t.step({ title: `{${set.join(", ")}}: ${sum}`, key: better, line: 6, array: nums, tones: Object.fromEntries(set.map((i) => [i, (better ? "found" : "active") as Tone])), vars: { sum, best },
        message: `Houses ${set.join(", ")}: no two are neighbours. Total ${set.map((i) => nums[i]).join(" + ")} = ${sum}. ${better ? "A new best." : `Not more than ${best}.`}` });
    }
    t.step({ title: `Answer ${best}`, line: 7, array: nums, tones: Object.fromEntries(bestSet.map((i) => [i, "found" as Tone])), vars: { answer: best }, done: "found",
      message: `The best is ${best}, from houses ${bestSet.join(", ")}. But all 2ⁿ sets were looked at: exponential.` });
  },
};

const twoLines: Approach<Input> = {
  id: "twoLines",
  name: "Two straight rows",
  code: `function rob(nums)
    if length(nums) = 1
        return nums[0]
    // skip the last house, or skip the first
    skipLast ← line(nums[0..n - 2])
    skipFirst ← line(nums[1..n - 1])
    return max(skipLast, skipFirst)
function line(h)  // houses in a straight row
    a ← 0, b ← 0  // best up to two back, one back
    for each x in h
        a, b ← b, max(b, a + x)
    return b
`,
  run({ nums }, t) {
    const n = nums.length;
    if (n === 1) {
      t.step({ title: `Answer ${nums[0]}`, line: 3, array: nums, tones: { 0: "found" }, vars: { answer: nums[0] }, done: "found", message: `One house: rob it for ${nums[0]}.` });
      return;
    }
    let asked = 0;
    t.step({ title: "Break the circle", line: 5, array: nums, vars: {},
      message: `The first and last houses can't both be robbed. So either skip the last house (houses 0 to ${n - 2} form a straight row) or skip the first (houses 1 to ${n - 1}). Solve each row like the ordinary House Robber and take the better.` });
    const run = (lo: number, hi: number, name: string) => {
      let a = 0, b = 0;
      const off: Record<number, Tone> = Object.fromEntries(Array.from({ length: n }, (_, i) => [i, "discard" as Tone]).filter(([i]) => (i as number) < lo || (i as number) > hi));
      for (let i = lo; i <= hi; i++) {
        t.op();
        const x = nums[i], take = a + x, keep = b;
        const v = Math.max(keep, take);
        let ask: Ask = {};
        if (asked < 3 && i > lo + 1) { asked++; const right = take > keep ? `Rob it: ${take}` : `Skip it: ${keep}`; const wrong = take > keep ? `Skip it: ${keep}` : `Rob it: ${take}`; if (take !== keep) { const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `${name}, house ${i} has ${x}. Best one back is ${b}; best two back is ${a}. Rob it or skip it?`, options: opts, answer: opts.indexOf(right) } }; } }
        [a, b] = [b, v];
        t.step({ ...ask, title: `${name}: house ${i} → ${b}`, line: 11, array: nums, pointers: { i }, range: [lo, hi], tones: { ...off, [i]: take > keep ? "found" : "miss" }, vars: { a, b },
          message: `House ${i} (${x}): rob it for the best two back + ${x} = ${take}; or skip it and keep ${keep}. Best of these rows so far: ${b}.` });
      }
      return b;
    };
    const r1 = run(0, n - 2, "Without the last");
    const r2 = run(1, n - 1, "Without the first");
    const ans = Math.max(r1, r2);
    t.step({ title: `max(${r1}, ${r2})`, key: true, line: 7, array: nums, vars: { "without last": r1, "without first": r2 }, message: `Without the last house: ${r1}. Without the first: ${r2}. The answer is the larger, ${ans}.` });
    t.step({ title: `Answer ${ans}`, line: 7, array: nums, vars: { answer: ans }, done: "found", message: `${ans}. Two passes of O(n): O(n) time, O(1) space.` });
  },
};

export const approaches = { subsets, twoLines };

export const growth = measureGrowth(
  [{ approach: subsets, slot: 1 }, { approach: twoLines, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7) % 10) }),
  [4, 6, 8, 10, 12],
);
