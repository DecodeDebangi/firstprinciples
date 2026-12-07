import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 4 };

export const fields: InputField[] = [{ key: "n", label: "n (0 to 6)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 0 || raw.n > 6) return { error: "Use n from 0 to 6: the call tree for 7 already has 41 calls." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function fib(n)
    if n ≤ 1
        return n
    return fib(n - 1) + fib(n - 2)
`,
  run({ n }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, k: number): number => {
      const id = tree.add(parent, k);
      label.set(id, `fib(${k})`);
      if (k <= 1) {
        tree.log({ id, kind: "call", line: 3, title: `fib(${k}) = ${k}`, note: String(k), vars: { n: k, returns: k }, message: `fib(${k}) is a base case: return ${k}.` });
        return k;
      }
      const again = seen.has(k);
      seen.add(k);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 4, title: `fib(${k})`, vars: { n: k }, message: `${again ? `fib(${k}) again: it gets worked out from scratch a second time. ` : ""}fib(${k}) needs fib(${k - 1}) + fib(${k - 2}). Call fib(${k - 1}) first.` });
      const a = go(id, k - 1), b = go(id, k - 2);
      const v = a + b;
      let ask: Ask = {};
      if (asked < 2) { asked++; const o = [`${v}`, `${v + 1}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `fib(${k - 1}) returned ${a} and fib(${k - 2}) returned ${b}. What does fib(${k}) return?`, options: opts, answer: opts.indexOf(`${v}`) } }; }
      tree.log({ id, kind: "call", line: 4, title: `fib(${k}) = ${v}`, note: String(v), ...ask, vars: { n: k, returns: v }, message: `fib(${k}) = ${a} + ${b} = ${v}. Return it.` });
      return v;
    };
    const ans = go(null, n);
    tree.replay(t, {
      intro: { line: 1, title: "Start", message: `Each Fibonacci number is the sum of the two before it, starting 0, 1. The recursion says exactly that. Each node is a call; the number under it is what it returns.`, vars: { n } },
      finish: () => ({ line: 4, title: `Answer ${ans}`, message: `fib(${n}) = ${ans}. But it took ${tree.nodes.length} calls for ${n + 1} different questions${repeats ? `; ${repeats} call${repeats === 1 ? " was a repeat" : "s were repeats"} (red)` : ""}. The calls grow about 1.6× for each step up in n: exponential.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table",
  code: `function fib(n)
    if n ≤ 1
        return n
    f ← array of n + 1, all 0
    f[1] ← 1
    for i ← 2 to n
        f[i] ← f[i - 1] + f[i - 2]
    return f[n]
`,
  run({ n }, t) {
    if (n <= 1) {
      t.step({ title: `Answer ${n}`, line: 3, array: [n], vars: { answer: n }, done: "found", message: `fib(${n}) is a base case: ${n}.` });
      return;
    }
    const f = Array(n + 1).fill(0);
    f[1] = 1;
    const shown = (i: number) => f.map((v, k) => (k <= i ? v : "?"));
    t.step({ title: "f[0], f[1]", line: 5, array: shown(1), tones: { 0: "settled", 1: "settled" }, vars: {},
      message: "Work upwards instead: f[i] will hold fib(i). The first two are 0 and 1. Each later one needs only the two just before it, which are already in the table." });
    let asked = 0;
    for (let i = 2; i <= n; i++) {
      t.op();
      f[i] = f[i - 1] + f[i - 2];
      let ask: Ask = {};
      if (asked < 2 && i > 2) { asked++; const o = [`${f[i]}`, `${f[i - 1] * 2 + 1}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `f[${i - 1}] is ${f[i - 1]} and f[${i - 2}] is ${f[i - 2]}. What is f[${i}]?`, options: opts, answer: opts.indexOf(o[0]) } }; }
      t.step({ ...ask, title: `f[${i}] = ${f[i]}`, line: 7, array: shown(i), pointers: { i }, tones: { ...Object.fromEntries(Array.from({ length: i }, (_, k) => [k, "settled" as Tone])), [i]: "found", [i - 1]: "compare", [i - 2]: "compare" }, vars: { i },
        message: `f[${i}] = f[${i - 1}] + f[${i - 2}] = ${f[i - 1]} + ${f[i - 2]} = ${f[i]}. Each value is worked out once.` });
    }
    t.step({ title: `Answer ${f[n]}`, line: 8, array: f, tones: { [n]: "found" }, vars: { answer: f[n] }, done: "found",
      message: `fib(${n}) = ${f[n]}. n - 1 additions: O(n) time, and the table is O(n) space.` });
  },
};

const twoVars: Approach<Input> = {
  id: "twoVars",
  name: "Keep only the last two",
  code: `function fib(n)
    a ← 0, b ← 1  // fib(0), fib(1)
    repeat n times
        a, b ← b, a + b
    return a
`,
  run({ n }, t) {
    let a = 0, b = 1;
    const row: number[] = [0, 1];
    t.step({ title: "a 0, b 1", line: 2, array: row.slice(0, 2), pointers: { a: 0, b: 1 }, vars: { a, b },
      message: "The table only ever looks at its last two entries, so keep just those: a is fib(i), b is fib(i + 1). Each round slides the pair one step along." });
    for (let i = 1; i <= n; i++) {
      t.op();
      [a, b] = [b, a + b];
      row.push(b);
      t.step({ title: `Round ${i}: a ${a}`, line: 4, array: row.slice(Math.max(0, i - 2), i + 2), pointers: { a: Math.min(i, 2), b: Math.min(i, 2) + 1 }, vars: { a, b },
        message: `Slide along: a becomes the old b (${a}), b becomes old a + old b (${b}). Now a = fib(${i}).` });
    }
    t.step({ title: `Answer ${a}`, line: 5, array: [a], vars: { answer: a }, done: "found",
      message: `fib(${n}) = ${a}. O(n) time and O(1) space: two numbers, however big n is.` });
  },
};

export const approaches = { recurse, table, twoVars };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 2 }, { approach: twoVars, slot: 3 }],
  (n) => ({ n }),
  [4, 8, 12, 16, 20],
);
