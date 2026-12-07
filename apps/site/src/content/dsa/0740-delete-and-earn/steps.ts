import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [3, 4, 2, 4, 1, 3] };

export const fields: InputField[] = [{ key: "nums", label: "nums (1 to 5)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 9) return { error: "Use 1 to 9 numbers so the animation fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 1 || x > 5)) return { error: "Use values from 1 to 5, so the call tree stays small." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const earnOf = (nums: number[], t?: { op(): void }) => {
  const e = Array(Math.max(...nums) + 1).fill(0);
  for (const x of nums) { t?.op(); e[x] += x; }
  return e;
};
const earnGrid = (earn: number[], tones: Record<string, Tone> = {}, best?: (number | string)[]) => ({ title: best ? "earn[v] and best up to v" : "earn[v]: total if you take every v", rows: best ? [earn, best] : [earn], rowLabels: best ? ["earn", "best"] : undefined, colLabels: earn.map((_, v) => v), tones });

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion over values",
  code: `function deleteAndEarn(nums)
    earn ← array of max(nums) + 1, all 0
    for each x in nums
        earn[x] += x  // take every x together
    return best(max(nums))
function best(v)  // the most from values 0 to v
    if v ≤ 1
        return earn[v]
    return max(best(v - 1), best(v - 2) + earn[v])
`,
  run({ nums }, t) {
    const earn = earnOf(nums, t), top = earn.length - 1;
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, v: number): number => {
      const id = tree.add(parent, v);
      label.set(id, `best(${v})`);
      if (v <= 1) {
        tree.log({ id, kind: "call", line: 8, title: `best(${v}) = ${earn[v]}`, note: String(earn[v]), grid: earnGrid(earn, { [`0,${v}`]: "found" }), vars: { v, returns: earn[v] }, message: `Up to value ${v}: just take earn[${v}] = ${earn[v]}.` });
        return earn[v];
      }
      const again = seen.has(v);
      seen.add(v);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `best(${v})`, grid: earnGrid(earn, { [`0,${v}`]: "active" }), vars: { v }, message: `${again ? `best(${v}) again, from scratch. ` : ""}Value ${v}: skip it (best(${v - 1})), or take all the ${v}s for ${earn[v]}, which wipes out every ${v - 1} (best(${v - 2}) + ${earn[v]}).` });
      const skip = go(id, v - 1), take = go(id, v - 2) + earn[v];
      const r = Math.max(skip, take);
      let ask: Ask = {};
      if (asked < 2 && skip !== take) { asked++; const right = take > skip ? `Take: ${take}` : `Skip: ${skip}`, wrong = take > skip ? `Skip: ${skip}` : `Take: ${take}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Skipping value ${v} gives ${skip}; taking it gives ${take}. Which does best(${v}) return?`, options: opts, answer: opts.indexOf(right) } }; }
      tree.log({ id, kind: "call", line: 9, title: `best(${v}) = ${r}`, note: String(r), ...ask, grid: earnGrid(earn, { [`0,${v}`]: take > skip ? "found" : "miss" }), vars: { v, skip, take, returns: r }, message: `Skip ${v}: ${skip}. Take ${v}: ${take - earn[v]} + ${earn[v]} = ${take}. Return ${r}.` });
      return r;
    };
    const ans = go(null, top);
    tree.replay(t, {
      intro: { line: 4, title: "Points per value", grid: earnGrid(earn), message: `Taking one ${nums[0]} deletes every ${nums[0] - 1} and ${nums[0] + 1}, so once you take a value you may as well take all its copies. earn[v] is what all the v's are worth. Now neighbouring values can't both be taken: House Robber over values.`, vars: {} },
      finish: (g) => ({ line: 5, title: `Answer ${ans}`, grid: g, message: `The most is ${ans}. But ${tree.nodes.length} calls answered ${top + 1} questions${repeats ? `; ${repeats} repeat${repeats === 1 ? "" : "s"} (red)` : ""}: exponential in the largest value.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const sweep: Approach<Input> = {
  id: "sweep",
  name: "House Robber over values",
  code: `function deleteAndEarn(nums)
    earn ← array of max(nums) + 1, all 0
    for each x in nums
        earn[x] += x  // take every x together
    a ← 0, b ← 0  // best up to v - 2, v - 1
    for v ← 0 to max(nums)
        a, b ← b, max(b, a + earn[v])
    return b
`,
  run({ nums }, t) {
    const earn = earnOf(nums, t);
    const best: (number | string)[] = earn.map(() => "");
    let a = 0, b = 0, asked = 0;
    t.step({ title: "Points per value", line: 4, array: nums, grid: earnGrid(earn, {}, best), vars: {},
      message: `Taking a value deletes its neighbours, so take all copies at once: earn[v] = v × (how many v's). Values next to each other can't both be taken, exactly like neighbouring houses.` });
    for (let v = 0; v < earn.length; v++) {
      t.op();
      const take = a + earn[v], skip = b;
      let ask: Ask = {};
      if (asked < 3 && v > 1 && take !== skip) { asked++; const right = take > skip ? `Take: ${take}` : `Skip: ${skip}`, wrong = take > skip ? `Skip: ${skip}` : `Take: ${take}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Value ${v} is worth ${earn[v]}. Best up to ${v - 1} is ${b}, up to ${v - 2} is ${a}. Take or skip?`, options: opts, answer: opts.indexOf(right) } }; }
      [a, b] = [b, Math.max(skip, take)];
      best[v] = b;
      t.step({ ...ask, title: `Value ${v}: ${b}`, key: take > skip, line: 7, array: nums, tones: Object.fromEntries(nums.map((x, i) => [i, x === v ? (take > skip ? "found" : "miss") : null]).filter(([, tn]) => tn)), grid: earnGrid(earn, { [`0,${v}`]: take > skip ? "found" : "miss", [`1,${v}`]: "found" }, best), vars: { a, b },
        message: `Take ${v}: ${take - earn[v]} + ${earn[v]} = ${take}. Skip it: ${skip}. Best up to ${v}: ${b}.` });
    }
    t.step({ title: `Answer ${b}`, line: 8, array: nums, grid: earnGrid(earn, {}, best), vars: { answer: b }, done: "found",
      message: `${b} points. O(n) to fill earn, then one pass over values: O(n + m), m the largest value.` });
  },
};

export const approaches = { recurse, sweep };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: sweep, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i + 1) }),
  [4, 8, 12, 16, 20],
);
