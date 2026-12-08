import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { parseLinks } from "../../concepts/43-union-find/steps";

/** n people (numbered from 1) and the dislikes as "1-2, 1-3". */
export type Input = { n: number; dislikes: string };
export const example: Input = { n: 5, dislikes: "1-2, 1-3, 2-4, 3-4, 4-5" };
export const fields: InputField[] = [
  { key: "n", label: "people n", kind: "number" },
  { key: "dislikes", label: "dislikes (1-2, …)", kind: "raw" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 7) return { error: "Use 1 to 7 people so the drawing fits." };
  const l = parseLinks(raw.dislikes);
  if (l.some(([a, b]) => a < 1 || b < 1 || a > raw.n || b > raw.n)) return { error: `People are numbered 1 to ${raw.n}.` };
  if (l.some(([a, b]) => a === b)) return { error: "A dislike joins two different people." };
  if (l.length > 10) return { error: "Use at most 10 dislikes." };
  const seen = new Set<string>(), uniq = l.filter(([a, b]) => { const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (seen.has(k)) return false; seen.add(k); return true; });
  return { input: { n: raw.n, dislikes: uniq.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const grp = (c: number) => (c === 0 ? "A" : "B");
const side = (c: number): Tone => (c === 0 ? "side-a" : "side-b");
/** People 1..n on a circle, an edge per dislike; `color[p]` (or null) gives the tone and the A/B note. */
function view(n: number, pairs: [number, number][], color: (number | null)[], extra: Record<number, Tone> = {}, edges: Record<string, Tone> = {}): GraphData[] {
  const tones: Record<string, Tone> = {}, notes: Record<string, string> = {};
  for (let p = 1; p <= n; p++) { const c = color[p]; tones[p] = c === null ? "discard" : side(c); if (c !== null) notes[p] = grp(c); }
  for (const [p, tn] of Object.entries(extra)) tones[p] = tn;
  return [{ nodes: Array.from({ length: n }, (_, i) => ({ id: String(i + 1), label: i + 1 })), edges: pairs.map(([a, b]) => ({ a: String(a), b: String(b) })), tones, notes, edgeTones: edges }];
}
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const splits: Approach<Input> = {
  id: "splits",
  name: "Try every split",
  code: `function possibleBipartition(n, dislikes)
    for each split of people 2..n into A and B
        put person 1 in A
        ok ← true
        for each pair (a, b) in dislikes
            if a and b are in the same group
                ok ← false
        if ok then return true
    return false
`,
  run({ n, dislikes }, t) {
    const pairs = parseLinks(dislikes);
    t.step({ title: "Start", line: 2, array: [], graphs: view(n, pairs, Array(n + 1).fill(null)), vars: { splits: 2 ** (n - 1) },
      message: `Each line is a dislike: those two can't share a group. Person 1 can always go in A (swapping the groups changes nothing), so try all ${2 ** (n - 1)} ways to place the other ${n - 1} and check every dislike.` });
    let asked = 0;
    for (let mask = 0; mask < 2 ** (n - 1); mask++) {
      const color: (number | null)[] = [null, 0];
      for (let p = 2; p <= n; p++) color.push((mask >> (p - 2)) & 1);
      const bad = pairs.filter(([a, b]) => { t.op(); return color[a] === color[b]; });
      const ok = !bad.length;
      const A = [...Array(n).keys()].map((i) => i + 1).filter((p) => color[p] === 0), B = [...Array(n).keys()].map((i) => i + 1).filter((p) => color[p] === 1);
      const ask: Ask = asked < 1 && mask >= 2 && !ok ? (asked++, { ask: { q: `A = {${A.join(", ")}}, B = {${B.join(", ")}}. Does this split keep every disliking pair apart?`, ...pick("No", "Yes", 1) } }) : {};
      const edgeT = Object.fromEntries(bad.map(([a, b]) => [`${a}>${b}`, "miss" as Tone]));
      const extra = Object.fromEntries(bad.flatMap(([a, b]) => [[a, "miss" as Tone], [b, "miss" as Tone]]));
      if (ok) {
        t.step({ title: `Split ${mask + 1}: works`, key: true, line: 8, array: [], graphs: view(n, pairs, color), vars: { split: mask + 1, answer: "true" }, done: "found",
          message: `A = {${A.join(", ")}}, B = {${B.join(", ")}}: every dislike joins A to B. Return true. In the worst case all 2^(n − 1) splits are tried, each checking every dislike: O(2ⁿ · E).` });
        return;
      }
      t.step({ ...ask, title: `Split ${mask + 1}: ${bad.length} clash${bad.length === 1 ? "" : "es"}`, line: 7, array: [], graphs: view(n, pairs, color, extra, edgeT), vars: { split: mask + 1, clashes: bad.length },
        message: `A = {${A.join(", ")}}, B = {${B.join(", ")}}. ${bad.map(([a, b]) => `${a} and ${b}`).join(", ")} ${bad.length === 1 ? "dislike each other but share a group" : "are disliking pairs in a shared group"} (red). Try the next split.` });
    }
    t.step({ title: "Answer", line: 9, array: [], graphs: view(n, pairs, Array(n + 1).fill(null)), vars: { answer: "false" }, done: "notfound",
      message: `None of the ${2 ** (n - 1)} splits works: return false. Trying them all is O(2ⁿ · E).` });
  },
};

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Colour by DFS",
  code: `function possibleBipartition(n, dislikes)
    graph ← each person's list of dislikes
    color ← array of n + 1, all none
    for p ← 1 to n
        if color[p] is none
            if not paint(p, 0) then return false
    return true

function paint(p, c)
    color[p] ← c
    for each q in graph[p]
        if color[q] = c
            return false  // same group
        if color[q] is none
            if not paint(q, 1 - c) then return false
    return true
`,
  run({ n, dislikes }, t) {
    const pairs = parseLinks(dislikes);
    const g: number[][] = Array.from({ length: n + 1 }, () => []);
    for (const [a, b] of pairs) { g[a].push(b); g[b].push(a); }
    const color: (number | null)[] = Array(n + 1).fill(null);
    const stack: string[] = [];
    const frames = () => [...stack].reverse();
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], graphs: view(n, pairs, color), stack: [], stackTitle: "Calls, newest on top", vars: {},
      message: `Put someone in group A. Everyone they dislike must go in B, everyone those people dislike in A, and so on: each placement forces the next. A depth-first search makes those placements, and fails if two people who dislike each other are forced into the same group.` });
    const paint = (p: number, c: number, from: number | null): boolean => {
      color[p] = c;
      stack.push(`paint(${p}, ${grp(c)})`);
      const ask: Ask = from !== null && asked < 2 ? (asked++, { ask: { q: `${from} is in group ${grp(1 - c)}, and ${from} dislikes ${p}. Which group must ${p} join?`, ...pick(grp(c), grp(1 - c), asked) } }) : {};
      t.step({ ...ask, title: `paint(${p}, ${grp(c)})`, line: 10, array: [], graphs: view(n, pairs, color, { [p]: "active" }), stack: frames(), stackTitle: "Calls, newest on top", vars: { p, c: grp(c) },
        message: `${from === null ? `${p} has no group yet: start a new search with ${p} in A.` : `${from} dislikes ${p}, so ${p} goes in the other group, ${grp(c)}.`} ${p} dislikes ${g[p].length ? g[p].join(", ") : "nobody"}.` });
      for (const q of g[p]) {
        t.op();
        if (color[q] === c) {
          t.step({ title: `${p} and ${q} clash`, line: 13, array: [], graphs: view(n, pairs, color, { [p]: "miss", [q]: "miss" }, { [pairs.some(([a, b]) => a === p && b === q) ? `${p}>${q}` : `${q}>${p}`]: "miss" }), stack: frames(), stackTitle: "Calls, newest on top", vars: { answer: "false" }, done: "notfound",
            message: `${q} is already in ${grp(c)}, the same group as ${p}, but they dislike each other. No split can work: return false all the way up.` });
          return false;
        }
        if (color[q] === null && !paint(q, 1 - c, p)) return false;
      }
      stack.pop();
      t.step({ title: `paint(${p}) returns`, line: 16, array: [], graphs: view(n, pairs, color, { [p]: "compare" }), stack: frames(), stackTitle: "Calls, newest on top", vars: { p, c: grp(c) },
        message: `Everyone ${p} dislikes is in group ${grp(1 - c)}: no clash around ${p}. The call returns true and leaves the stack.` });
      return true;
    };
    for (let p = 1; p <= n; p++) {
      t.op();
      if (color[p] === null && !paint(p, 0, null)) return;
    }
    t.step({ title: "Answer", line: 7, array: [], graphs: view(n, pairs, color), stack: [], stackTitle: "Calls, newest on top", vars: { answer: "true" }, done: "found",
      message: `Everyone has a group and every dislike joins A to B: return true. Each person is painted once and each dislike checked from both ends: O(n + E) time, O(n + E) space for the lists, colours and calls.` });
  },
};

export const approaches = { splits, dfs };

/** A ring of n people, each disliking the next: with n odd it can't be split, so every split is tried. */
export const growth = measureGrowth(
  [{ approach: splits, slot: 1 }, { approach: dfs, slot: 3 }],
  (n) => ({ n, dislikes: Array.from({ length: n }, (_, i) => `${i + 1}-${((i + 1) % n) + 1}`).join(", ") }),
  [3, 5, 7, 9, 11, 13],
);
