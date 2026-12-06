import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 7 };

export const fields: InputField[] = [{ key: "n", label: "n", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 99999) return { error: "Pick n from 1 to 99999." };
  return { input: raw };
}

/** The sum of the squares of n's digits. */
const next = (n: number) => { let s = 0; while (n > 0) { s += (n % 10) ** 2; n = Math.floor(n / 10); } return s; };
const sumText = (n: number) => `${[...String(n)].map((d) => `${d}²`).join(" + ")} = ${next(n)}`;
/** Three options with the right one at a position that varies with k. */
const choices = (right: string, wrong: string[], k: number) => {
  const w = wrong.filter((x, i) => x !== right && wrong.indexOf(x) === i).slice(0, 2);
  const at = k % (w.length + 1);
  const options = [...w.slice(0, at), right, ...w.slice(at)];
  return { options, answer: at };
};
const digitSum = (n: number) => [...String(n)].reduce((a, d) => a + Number(d), 0);

const HELPER = `
function next(n)  // sum of squared digits
    total ← 0
    while n > 0
        total += (n mod 10) * (n mod 10)
        n ← n div 10
    return total
`;

const withSet: Approach<Input> = {
  id: "set",
  name: "Remember every number seen",
  code: `function isHappy(n)
    seen ← empty set
    while n ≠ 1 and n not in seen
        add n to seen
        n ← next(n)
    return n = 1
${HELPER}`,
  run({ n }, t) {
    const seq: number[] = [];
    const seen = new Set<number>();
    let cur = n, asked = 0;
    t.step({ title: "Start", line: 2, array: [n], vars: { n }, map: { title: "seen", entries: [] }, message: "Keep replacing n with the sum of the squares of its digits. Either it reaches 1 (happy), or it comes back to a number already seen and loops forever." });
    while (cur !== 1 && !seen.has(cur)) {
      t.op();
      seen.add(cur); seq.push(cur);
      const nx = next(cur);
      const ask = asked < 3 ? { ask: { q: `What is next(${cur}), the sum of its squared digits?`, ...choices(String(nx), [String(digitSum(cur)), String(nx + 1)], asked++) } } : {};
      cur = nx;
      const arr = [...seq, cur];
      t.step({ ...ask, title: `Next ${cur}`, line: 5, array: arr, tones: { [arr.length - 1]: cur === 1 ? "found" : seen.has(cur) ? "miss" : "active" }, vars: { n: cur }, map: { title: "seen", entries: seq.map((v) => [String(v), "✓"] as [string, string]), highlight: seen.has(cur) ? String(cur) : undefined },
        message: `${sumText(seq[seq.length - 1])}.${cur === 1 ? " Reached 1." : seen.has(cur) ? ` ${cur} was seen before: it's a loop.` : ""}` });
    }
    const arr = [...seq, cur];
    t.step({ title: "Answer", line: 6, array: arr, tones: { [arr.length - 1]: cur === 1 ? "found" : "miss" }, vars: { answer: cur === 1 }, done: cur === 1 ? "found" : "notfound",
      message: cur === 1 ? `true: ${n} is happy. The set held ${seen.size} number${seen.size === 1 ? "" : "s"}.` : `false: ${n} loops through ${cur} forever. The set held ${seen.size} numbers.` });
  },
};

const floyd: Approach<Input> = {
  id: "floyd",
  name: "Slow and fast pointers",
  code: `function isHappy(n)
    slow ← n
    fast ← next(n)
    while fast ≠ 1 and slow ≠ fast
        slow ← next(slow)
        fast ← next(next(fast))
    return fast = 1
${HELPER}`,
  run({ n }, t) {
    const seq = [n];
    const at = (k: number) => { while (seq.length <= k) seq.push(next(seq[seq.length - 1])); return seq[k]; };
    let s = 0, f = 1, asked = 0;
    at(f);
    const view = () => seq.slice(0, f + 1);
    const tones = (): Record<number, Tone> => ({ [s]: "side-a", [f]: at(f) === 1 ? "found" : "side-b" });
    t.step({ title: "Start", line: 3, array: view(), pointers: { slow: s, fast: f }, tones: tones(), vars: { slow: at(s), fast: at(f) },
      message: "The numbers form a chain. If it loops, a fast pointer (two steps at a time) must catch a slow one (one step). If it reaches 1, fast gets there first." });
    while (at(f) !== 1 && at(s) !== at(f)) {
      t.op(3);
      const ns = s + 1, nf = f + 2;
      const willMeet = at(ns) === at(nf), willOne = at(nf) === 1;
      const ask = asked < 3 ? { ask: { q: `slow moves to ${at(ns)}, fast moves two steps. Where does fast land?`, ...choices(String(at(nf)), [String(at(f + 1)), String(next(at(nf))), String(at(nf) + 1), String(at(f))], asked++) } } : {};
      s = ns; f = nf;
      t.step({ ...ask, title: `Move ${at(s)}, ${at(f)}`, line: 6, array: view(), pointers: { slow: s, fast: f }, tones: tones(), vars: { slow: at(s), fast: at(f) },
        message: `slow takes one step to ${at(s)}; fast takes two: ${at(f - 2)} → ${at(f - 1)} → ${at(f)}.${willOne ? " fast reached 1." : willMeet ? " They meet on the same number: a loop." : ""}` });
    }
    const happy = at(f) === 1;
    t.step({ title: "Answer", line: 7, array: view(), pointers: { slow: s, fast: f }, tones: tones(), vars: { answer: happy }, done: happy ? "found" : "notfound",
      message: happy ? `true: ${n} is happy, found with two numbers of memory.` : `false: slow and fast met on ${at(s)}, so ${n} loops forever. No set needed.` });
  },
};

export const approaches = { set: withSet, floyd };

export const growth = measureGrowth(
  [{ approach: withSet, slot: 1 }, { approach: floyd, slot: 2 }],
  (n) => ({ n: n * 7 + 2 }),
  [10, 100, 1000, 10000],
);
