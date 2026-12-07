import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };
export const example: Input = { nums: [4, 1, 3] };
export const fields: InputField[] = [{ key: "nums", label: "balloon numbers", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.nums;
  if (a.length < 1 || a.length > 3) return { error: "Use 1 to 3 balloons, so the call tree fits." };
  if (a.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return { error: "Use whole numbers from 0 to 9." };
  return { input: { nums: a } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, k: number) => { if (wrong === right) wrong = String(Number(right) + 1); const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const row = (v: number[], l: number, r: number, k: number | null = null) => ({
  title: "v (1 added at both ends)", dense: true, rows: [v], colLabels: v.map((_, i) => i),
  tones: Object.fromEntries(v.map((_, i) => [`0,${i}`, (i === k ? "found" : i === l || i === r ? "compare" : i > l && i < r ? "active" : "discard") as Tone])),
});

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Choose the last balloon",
  code: `function maxCoins(nums)
    v ← [1] + nums + [1]
    return best(0, length(v) - 1)
function best(l, r)  // burst all strictly inside
    if r - l < 2
        return 0
    top ← 0
    for k ← l + 1 to r - 1  // k is burst last
        gain ← v[l] * v[k] * v[r]
        here ← best(l, k) + gain + best(k, r)
        top ← max(top, here)
    return top
`,
  run({ nums }, t) {
    const v = [1, ...nums, 1], tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, l: number, r: number): number => {
      calls++;
      const id = tree.add(parent, `${l},${r}`);
      label.set(id, `best(${l}, ${r})`);
      const again = seen.has(`${l},${r}`);
      seen.add(`${l},${r}`);
      if (r - l < 2) {
        tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `(${l}, ${r}): 0`, note: "0", grid: row(v, l, r), vars: { l, r, returns: 0 }, message: `${again ? "Again. " : ""}No balloons between ${l} and ${r}: 0 coins.` });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `best(${l}, ${r})`, grid: row(v, l, r), vars: { l, r },
        message: `${again ? `best(${l}, ${r}) again, worked out from scratch. ` : ""}Burst every balloon between ${l} and ${r}. Pick the one burst LAST: when it goes, its neighbours are v[${l}] = ${v[l]} and v[${r}] = ${v[r]}, whatever happened before. Try each.` });
      let top = 0;
      const tries: string[] = [];
      for (let k = l + 1; k < r; k++) {
        const left = go(id, l, k), right = go(id, k, r), gain = v[l] * v[k] * v[r], here = left + gain + right;
        tries.push(`${v[k]} last: ${left} + ${gain} + ${right} = ${here}`);
        top = Math.max(top, here);
      }
      let ask: Ask = {};
      if (asked < 2 && tries.length > 1) { asked++; const vals = tries.map((x) => Number(x.split("= ")[1])); ask = { ask: { q: `Between ${l} and ${r}: ${tries.map((x) => x.split(":")[0] + " gives " + x.split("= ")[1]).join(", ")}. best(${l}, ${r})?`, ...pick(`${top}`, `${Math.min(...vals) === top ? top + 1 : Math.min(...vals)}`, asked) } }; }
      tree.log({ id, kind: "call", line: 12, title: `best(${l}, ${r}) = ${top}`, note: String(top), ...ask, grid: row(v, l, r), vars: { l, r, returns: top }, message: `${tries.join("; ")}. Keep ${top}.` });
      return top;
    };
    const ans = go(null, 0, v.length - 1);
    tree.replay(t, {
      intro: { line: 3, title: "Start", grid: row(v, 0, v.length - 1), vars: {}, message: `Bursting a balloon pays its number times its current neighbours', and then those neighbours touch. Thinking about the FIRST burst is messy; think about the LAST one instead: its neighbours are the fixed ends. Each node "l,r" is a call on the balloons strictly between l and r.` },
      finish: (gr) => ({ line: 3, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `The most coins is ${ans}, after ${calls} calls. Ranges are solved again and again (red); with more balloons this grows exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table by range size",
  code: `function maxCoins(nums)
    v ← [1] + nums + [1], m ← length(v)
    dp ← m × m grid, all 0
    for gap ← 2 to m - 1
        for l ← 0 to m - 1 - gap
            r ← l + gap
            for k ← l + 1 to r - 1
                gain ← v[l] * v[k] * v[r]
                here ← dp[l][k] + gain + dp[k][r]
                dp[l][r] ← max(dp[l][r], here)
    return dp[0][m - 1]
`,
  run({ nums }, t) {
    const v = [1, ...nums, 1], m = v.length;
    const dp: (number | string)[][] = Array.from({ length: m }, (_, a) => Array.from({ length: m }, (_, b) => (b === a + 1 ? 0 : "")));
    const done: Record<string, Tone> = Object.fromEntries(Array.from({ length: m - 1 }, (_, a) => [`${a},${a + 1}`, "settled" as Tone]));
    const board = (hl: Record<string, Tone>) => ({ dense: true, rows: [["", ...v.map((x, i) => `${i}:${x}`)], ...dp.map((r, a) => [`${a}:${v[a]}`, ...r])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).map(([k, x]) => { const [a, b] = k.split(",").map(Number); return [`${a + 1},${b + 1}`, x]; })) });
    const D = (a: number, b: number) => dp[a][b] as number;
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: board({}), grid: row(v, 0, m - 1), vars: { m },
      message: `dp[l][r] (row l, column r) is the most coins from bursting every balloon strictly between l and r. Neighbouring positions hold none: 0. Fill wider ranges from narrower ones.` });
    for (let gap = 2; gap < m; gap++) for (let l = 0; l + gap < m; l++) {
      const r = l + gap;
      let top = 0, bestK = l + 1;
      const tries: string[] = [];
      for (let k = l + 1; k < r; k++) { t.op(); const here = D(l, k) + v[l] * v[k] * v[r] + D(k, r); tries.push(`${v[k]} last: ${D(l, k)} + ${v[l]}·${v[k]}·${v[r]} + ${D(k, r)} = ${here}`); if (here > top) { top = here; bestK = k; } }
      dp[l][r] = top;
      let ask: Ask = {};
      if (asked < 2 && gap === 2) { asked++; ask = { ask: { q: `Only balloon ${v[l + 1]} lies between ${l} and ${r}, with neighbours ${v[l]} and ${v[r]}. dp[${l}][${r}]?`, ...pick(`${top}`, `${v[l] + v[l + 1] + v[r]}`, asked) } }; }
      t.step({ ...ask, title: `(${l}, ${r}) = ${top}`, key: l === 0 && r === m - 1, line: 10, array: [], board: board({ [`${l},${r}`]: "found", [`${l},${bestK}`]: "compare", [`${bestK},${r}`]: "compare" }), grid: row(v, l, r, bestK), vars: { gap, l, r },
        message: `${tries.join("; ")}. Best: ${top}.` });
      done[`${l},${r}`] = "settled";
    }
    t.step({ title: `Answer ${dp[0][m - 1]}`, line: 11, array: [], board: board({ [`0,${m - 1}`]: "found" }), grid: row(v, 0, m - 1), vars: { answer: dp[0][m - 1] }, done: "found",
      message: `dp[0][${m - 1}] = ${dp[0][m - 1]}: the most coins for all the balloons. About n² / 2 ranges, each trying up to n last balloons: O(n³) time, O(n²) space.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 3) % 7 + 1) }),
  [1, 2, 3, 4, 5, 6, 7],
);
