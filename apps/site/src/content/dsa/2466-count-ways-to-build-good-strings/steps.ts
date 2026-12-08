import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { dpGrid } from "../../concepts/55-one-dimensional-dp/steps";

export type Input = { low: number; high: number; zero: number; one: number };
export const example: Input = { low: 5, high: 7, zero: 2, one: 3 };
export const fields: InputField[] = [
  { key: "low", label: "low", kind: "number" },
  { key: "high", label: "high (up to 9)", kind: "number" },
  { key: "zero", label: "zero", kind: "number" },
  { key: "one", label: "one", kind: "number" },
];

/** Calls the plain recursion makes. */
export function callsFor({ high, zero, one }: Input) {
  let c = 0;
  const w = (l: number): void => { c++; if (l > high) return; w(l + zero); w(l + one); };
  w(0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const { low, high, zero, one } = raw;
  if (![low, high, zero, one].every(Number.isInteger)) return { error: "Use whole numbers." };
  if (low < 1 || high < low || high > 9) return { error: "Use 1 ≤ low ≤ high ≤ 9." };
  if (zero < 1 || one < 1 || zero > high || one > high) return { error: "zero and one must be from 1 to high." };
  const k = callsFor(raw);
  if (k > 45) return { error: `The plain recursion would make ${k} calls, too many to draw. Try a smaller high or longer blocks.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion on the length",
  code: `function countGoodStrings(low, high, zero, one)
    return ways(0)
function ways(len)  // good strings from here on
    if len > high
        return 0
    count ← 0
    if len ≥ low
        count ← 1  // stop here: a good string
    count ← count + ways(len + zero)  // add 0s
    count ← count + ways(len + one)  // add 1s
    return count
`,
  run({ low, high, zero, one }, t) {
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, len: number): number => {
      calls++;
      t.op();
      const id = tree.add(parent, String(len));
      label.set(id, `ways(${len})`);
      const again = seen.has(len);
      seen.add(len);
      if (len > high) {
        tree.log({ id, kind: "prune", line: 5, title: `${len} > ${high}`, note: "0", vars: { len, returns: 0 }, message: `Length ${len} is past high = ${high}: too long, and adding more only makes it longer. 0.` });
        return 0;
      }
      const here = len >= low ? 1 : 0;
      tree.log({ id, kind: again ? "prune" : "call", line: here ? 8 : 9, title: `ways(${len})`, vars: { len },
        message: `${again ? `ways(${len}) again, from scratch. ` : ""}A string of length ${len}. ${here ? `${len} is between ${low} and ${high}, so stopping here is one good string.` : `${len} < low = ${low}: not long enough to stop.`} Then try adding ${zero} zero${zero > 1 ? "s" : ""} and ${one} one${one > 1 ? "s" : ""}.` });
      const a = go(id, len + zero), b = go(id, len + one), v = here + a + b;
      let ask: Ask = {};
      if (asked < 2 && here && a + b > 0) { asked++; ask = { ask: { q: `Length ${len} is a good length. Adding 0s leads to ${a} good strings, adding 1s to ${b}. What does ways(${len}) return?`, ...pick(v, a + b, asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `ways(${len}) = ${v}`, note: String(v), ...ask, vars: { len, returns: v },
        message: `${here ? "1 (stop here) + " : ""}${a} (0s next) + ${b} (1s next) = ${v}.` });
      return v;
    };
    const ans = go(null, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", vars: { low, high, zero, one },
        message: `Build a string from the empty one by adding a block of ${zero} zeros or ${one} ones, again and again. Count the strings whose length ends up between ${low} and ${high}. Each node is a length; the number under it counts the good strings that can grow from there.` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, vars: { answer: ans, calls }, done: "found",
        message: `${ans} good strings, after ${calls} calls. The same length is reached by different block orders and solved again each time (red).` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Count strings of each length",
  code: `function countGoodStrings(low, high, zero, one)
    dp ← array of high + 1, all 0  // dp[len]: ways
    dp[0] ← 1  // the empty string
    for len ← 1 to high
        if len ≥ zero
            dp[len] += dp[len - zero]  // ends in 0s
        if len ≥ one
            dp[len] += dp[len - one]  // ends in 1s
    return dp[low] + dp[low + 1] + … + dp[high]
`,
  run({ low, high, zero, one }, t) {
    const lens = Array.from({ length: high + 1 }, (_, i) => i);
    const dp: (number | string)[] = Array(high + 1).fill("");
    dp[0] = 1;
    const D = (i: number) => dp[i] as number;
    const done: Record<string, Tone> = { "1,0": "settled" };
    const grid = (hl: Record<string, Tone> = {}) => ({ ...dpGrid(lens, dp.slice(), { ...done, ...hl }, ["len", "ways"]), title: "ways to build each length" });
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], hideStage: true, grid: grid({ "1,0": "found" }), vars: { low, high, zero, one },
      message: `dp[len] counts the strings of exactly that length. Every string is a shorter one plus a final block, so dp[len] = dp[len − ${zero}] (last block is 0s) + dp[len − ${one}] (last block is 1s). The empty string is the one way to start: dp[0] = 1.` });
    for (let len = 1; len <= high; len++) {
      t.op();
      const a = len >= zero ? D(len - zero) : 0, b = len >= one ? D(len - one) : 0, v = a + b;
      let ask: Ask = {};
      if (asked < 2 && a > 0 && b > 0) { asked++; ask = { ask: { q: `dp[${len - zero}] = ${a} and dp[${len - one}] = ${b}. What is dp[${len}]?`, ...pick(v, Math.max(a, b), asked) } }; }
      dp[len] = v;
      const hl: Record<string, Tone> = { [`1,${len}`]: "found" };
      if (len >= zero) hl[`1,${len - zero}`] = "compare";
      if (len >= one) hl[`1,${len - one}`] = "compare";
      t.step({ ...ask, title: `dp[${len}] = ${v}`, line: len >= one ? 8 : 6, array: [], hideStage: true, grid: grid(hl), vars: { len },
        message: `${len >= zero ? `Ending in ${zero} zero${zero > 1 ? "s" : ""}: dp[${len - zero}] = ${a}.` : `Too short for a block of ${zero} zeros.`} ${len >= one ? `Ending in ${one} one${one > 1 ? "s" : ""}: dp[${len - one}] = ${b}.` : `Too short for a block of ${one} ones.`} So dp[${len}] = ${v}.` });
      done[`1,${len}`] = "settled";
    }
    let ans = 0;
    const hl: Record<string, Tone> = {};
    for (let len = low; len <= high; len++) { ans += D(len); hl[`1,${len}`] = "found"; }
    t.step({ title: `Answer ${ans}`, line: 9, array: [], hideStage: true, grid: grid(hl), vars: { answer: ans }, done: "found",
      message: `Add the good lengths, ${low} to ${high}: ${Array.from({ length: high - low + 1 }, (_, k) => D(low + k)).join(" + ")} = ${ans}. One step per length: O(high) time and space.` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ low: 1, high: n, zero: 1, one: 2 }),
  [2, 4, 6, 8, 10, 12],
);
