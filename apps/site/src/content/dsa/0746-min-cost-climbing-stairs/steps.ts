import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { cost: number[] };

export const example: Input = { cost: [3, 1, 4, 2] };

export const fields: InputField[] = [{ key: "cost", label: "cost of each step", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.cost.length < 2 || raw.cost.length > 5) return { error: "Use 2 to 5 steps: 6 already makes the call tree 25 calls." };
  if (raw.cost.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Costs are whole numbers from 0 to 99." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const choiceAsk = (q: string, right: string, wrong: string, asked: number): Ask => {
  const o = right === wrong ? [right, `${Number(right) + 1}`] : [right, wrong];
  const opts = asked % 2 ? o : [...o].reverse();
  return { ask: { q, options: opts, answer: opts.indexOf(right) } };
};

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function minCostClimbingStairs(cost)
    return reach(length(cost))  // the top
function reach(i)  // cheapest way to stand on i
    if i ≤ 1
        return 0  // you may start on 0 or 1
    one ← reach(i - 1) + cost[i - 1]
    two ← reach(i - 2) + cost[i - 2]
    return min(one, two)
`,
  run({ cost }, t) {
    const n = cost.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number): number => {
      const id = tree.add(parent, i);
      label.set(id, `reach(${i})`);
      if (i <= 1) {
        tree.log({ id, kind: "call", line: 5, title: `reach(${i}) = 0`, note: "0", vars: { i, returns: 0 }, message: `You may start on step ${i} for free: return 0.` });
        return 0;
      }
      const again = seen.has(i);
      seen.add(i);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `reach(${i})`, vars: { i }, message: `${again ? `reach(${i}) again, worked out from scratch a second time. ` : ""}Step ${i}${i === n ? " (the top)" : ""} is reached from step ${i - 1}, paying ${cost[i - 1]}, or from step ${i - 2}, paying ${cost[i - 2]}. Find both.` });
      const a = go(id, i - 1) + cost[i - 1], b = go(id, i - 2) + cost[i - 2];
      const v = Math.min(a, b);
      const ask = asked < 2 ? (asked++, choiceAsk(`Via step ${i - 1} costs ${a}; via step ${i - 2} costs ${b}. What does reach(${i}) return?`, `${v}`, `${Math.max(a, b)}`, asked)) : {};
      tree.log({ id, kind: "call", line: 8, title: `reach(${i}) = ${v}`, note: String(v), ...ask, vars: { i, one: a, two: b, returns: v }, message: `From ${i - 1}: ${a - cost[i - 1]} + ${cost[i - 1]} = ${a}. From ${i - 2}: ${b - cost[i - 2]} + ${cost[i - 2]} = ${b}. The cheaper is ${v}.` });
      return v;
    };
    const ans = go(null, n);
    tree.replay(t, {
      intro: { line: 2, title: "Start", message: `The top is one past the last step, step ${n}. To stand on step i you came from i - 1 or i - 2, paying that step's cost. Each node is a call reach(i); the number under it is the cheapest cost.`, vars: {} },
      finish: () => ({ line: 2, title: `Answer ${ans}`, message: `The top costs ${ans}. But ${tree.nodes.length} calls answered only ${n + 1} different questions${repeats ? `; ${repeats} call${repeats === 1 ? " was a repeat" : "s were repeats"} (red)` : ""}: exponential growth.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table",
  code: `function minCostClimbingStairs(cost)
    n ← length(cost)
    best ← array of n + 1, all 0  // 0, 1 are free
    for i ← 2 to n
        one ← best[i - 1] + cost[i - 1]
        two ← best[i - 2] + cost[i - 2]
        best[i] ← min(one, two)
    return best[n]
`,
  run({ cost }, t) {
    const n = cost.length, best = Array(n + 1).fill(0);
    const panel = (i: number, tones: Record<string, Tone> = {}) => ({ title: "best[i]: cheapest to stand on step i", rows: [best.map((v, k) => (k <= i ? v : "?"))], colLabels: best.map((_, k) => (k === n ? "top" : k)), tones });
    t.step({ title: "best[0], best[1] = 0", line: 3, array: cost, grid: panel(1, { "0,0": "settled", "0,1": "settled" }), vars: {},
      message: `best[i] is the cheapest cost to stand on step i; the top is step ${n}. Starting on step 0 or 1 is free. Fill the rest left to right.` });
    let asked = 0;
    for (let i = 2; i <= n; i++) {
      t.op();
      const a = best[i - 1] + cost[i - 1], b = best[i - 2] + cost[i - 2];
      best[i] = Math.min(a, b);
      const ask = asked < 3 && i > 2 ? (asked++, choiceAsk(`From step ${i - 1}: ${best[i - 1]} + ${cost[i - 1]}. From step ${i - 2}: ${best[i - 2]} + ${cost[i - 2]}. What is best[${i}]?`, `${best[i]}`, `${Math.max(a, b)}`, asked)) : {};
      t.step({ ...ask, title: `best[${i === n ? "top" : i}] = ${best[i]}`, key: i === n, line: 7, array: cost, tones: { [i - 1]: a <= b ? "found" : "compare", [i - 2]: a <= b ? "compare" : "found" }, grid: panel(i, { [`0,${i}`]: "found", [`0,${a <= b ? i - 1 : i - 2}`]: "compare" }), vars: { one: a, two: b },
        message: `From step ${i - 1}: ${best[i - 1]} + ${cost[i - 1]} = ${a}. From step ${i - 2}: ${best[i - 2]} + ${cost[i - 2]} = ${b}. Cheaper: ${best[i]}.` });
    }
    t.step({ title: `Answer ${best[n]}`, line: 8, array: cost, grid: panel(n, { [`0,${n}`]: "found" }), vars: { answer: best[n] }, done: "found",
      message: `Reaching the top costs ${best[n]}. One step per stair: O(n) time, O(n) space.` });
  },
};

const twoVars: Approach<Input> = {
  id: "twoVars",
  name: "Keep only the last two",
  code: `function minCostClimbingStairs(cost)
    a ← 0, b ← 0  // best for steps i - 2 and i - 1
    for i ← 2 to length(cost)
        c ← min(b + cost[i - 1], a + cost[i - 2])
        a, b ← b, c
    return b
`,
  run({ cost }, t) {
    let a = 0, b = 0;
    t.step({ title: "a 0, b 0", line: 2, array: cost, vars: { a, b },
      message: "Each best only uses the two before it, so keep two numbers: a and b, the cheapest costs to stand on the last two steps." });
    for (let i = 2; i <= cost.length; i++) {
      t.op();
      const c = Math.min(b + cost[i - 1], a + cost[i - 2]);
      const [a0, b0] = [a, b];
      [a, b] = [b, c];
      t.step({ title: `Step ${i}: ${c}`, line: 5, array: cost, pointers: { i: i - 1 }, tones: { [i - 1]: "compare", [i - 2]: "compare" }, vars: { a, b },
        message: `Cheapest to stand on ${i === cost.length ? "the top" : `step ${i}`}: min(${b0} + ${cost[i - 1]}, ${a0} + ${cost[i - 2]}) = ${c}. Slide along: a, b become ${a}, ${b}.` });
    }
    t.step({ title: `Answer ${b}`, line: 6, array: cost, vars: { answer: b }, done: "found", message: `The top costs ${b}. O(n) time, O(1) space.` });
  },
};

export const approaches = { recurse, table, twoVars };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 2 }, { approach: twoVars, slot: 3 }],
  (n) => ({ cost: Array.from({ length: n }, (_, i) => (i * 7) % 10) }),
  [4, 8, 12, 16, 20],
);
