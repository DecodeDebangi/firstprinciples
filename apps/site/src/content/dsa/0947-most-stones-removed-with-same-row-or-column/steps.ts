import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { UnionFind, unionSteps } from "../../concepts/43-union-find/steps";

/** stones flat: r0, c0, r1, c1, ... */
export type Input = { stones: number[] };
export const example: Input = { stones: [0, 0, 0, 2, 1, 1, 2, 1, 2, 3, 3, 0] };
export const fields: InputField[] = [{ key: "stones", label: "stones (row, column pairs)", kind: "numbers", max: 16 }];

const pairs = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as [number, number]);
export function prepare(raw: Input): Prepared<Input> {
  const v = raw.stones;
  if (!v.length || v.length % 2) return { error: "Give the stones as row, column pairs." };
  if (v.length > 16) return { error: "Use at most 8 stones." };
  const ps = pairs(v);
  if (ps.some(([r, c]) => !Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r > 4 || c > 4)) return { error: "Rows and columns go from 0 to 4." };
  if (new Set(ps.map(([r, c]) => `${r},${c}`)).size !== ps.length) return { error: "Two stones can't share a square." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const groupTone = (g: number): Tone => (g % 2 ? "settled" : "side-a");
function boardOf(ps: [number, number][], tones: Record<number, Tone> = {}) {
  const R = Math.max(...ps.map((p) => p[0])) + 1, C = Math.max(...ps.map((p) => p[1])) + 1;
  const rows = Array.from({ length: R }, () => Array(C).fill(""));
  const bt: Record<string, Tone> = {};
  ps.forEach(([r, c], i) => { rows[r][c] = `s${i}`; if (tones[i]) bt[`${r},${c}`] = tones[i]; });
  return { rows, tones: bt, labels: true };
}

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Search groups of stones",
  code: `function removeStones(stones)
    seen ← empty set, groups ← 0
    function dfs(i)
        seen.add(i)
        for each j not in seen
            if j shares a row or column with i
                dfs(j)
    for i ← 0 to n - 1
        if i not in seen
            groups += 1, dfs(i)
    return n - groups  // one stone stays per group
`,
  run({ stones }, t) {
    const ps = pairs(stones), n = ps.length, group: number[] = Array(n).fill(0);
    let groups = 0, asked = 0;
    const stack: string[] = [];
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(group.map((g, i) => [i, g ? groupTone(g) : undefined]).filter(([, x]) => x)), ...extra });
    t.step({ title: "Start", line: 8, array: [], board: boardOf(ps), vars: { stones: n }, message: `Stones that share a row or a column, directly or through others, form a group. A group can always be removed down to one stone, so the answer is stones minus groups.` });
    const go = (i: number) => {
      group[i] = groups;
      stack.push(`dfs(s${i})`);
      t.step({ title: `Reach s${i}`, line: 4, array: [], board: boardOf(ps, tones({ [i]: "active" })), stack: [...stack], vars: { groups }, message: `Stone s${i} at (${ps[i][0]}, ${ps[i][1]}) joins group ${groups}. Look for unseen stones in its row or column.` });
      for (let j = 0; j < n; j++) { t.op(); if (!group[j] && (ps[j][0] === ps[i][0] || ps[j][1] === ps[i][1])) go(j); }
      stack.pop();
    };
    for (let i = 0; i < n; i++) {
      if (group[i]) continue;
      let ask: Ask = {};
      if (asked < 1 && groups > 0) { asked++; const opts = ["It starts a new group", "It joins the last group"]; ask = { ask: { q: `Stone s${i} wasn't reached by any search so far. What does that mean?`, options: opts, answer: 0 } }; }
      groups++;
      t.step({ ...ask, title: `Group ${groups}`, line: 10, array: [], board: boardOf(ps, tones({ [i]: "compare" })), stack: [], vars: { groups }, message: `s${i} wasn't reached by any earlier search: it starts group ${groups}.` });
      go(i);
    }
    t.step({ title: "Answer", line: 11, array: [], board: boardOf(ps, tones()), stack: [], vars: { answer: n - groups }, done: "found", message: `${n} stones in ${groups} group${groups === 1 ? "" : "s"}: ${n} − ${groups} = ${n - groups} can be removed. Each stone compared with every other: O(n²).` });
  },
};

const lines: Approach<Input> = {
  id: "lines",
  name: "Union rows with columns",
  code: `function removeStones(stones)
    // each stone joins its row to its column
    for each (r, c) in stones
        union(row r, column c)
    groups ← number of distinct find(row r)
    return n - groups
`,
  run({ stones }, t) {
    const ps = pairs(stones), n = ps.length;
    const rows = [...new Set(ps.map((p) => p[0]))].sort((a, b) => a - b), cols = [...new Set(ps.map((p) => p[1]))].sort((a, b) => a - b);
    const names = [...rows.map((r) => `r${r}`), ...cols.map((c) => `c${c}`)];
    const U = new UnionFind(names.length, true, true, names);
    const ri = (r: number) => rows.indexOf(r), ci = (c: number) => rows.length + cols.indexOf(c);
    t.step({ title: "Start", line: 3, array: [], trees: U.view(), grid: U.panel(), vars: { stones: n }, message: `Instead of comparing stones, think of rows and columns as the items. A stone at (r, c) links row r with column c. Stones in the same group of lines are in the same group of stones.` });
    ps.forEach(([r, c], i) => { unionSteps(U, ri(r), ci(c), t, { find: 4, same: 4, link: 4 }, () => ({}), i === 1, ["row", "column"]); });
    const roots = new Set(ps.map(([r]) => U.findRoot(ri(r))));
    t.op();
    t.step({ title: "Answer", line: 6, array: [], trees: U.view(), grid: U.panel(), vars: { groups: roots.size, answer: n - roots.size }, done: "found", message: `The lines form ${roots.size} group${roots.size === 1 ? "" : "s"}, so ${n} − ${roots.size} = ${n - roots.size} stones can be removed. One union per stone, nearly O(1) each: O(n · α(n)).` });
  },
};

export const approaches = { dfs, lines };

export const growth = measureGrowth(
  [{ approach: dfs, slot: 1 }, { approach: lines, slot: 2 }],
  (n) => ({ stones: Array.from({ length: n }, (_, i) => [i, (i * 3) % n]).flat() }),
  [8, 16, 32, 64],
);
