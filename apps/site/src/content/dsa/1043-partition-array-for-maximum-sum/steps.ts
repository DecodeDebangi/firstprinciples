import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[]; k: number };
export const example: Input = { arr: [2, 7, 1, 4, 3], k: 2 };
export const fields: InputField[] = [
  { key: "arr", label: "arr", kind: "numbers" },
  { key: "k", label: "k (longest piece)", kind: "number" },
];

function callsFor(n: number, k: number) {
  const c = Array(n + 1).fill(1);
  for (let i = n - 1; i >= 0; i--) for (let l = 1; l <= Math.min(k, n - i); l++) c[i] += c[i + l];
  return c[0];
}

export function prepare(raw: Input): Prepared<Input> {
  const { arr, k } = raw;
  if (arr.length < 1 || arr.length > 8) return { error: "Use 1 to 8 numbers." };
  if (arr.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Use whole numbers from 0 to 99." };
  if (!Number.isInteger(k) || k < 1 || k > arr.length) return { error: "k must be a whole number from 1 to the array's length." };
  const c = callsFor(arr.length, k);
  if (c > 40) return { error: `The plain recursion would make ${c} calls, too many to draw. Try fewer numbers or a smaller k.` };
  return { input: { arr, k } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const range = (from: number, to: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: to - from }, (_, x) => [from + x, tone]));

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Plain recursion",
  code: `function maxSumAfterPartitioning(arr, k)
    return best(0)
function best(i)  // best total for arr[i..]
    if i = n
        return 0
    hi, result ← 0, 0
    for len ← 1 to min(k, n - i)
        hi ← max(hi, arr[i + len - 1])
        here ← hi * len + best(i + len)
        result ← max(result, here)
    return result
`,
  run({ arr, k }, t) {
    const n = arr.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number): number => {
      calls++;
      const id = tree.add(parent, `${i}`);
      label.set(id, `best(${i})`);
      const again = seen.has(i);
      seen.add(i);
      if (i === n) {
        tree.log({ id, kind: "call", line: 5, title: "End: 0", note: "0", vars: { i, returns: 0 }, message: "No numbers left: 0." });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `best(${i})`, vars: { i },
        message: `${again ? `best(${i}) again, worked out from scratch. ` : ""}The first piece starts at index ${i} and can be 1 to ${Math.min(k, n - i)} long. Try each.` });
      let hi = 0, result = 0;
      const parts: string[] = [];
      for (let len = 1; len <= Math.min(k, n - i); len++) {
        hi = Math.max(hi, arr[i + len - 1]);
        const rest = go(id, i + len), here = hi * len + rest;
        parts.push(`${hi}×${len} + ${rest} = ${here}`);
        result = Math.max(result, here);
      }
      let ask: Ask = {};
      if (asked < 2 && parts.length > 1) { asked++; const vals = parts.map((p) => Number(p.split("= ")[1])); ask = { ask: { q: `From index ${i}, the choices total ${vals.join(" and ")}. best(${i})?`, ...pick(`${result}`, `${Math.min(...vals) === result ? Math.max(...vals) + 1 : Math.min(...vals)}`, asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `best(${i}) = ${result}`, note: String(result), ...ask, vars: { i, returns: result }, message: `${parts.join("; ")}. The best is ${result}.` });
      return result;
    };
    const ans = go(null, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", vars: { k }, message: `Cut [${arr.join(", ")}] into pieces of at most ${k}; each piece becomes its largest number repeated. best(i) is the biggest total for the numbers from index i on: try every length for the first piece, plus best of what's left. Each node is a call best(i).` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, vars: { answer: ans, calls }, done: "found", message: `The biggest total is ${ans}, after ${calls} calls for ${n + 1} different starting points. The repeats (red) grow exponentially with n.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table from the left",
  code: `function maxSumAfterPartitioning(arr, k)
    dp ← array of n + 1, all 0  // dp[i]: first i
    for i ← 1 to n
        hi ← 0
        for len ← 1 to min(k, i)
            hi ← max(hi, arr[i - len])
            here ← dp[i - len] + hi * len
            dp[i] ← max(dp[i], here)
    return dp[n]
`,
  run({ arr, k }, t) {
    const n = arr.length, dp: (number | string)[] = [0, ...Array(n).fill("")];
    const panel = (hl: Record<string, Tone>) => ({ title: "dp[i]: best for the first i", rows: [dp.map((v) => v)], colLabels: dp.map((_, i) => i), dense: true, tones: hl });
    let asked = 0;
    t.step({ title: "Start", line: 2, array: arr, vars: { k }, grid: panel({ "0,0": "settled" }),
      message: `dp[i] will be the biggest total for the first i numbers. The last piece of those i numbers has some length from 1 to ${k}: it is worth its largest number × its length, plus dp of what comes before it. dp[0] = 0.` });
    for (let i = 1; i <= n; i++) {
      let hi = 0;
      dp[i] = 0;
      for (let len = 1; len <= Math.min(k, i); len++) {
        t.op();
        hi = Math.max(hi, arr[i - len]);
        const before = dp[i] as number, cand = (dp[i - len] as number) + hi * len;
        dp[i] = Math.max(before, cand);
        let ask: Ask = {};
        if (asked < 2 && len > 1 && cand !== before) { asked++; ask = { ask: { q: `dp[${i}] is ${before} so far. The last ${len} numbers as one piece: ${dp[i - len]} + ${hi}×${len}. New dp[${i}]?`, ...pick(`${dp[i]}`, `${Math.min(before, cand)}`, asked) } }; }
        t.step({ ...ask, title: `dp[${i}], piece of ${len}`, key: i === n, line: 8, array: arr, tones: { ...range(0, i - len, "visited"), ...range(i - len, i, "found") }, grid: panel({ [`0,${i}`]: "found", [`0,${i - len}`]: "compare" }), vars: { i, len, hi },
          message: `Last piece arr[${i - len}..${i - 1}], largest ${hi}: ${dp[i - len]} + ${hi} × ${len} = ${cand}. ${cand > before ? `Better than ${before}: dp[${i}] = ${cand}.` : `Not better than ${before}.`}` });
      }
    }
    t.step({ title: `Answer ${dp[n]}`, line: 9, array: arr, vars: { answer: dp[n] }, grid: panel({ [`0,${n}`]: "found" }), done: "found",
      message: `dp[${n}] = ${dp[n]}. Each of the n positions tries up to k lengths: O(n · k) time and O(n) space.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => (i * 7) % 10), k: 3 }),
  [3, 6, 9, 12, 15],
);
