import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 5 };

export const fields: InputField[] = [{ key: "n", label: "stairs n (1 to 7)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 7) return { error: "Use 1 to 7 stairs: 8 already makes the call tree 25 calls." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function climbStairs(n)
    if n ≤ 2
        return n  // 1 way for 1 step, 2 for 2
    // the first move is 1 step or 2 steps
    return climbStairs(n - 1) + climbStairs(n - 2)
`,
  run({ n }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, k: number): number => {
      const id = tree.add(parent, k);
      label.set(id, `climb(${k})`);
      if (k <= 2) {
        tree.log({ id, kind: "call", line: 3, title: `${k} stair${k === 1 ? "" : "s"}: ${k}`, note: String(k), vars: { n: k, returns: k }, message: k === 1 ? "1 stair: one way (a single step). Return 1." : "2 stairs: two ways (1 + 1, or one 2). Return 2." });
        return k;
      }
      const again = seen.has(k);
      seen.add(k);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 5, title: `climb(${k})`, vars: { n: k }, message: `${again ? `${k} stairs again: counted from scratch a second time. ` : ""}With ${k} stairs, the first move is 1 step (leaving ${k - 1}) or 2 steps (leaving ${k - 2}). Count both.` });
      const a = go(id, k - 1), b = go(id, k - 2);
      const v = a + b;
      let ask: Ask = {};
      if (asked < 2) { asked++; const o = [`${v}`, `${a * b}`].filter((x, i, arr) => arr.indexOf(x) === i); if (o.length < 2) o.push(`${v + 1}`); const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `${k - 1} stairs can be climbed ${a} ways and ${k - 2} stairs ${b} ways. How many ways for ${k}?`, options: opts, answer: opts.indexOf(`${v}`) } }; }
      tree.log({ id, kind: "call", line: 5, title: `climb(${k}) = ${v}`, note: String(v), ...ask, vars: { n: k, returns: v }, message: `${a} ways starting with a 1-step, ${b} starting with a 2-step: ${a} + ${b} = ${v}.` });
      return v;
    };
    const ans = go(null, n);
    tree.replay(t, {
      intro: { line: 1, title: "Start", message: `Every way up starts with a 1-step or a 2-step, and then climbs what's left. So ways(n) = ways(n - 1) + ways(n - 2). Each node is a call; the number under it is what it returns.`, vars: { n } },
      finish: () => ({ line: 5, title: `Answer ${ans}`, message: `${ans} ways to climb ${n} stairs. But ${tree.nodes.length} calls answered only ${Math.min(n, 2) === n ? 1 : n} different questions${repeats ? `; ${repeats} call${repeats === 1 ? " was a repeat" : "s were repeats"} (red)` : ""}. The calls grow exponentially, like the Fibonacci numbers.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table",
  code: `function climbStairs(n)
    ways ← array of n + 1, all 0
    ways[0] ← 1, ways[1] ← 1
    for i ← 2 to n
        ways[i] ← ways[i - 1] + ways[i - 2]
    return ways[n]
`,
  run({ n }, t) {
    const w = Array(n + 1).fill(0);
    w[0] = 1; w[1] = 1;
    const shown = (i: number) => w.map((v, k) => (k <= i ? v : "?"));
    t.step({ title: "ways[0], ways[1]", line: 3, array: shown(1), tones: { 0: "settled", 1: "settled" }, vars: {},
      message: "ways[i] is the number of ways to climb i stairs. 0 stairs: one way (do nothing). 1 stair: one way. Each later one adds the two before it." });
    let asked = 0;
    for (let i = 2; i <= n; i++) {
      t.op();
      w[i] = w[i - 1] + w[i - 2];
      let ask: Ask = {};
      if (asked < 2 && i > 2) { asked++; const o = [`${w[i]}`, `${w[i - 1] * 2}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `ways[${i - 1}] = ${w[i - 1]} and ways[${i - 2}] = ${w[i - 2]}. What is ways[${i}]?`, options: opts, answer: opts.indexOf(o[0]) } }; }
      t.step({ ...ask, title: `ways[${i}] = ${w[i]}`, line: 5, array: shown(i), pointers: { i }, tones: { ...Object.fromEntries(Array.from({ length: i }, (_, k) => [k, "settled" as Tone])), [i]: "found", [i - 1]: "compare", [i - 2]: "compare" }, vars: { i },
        message: `Reach stair ${i} from stair ${i - 1} (${w[i - 1]} ways) or stair ${i - 2} (${w[i - 2]} ways): ${w[i]}.` });
    }
    t.step({ title: `Answer ${w[n]}`, line: 6, array: w, tones: { [n]: "found" }, vars: { answer: w[n] }, done: "found",
      message: `${w[n]} ways. One addition per stair: O(n) time, O(n) space for the table.` });
  },
};

const twoVars: Approach<Input> = {
  id: "twoVars",
  name: "Keep only the last two",
  code: `function climbStairs(n)
    a ← 1, b ← 1  // ways(0), ways(1)
    repeat n - 1 times
        a, b ← b, a + b
    return b
`,
  run({ n }, t) {
    let a = 1, b = 1;
    t.step({ title: "a 1, b 1", line: 2, array: [a, b], pointers: { a: 0, b: 1 }, vars: { a, b },
      message: "Each count only needs the two before it, so keep just those two: a and b are the ways for the last two stair counts." });
    for (let i = 2; i <= n; i++) {
      t.op();
      [a, b] = [b, a + b];
      t.step({ title: `Stair ${i}: ${b}`, line: 4, array: [a, b], pointers: { a: 0, b: 1 }, vars: { a, b },
        message: `Slide along: a becomes the old b, b becomes their sum. b = ${b} ways for ${i} stairs.` });
    }
    t.step({ title: `Answer ${b}`, line: 5, array: [b], vars: { answer: b }, done: "found",
      message: `${b} ways. O(n) time and O(1) space.` });
  },
};

export const approaches = { recurse, table, twoVars };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 2 }, { approach: twoVars, slot: 3 }],
  (n) => ({ n }),
  [4, 8, 12, 16, 20],
);
