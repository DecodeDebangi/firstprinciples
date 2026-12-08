import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "226107" };

export const fields: InputField[] = [{ key: "s", label: "digits s", kind: "text" }];

/** Calls the plain recursion makes on s. */
export function callsFor(s: string) {
  const n = s.length;
  const c = (i: number): number => {
    if (i === n || s[i] === "0") return 1;
    let k = 1 + c(i + 1);
    if (i + 1 < n && Number(s.slice(i, i + 2)) <= 26) k += c(i + 2);
    return k;
  };
  return c(0);
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim();
  if (!/^\d{1,10}$/.test(s)) return { error: "Type 1 to 10 digits, like 226107." };
  if (callsFor(s) > 40) return { error: `The plain recursion would make ${callsFor(s)} calls, too many to draw. Try fewer digits, or digits above 2.` };
  return { input: { s } };
}

const letter = (d: string) => String.fromCharCode(64 + Number(d));

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function numDecodings(s)
    n ← length(s)
    return count(0)
function count(i)  // ways to decode s[i..n - 1]
    if i = n
        return 1
    if s[i] = "0"
        return 0  // no letter starts with 0
    ways ← count(i + 1)  // one digit
    if i + 1 < n and number(s[i..i + 1]) ≤ 26
        ways += count(i + 2)  // two digits
    return ways
