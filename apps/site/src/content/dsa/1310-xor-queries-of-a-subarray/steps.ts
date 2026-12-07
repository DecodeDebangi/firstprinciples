import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** queries as flat pairs (l, r), 0-based and inclusive. */
export type Input = { arr: number[]; queries: number[] };

export const example: Input = { arr: [5, 2, 7, 1, 6], queries: [0, 2, 1, 4, 3, 3, 2, 3] };

export const fields: InputField[] = [
  { key: "arr", label: "arr", kind: "numbers" },
  { key: "queries", label: "queries (l, r pairs)", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { arr, queries: q } = raw;
  if (!arr.length || arr.length > 9) return { error: "Use 1 to 9 numbers so the animation fits." };
  if (arr.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return { error: "Use whole numbers from 0 to 255." };
  if (!q.length || q.length % 2) return { error: "Queries come in pairs: l, r." };
  if (q.length > 12) return { error: "Use at most 6 queries." };
  for (let i = 0; i < q.length; i += 2) if (!(Number.isInteger(q[i]) && Number.isInteger(q[i + 1]) && 0 <= q[i] && q[i] <= q[i + 1] && q[i + 1] < arr.length)) return { error: `Each query needs 0 ≤ l ≤ r ≤ ${arr.length - 1}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pairs = (q: number[]) => Array.from({ length: q.length / 2 }, (_, i) => [q[2 * i], q[2 * i + 1]] as const);
const bin = (x: number) => x.toString(2).padStart(3, "0");

const direct: Approach<Input> = {
  id: "direct",
  name: "XOR each range",
  code: `function xorQueries(arr, queries)
    out ← empty list
    for each (l, r) in queries
        x ← 0
        for i ← l to r
            x ← x xor arr[i]
        out.push(x)
    return out
`,
  run({ arr, queries }, t) {
    const out: number[] = [];
    t.step({ title: "Start", line: 2, array: arr, vars: { out: "[]" },
      message: "For each query, XOR the numbers from l to r, one by one. XOR works bit by bit: 1 where the two bits differ." });
    for (const [l, r] of pairs(queries)) {
      let x = 0;
      const parts: string[] = [];
      for (let i = l; i <= r; i++) { t.op(); x ^= arr[i]; parts.push(String(arr[i])); }
      out.push(x);
      t.step({ title: `[${l}, ${r}] → ${x}`, key: true, line: 7, array: arr, range: [l, r], tones: Object.fromEntries(Array.from({ length: r - l + 1 }, (_, k) => [l + k, "active" as Tone])), vars: { x, out: JSON.stringify(out) },
        message: `Query (${l}, ${r}): ${parts.join(" xor ")} = ${x}. That took ${r - l + 1} step${r === l ? "" : "s"}.` });
    }
    t.step({ title: "Answer", line: 8, array: arr, vars: { answer: JSON.stringify(out) }, done: "found",
      message: `[${out.join(", ")}]. Each query walks its whole range: up to O(n) per query, O(n · q) in all.` });
  },
};

const prefix: Approach<Input> = {
  id: "prefix",
  name: "Prefix XOR",
  code: `function xorQueries(arr, queries)
    n ← length(arr)
    pre ← array of n + 1, all 0
    for i ← 0 to n - 1
        pre[i + 1] ← pre[i] xor arr[i]
    out ← empty list
    for each (l, r) in queries
        out.push(pre[r + 1] xor pre[l])
    return out
`,
  run({ arr, queries }, t) {
    const n = arr.length, pre = Array(n + 1).fill(0);
    const filled = new Set([0]);
    const panel = (tones: Record<string, Tone> = {}) => ({ title: "pre[i]: xor of arr[0..i - 1]", rows: [pre.map((v, i) => (filled.has(i) ? v : ""))], colLabels: pre.map((_, i) => i), tones });
    let asked = 0;
    t.step({ title: "pre[0] = 0", line: 3, array: arr, grid: panel({ "0,0": "found" }), vars: {},
      message: "pre[i] is the XOR of the first i numbers. Since x xor x = 0, the XOR of arr[l..r] is pre[r + 1] xor pre[l]: the shared front part cancels." });
    for (let i = 0; i < n; i++) {
      t.op();
      pre[i + 1] = pre[i] ^ arr[i]; filled.add(i + 1);
      t.step({ title: `pre[${i + 1}] = ${pre[i + 1]}`, line: 5, array: arr, pointers: { i }, tones: { [i]: "active" }, grid: panel({ [`0,${i + 1}`]: "found", [`0,${i}`]: "compare" }), vars: { [`pre[${i + 1}]`]: `${pre[i]} xor ${arr[i]} = ${pre[i + 1]}` },
        message: `${pre[i]} (${bin(pre[i])}) xor ${arr[i]} (${bin(arr[i])}) = ${pre[i + 1]} (${bin(pre[i + 1])}).` });
    }
    const out: number[] = [];
    for (const [l, r] of pairs(queries)) {
      t.op();
      const v = pre[r + 1] ^ pre[l];
      let ask: Ask = {};
      if (asked < 2) { asked++; const o = [`pre[${r + 1}] xor pre[${l}]`, `pre[${r}] xor pre[${l}]`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `Query (${l}, ${r}). Which two prefixes give it?`, options: opts, answer: opts.indexOf(o[0]) } }; }
      out.push(v);
      t.step({ ...ask, title: `[${l}, ${r}] → ${v}`, key: true, line: 8, array: arr, range: [l, r], tones: Object.fromEntries(Array.from({ length: r - l + 1 }, (_, k) => [l + k, "active" as Tone])), grid: panel({ [`0,${r + 1}`]: "found", [`0,${l}`]: "compare" }), vars: { out: JSON.stringify(out) },
        message: `pre[${r + 1}] xor pre[${l}] = ${pre[r + 1]} xor ${pre[l]} = ${v}. The first ${l} number${l === 1 ? "" : "s"} appear in both and cancel. One step, however long the range.` });
    }
    t.step({ title: "Answer", line: 9, array: arr, grid: panel(), vars: { answer: JSON.stringify(out) }, done: "found",
      message: `[${out.join(", ")}]. O(n) to build the prefixes, then O(1) per query: O(n + q).` });
  },
};

export const approaches = { direct, prefix };

export const growth = measureGrowth(
  [{ approach: direct, slot: 1 }, { approach: prefix, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => (i * 37) % 256), queries: Array.from({ length: n }, () => [0, n - 1]).flat() }),
  [8, 16, 32, 64, 128],
);
