import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 5 };

export const fields: InputField[] = [{ key: "n", label: "n (0 to 6)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 0 || raw.n > 6) return { error: "Use n from 0 to 6: 7 already makes the call tree 44 calls." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const BASE = [0, 1, 1];

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function trib(n)
    if n = 0
        return 0
    if n ≤ 2
        return 1
    return trib(n - 1) + trib(n - 2) + trib(n - 3)
`,
  run({ n }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, k: number): number => {
      const id = tree.add(parent, k);
      label.set(id, `trib(${k})`);
      if (k <= 2) {
        tree.log({ id, kind: "call", line: k ? 5 : 3, title: `trib(${k}) = ${BASE[k]}`, note: String(BASE[k]), vars: { n: k, returns: BASE[k] }, message: `trib(${k}) is a base case: ${BASE[k]}.` });
        return BASE[k];
      }
      const again = seen.has(k);
      seen.add(k);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `trib(${k})`, vars: { n: k }, message: `${again ? `trib(${k}) again, worked out from scratch a second time. ` : ""}trib(${k}) needs the three before it: trib(${k - 1}), trib(${k - 2}) and trib(${k - 3}).` });
      const a = go(id, k - 1), b = go(id, k - 2), c = go(id, k - 3);
      const v = a + b + c;
      let ask: Ask = {};
      if (asked < 2) { asked++; const o = [`${v}`, `${a + b !== v ? a + b : v + 1}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `The three calls returned ${a}, ${b} and ${c}. What does trib(${k}) return?`, options: opts, answer: opts.indexOf(`${v}`) } }; }
      tree.log({ id, kind: "call", line: 6, title: `trib(${k}) = ${v}`, note: String(v), ...ask, vars: { n: k, returns: v }, message: `trib(${k}) = ${a} + ${b} + ${c} = ${v}.` });
      return v;
    };
    const ans = go(null, n);
    tree.replay(t, {
      intro: { line: 1, title: "Start", message: "The Tribonacci numbers start 0, 1, 1, and each later one is the sum of the three before it. The recursion says exactly that; each call makes three more.", vars: { n } },
      finish: () => ({ line: 6, title: `Answer ${ans}`, message: `trib(${n}) = ${ans}. But it took ${tree.nodes.length} calls for ${n + 1} different questions${repeats ? `; ${repeats} call${repeats === 1 ? " was a repeat" : "s were repeats"} (red)` : ""}. The calls grow about 1.84× for each step up in n.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const threeVars: Approach<Input> = {
  id: "threeVars",
  name: "Keep only the last three",
  code: `function trib(n)
    a, b, c ← 0, 1, 1  // trib(0), trib(1), trib(2)
    repeat n times
        a, b, c ← b, c, a + b + c
    return a
`,
  run({ n }, t) {
    let a = 0, b = 1, c = 1, asked = 0;
    const seq = [0, 1, 1];
    t.step({ title: "0, 1, 1", line: 2, array: [...seq], tones: { 0: "settled", 1: "settled", 2: "settled" }, pointers: { a: 0 }, vars: { a, b, c },
      message: "Work upwards, keeping only the last three numbers: a, b and c. Each round slides them one place along, and a becomes the next Tribonacci number." });
    for (let i = 1; i <= n; i++) {
      t.op();
      const next = a + b + c;
      let ask: Ask = {};
      if (asked < 2 && i > 1) { asked++; const o = [`${next}`, `${b + c}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `a, b, c are ${a}, ${b}, ${c}. What new number joins the end?`, options: opts, answer: opts.indexOf(`${next}`) } }; }
      [a, b, c] = [b, c, next];
      seq.push(next);
      t.step({ ...ask, title: `Round ${i}: a = ${a}`, line: 4, array: [...seq], pointers: { a: i }, tones: { [i]: "found", [i + 1]: "compare", [i + 2]: "active" }, vars: { a, b, c },
        message: `The new number is the sum of the last three, ${seq[i - 1 + 0]} + ${seq[i]} + ${seq[i + 1]} = ${next}. Slide along: a = trib(${i}) = ${a}.` });
    }
    t.step({ title: `Answer ${a}`, line: 5, array: [...seq], pointers: { a: n }, tones: { [n]: "found" }, vars: { answer: a }, done: "found",
      message: `trib(${n}) = ${a}. n rounds: O(n) time, three numbers: O(1) space.` });
  },
};

export const approaches = { recurse, threeVars };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: threeVars, slot: 3 }],
  (n) => ({ n }),
  [3, 6, 9, 12, 15],
);