`,
  run({ s }, t) {
    const n = s.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number): number => {
      const id = tree.add(parent, i === n ? "end" : s.slice(i));
      label.set(id, `count(${i})`);
      if (i === n) {
        tree.log({ id, kind: "solution", line: 6, title: "End: 1 way", note: "1", vars: { i, returns: 1 }, message: "Every digit has been turned into a letter: that's one complete decoding. Return 1." });
        return 1;
      }
      if (s[i] === "0") {
        tree.log({ id, kind: "prune", line: 8, title: `"${s.slice(i)}": 0`, note: "0", vars: { i, returns: 0 }, message: `The rest starts with 0, and no letter's number starts with 0. This path is a dead end: return 0.` });
        return 0;
      }
      const again = seen.has(i);
      seen.add(i);
      if (again) repeats++;
      const pair = i + 1 < n ? s.slice(i, i + 2) : "";
      const two = pair !== "" && Number(pair) <= 26;
      tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `"${s.slice(i)}"`, vars: { i },
        message: `${again ? `"${s.slice(i)}" again, worked out from scratch a second time. ` : ""}Decode "${s.slice(i)}". The next letter is either ${s[i]} (${letter(s[i])})${pair ? (two ? ` or ${pair} (${letter(pair)}). Try both.` : `; ${pair} is over 26, so it can't be one letter.`) : ". It's the last digit."}` });
      const a = go(id, i + 1);
      const b = two ? go(id, i + 2) : 0;
      const v = a + b;
      let ask: Ask = {};
      if (two && asked < 2) {
        asked++;
        const o = [`${v}`, `${a * b}`, `${Math.max(a, b)}`].filter((x, k, arr) => arr.indexOf(x) === k);
        if (o.length < 2) o.push(`${v + 1}`);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Taking ${s[i]} leaves ${a} way${a === 1 ? "" : "s"}; taking ${pair} leaves ${b}. How many ways for "${s.slice(i)}"?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      tree.log({ id, kind: "call", line: two ? 11 : 9, title: `"${s.slice(i)}": ${v}`, note: String(v), ...ask, vars: { i, returns: v },
        message: two ? `${a} way${a === 1 ? "" : "s"} after taking ${s[i]}, ${b} after taking ${pair}: ${a} + ${b} = ${v}.` : `Only the one-digit choice works: ${v} way${v === 1 ? "" : "s"}.` });
      return v;
    };
    const ans = go(null, 0);
    tree.replay(t, {
      intro: { line: 3, title: "Start", vars: { s },
        message: `Each letter A–Z is written as its number 1–26, and the spaces were lost. The first letter used either 1 digit or 2. Try both, then decode what's left the same way. Each node is the part still to decode; the number under it is its count of decodings.` },
      finish: () => ({ line: 3, title: `Answer ${ans}`, vars: { answer: ans }, done: ans ? "found" : "notfound",
        message: `${ans} way${ans === 1 ? "" : "s"} to decode "${s}". But ${tree.nodes.length} calls answered only ${n + 1} different questions (one per starting position)${repeats ? `; ${repeats} call${repeats === 1 ? " was a repeat" : "s were repeats"} (red)` : ""}. On long strings of 1s and 2s the calls grow like the Fibonacci numbers.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table left to right",
  code: `function numDecodings(s)
    n ← length(s)
    dp ← array of n + 1, all 0  // first i digits
    dp[0] ← 1  // the empty prefix
    for i ← 1 to n
        if s[i - 1] ≠ "0"
            dp[i] += dp[i - 1]  // 1-digit letter
        if i ≥ 2
            p ← number(s[i - 2..i - 1])  // last two
            if 10 ≤ p ≤ 26
                dp[i] += dp[i - 2]
    return dp[n]
`,
  run({ s }, t) {
    const n = s.length, dp = Array(n + 1).fill(0) as number[];
    dp[0] = 1;
    const grid = (upTo: number, tones: Record<string, Tone>) => ({
      title: "table", rows: [["", ...s.split("")], dp.map((v, k) => (k <= upTo ? v : "?"))], rowLabels: ["digit", "dp"], colLabels: dp.map((_, k) => k), tones,
    });
    t.step({ title: "dp[0] = 1", line: 4, array: [], grid: grid(0, { "1,0": "found" }), vars: {},
      message: `dp[i] counts the ways to decode the first i digits. The empty prefix has exactly one decoding (nothing), so dp[0] = 1. Each later entry asks: was the last letter 1 digit or 2?` });
    let asked = 0;
    for (let i = 1; i <= n; i++) {
      t.op();
      const d = s[i - 1], pair = i >= 2 ? s.slice(i - 2, i) : "";
      const one = d !== "0", two = pair !== "" && Number(pair) >= 10 && Number(pair) <= 26;
      const v = (one ? dp[i - 1] : 0) + (two ? dp[i - 2] : 0);
      let ask: Ask = {};
      if (asked < 2 && i >= 2 && (one || two)) {
        asked++;
        const o = [`${v}`, `${dp[i - 1] + dp[i - 2]}`, `${dp[i - 1]}`, `${dp[i - 2]}`].filter((x, k, arr) => arr.indexOf(x) === k).slice(0, 3);
        if (o.length < 2) o.push(`${v + 1}`);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `dp[${i - 1}] = ${dp[i - 1]}, dp[${i - 2}] = ${dp[i - 2]}. The last digit is ${d} and the last two are ${pair}. What is dp[${i}]?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      dp[i] = v;
      const tones: Record<string, Tone> = { [`0,${i}`]: "active", [`1,${i}`]: v ? "found" : "miss" };
      if (one) tones[`1,${i - 1}`] = "compare";
      if (two) { tones[`1,${i - 2}`] = "compare"; tones[`0,${i - 1}`] = "active"; }
      const why1 = one ? `${d} alone is ${letter(d)}: add dp[${i - 1}] = ${dp[i - 1]}` : `${d} alone is no letter`;
      const why2 = pair === "" ? "" : two ? `; ${pair} is ${letter(pair)}: add dp[${i - 2}] = ${dp[i - 2]}` : `; ${pair} is ${pair[0] === "0" ? "a 2-digit number starting with 0" : "over 26"}, no letter`;
      t.step({ ...ask, title: `dp[${i}] = ${v}`, line: two ? 11 : one ? 7 : 6, array: [], grid: grid(i, tones), pointers: {}, vars: { i, [`dp[${i}]`]: v },
        message: `Digit ${i}: ${why1}${why2}. dp[${i}] = ${v}.${v === 0 ? " No decoding of this prefix exists, so none of the longer ones built on it will either." : ""}` });
    }
    const ans = dp[n];
    t.step({ title: `Answer ${ans}`, line: 12, array: [], grid: grid(n, { [`1,${n}`]: ans ? "found" : "miss" }), vars: { answer: ans }, done: ans ? "found" : "notfound",
      message: `dp[${n}] = ${ans}. One check per digit: O(n) time. The table is O(n) space, but each entry reads only the two before it, so two numbers would do: O(1).` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "1".repeat(n) }),
  [4, 8, 12, 16, 20],
);
