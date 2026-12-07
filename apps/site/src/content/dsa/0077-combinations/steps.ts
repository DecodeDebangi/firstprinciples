import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; k: number };
export const example: Input = { n: 4, k: 2 };
export const fields: InputField[] = [
  { key: "n", label: "numbers 1 to n", kind: "number" },
  { key: "k", label: "pick k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 5) return { error: "n must be from 1 to 5, so every subset fits on screen." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.n) return { error: `k must be from 1 to ${raw.n}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const show = (s: number[]) => `[${s.join(",")}]`;
const out = (r: number[][]) => JSON.stringify(r);

function resultGrid(rs: number[][], fresh = 0) {
  const cells = rs.map(show), rows: string[][] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4));
  const tones: Record<string, Tone> = {};
  for (let i = rs.length - fresh; i < rs.length; i++) tones[`${Math.floor(i / 4)},${i % 4}`] = "found";
  return { title: `combinations so far (${rs.length})`, rows: rows.length ? rows : [["—"]], tones };
}

const every: Approach<Input> = {
  id: "every",
  name: "Every subset, keep size k",
  code: `function combine(n, k)
    result ← empty list
    for each subset s of 1 to n  // 2ⁿ of them
        if length(s) = k
            result.push(s)
    return result
`,
  run({ n, k }, t) {
    const nums = Array.from({ length: n }, (_, i) => i + 1), res: number[][] = [];
    t.step({ title: "Start", line: 2, array: nums, grid: resultGrid(res), vars: { n, k }, message: `Go through all 2^${n} = ${2 ** n} subsets of 1 to ${n} and keep the ones with exactly ${k} numbers.` });
    for (let m = 0; m < 1 << n; m++) {
      const s = nums.filter((_, i) => (m >> i) & 1);
      for (let i = 0; i < n; i++) t.op();
      const keep = s.length === k;
      if (keep) res.push(s);
      t.step({ title: s.length ? show(s) : "[ ]", line: keep ? 5 : 4, array: nums, tones: Object.fromEntries(s.map((x) => [x - 1, (keep ? "found" : "discard") as Tone])), grid: resultGrid(res, keep ? 1 : 0), vars: { subset: m + 1, size: s.length },
        message: keep ? `${show(s)} has ${k} numbers: keep it.` : `${s.length ? show(s) : "The empty subset"} has ${s.length} number${s.length === 1 ? "" : "s"}, not ${k}: skip it.` });
    }
    t.step({ title: "Answer", line: 6, array: nums, grid: resultGrid(res), vars: { answer: out(res) }, done: "found", message: `${res.length} combinations, but all ${2 ** n} subsets were built to find them: O(n · 2ⁿ).` });
  },
};

const backtrack: Approach<Input> = {
  id: "backtrack",
  name: "Backtracking with room to spare",
  code: `function combine(n, k)
    result, path ← [], []
    function backtrack(start)
        if length(path) = k
            result.push(copy(path))
            return
        need ← k - length(path)
        for i ← start to n - need + 1  // leave room
            path.push(i)  // choose
            backtrack(i + 1)  // explore
            path.pop()  // undo
    backtrack(1)
    return result
`,
  run({ n, k }, t) {
    const tree = new CallTree(), res: number[][] = [], path: number[] = [];
    const label = new Map<string, string>();
    let asked = 0;
    const go = (parent: string | null, start: number) => {
      const id = tree.add(parent, parent ? path[path.length - 1] : "start");
      label.set(id, show(path));
      if (path.length === k) {
        res.push([...path]);
        tree.log({ id, kind: "solution", title: `Keep ${show(path)}`, line: 5, note: show(path), grid: resultGrid(res, 1), vars: { path: show(path) }, message: `${show(path)} has ${k} numbers: record a copy and go back.` });
        return;
      }
      const need = k - path.length, hi = n - need + 1;
      let ask: Ask = {};
      if (parent && asked < 3 && start <= hi) { asked++; const opts = [`${start} to ${hi}`, hi < n ? `${start} to ${n}` : `1 to ${hi}`]; if (opts[0] !== opts[1]) { const o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `path ${show(path)} needs ${need} more and starts at ${start}. Which numbers can come next?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
      tree.log({ id, kind: "call", ...ask, title: parent ? `Choose ${path[path.length - 1]}` : "Start", line: 8, note: show(path), vars: { path: show(path), need },
        message: `path ${show(path)} needs ${need} more. ${start <= hi ? `Try ${start}${hi > start ? ` to ${hi}` : ""}: ${hi < n ? `starting any later leaves fewer than ${need} numbers.` : "every remaining number still leaves room."}` : "Nothing fits."}` });
      for (let i = start; i <= hi; i++) { path.push(i); go(id, i + 1); path.pop(); }
      if (hi + 1 <= n && hi + 1 >= start) {
        const pid = tree.add(id, hi + 1);
        tree.log({ id: pid, kind: "prune", title: `Skip ${hi + 1}`, line: 8, note: "✗", vars: { path: show(path), need },
          message: `Starting at ${hi + 1} leaves only ${n - hi} number${n - hi === 1 ? "" : "s"} (${hi + 1}${n > hi + 1 ? ` to ${n}` : ""}), fewer than the ${need} still needed, so the loop never goes there.` });
      }
    };
    go(null, 1);
    tree.replay(t, {
      intro: { title: "Plan", line: 12, message: `Build each combination in increasing order: choose a number, explore with only bigger ones after it, undo. A branch that can't reach ${k} numbers is never started.`, grid: resultGrid([]), vars: { path: "[]" } },
      finish: () => ({ title: "Answer", line: 13, message: `${res.length} combinations, each built once: O(k · C(n, k)) time; the recursion is only k deep.`, grid: resultGrid(res), vars: { answer: out(res) }, done: "found" }),
      stackLabel: (id) => `path ${label.get(id)}`,
    });
  },
};

export const approaches = { every, backtrack };

export const growth = measureGrowth(
  [{ approach: every, slot: 1 }, { approach: backtrack, slot: 2 }],
  (n) => ({ n, k: 2 }),
  [4, 8, 12, 16],
);
