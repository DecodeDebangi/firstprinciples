import type { Approach, InputField, Prepared, Tone } from "@firstprinciples/ui";
import { UnionFind, parseLinks, unionSteps } from "../../concepts/43-union-find/steps";
import { graphOf } from "../0547-number-of-provinces/steps";

/** n nodes and the edges as "0-1, 1-2". */
export type Input = { n: number; links: string };
export const example: Input = { n: 6, links: "0-1, 1-2, 2-3, 3-0, 3-4, 4-5" };
export const fields: InputField[] = [
  { key: "n", label: "nodes n", kind: "number" },
  { key: "links", label: "edges (0-1, …)", kind: "raw" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 7) return { error: "Use 1 to 7 nodes so the drawing fits." };
  const l = parseLinks(raw.links);
  if (l.some(([a, b]) => a >= raw.n || b >= raw.n)) return { error: `Nodes are numbered 0 to ${raw.n - 1}.` };
  if (l.some(([a, b]) => a === b)) return { error: "An edge must join two different nodes." };
  if (l.length > 10) return { error: "Use at most 10 edges." };
  const seen = new Set<string>(), uniq = l.filter(([a, b]) => { const key = a < b ? `${a}-${b}` : `${b}-${a}`; if (seen.has(key)) return false; seen.add(key); return true; });
  return { input: { n: raw.n, links: uniq.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const adjOf = (n: number, links: string) => { const g: number[][] = Array.from({ length: n }, () => []); for (const [a, b] of parseLinks(links)) { g[a].push(b); g[b].push(a); } return g; };
const side = (c: number): Tone => (c === 0 ? "side-a" : "side-b");

const bfs: Approach<Input> = {
  id: "bfs",
  name: "Colour by breadth-first search",
  code: `function isBipartite(graph)
    color ← array of n, all none
    for each node s
        if color[s] is none
            color[s] ← 0, queue ← [s]
            while queue not empty
                u ← queue.popFront()
                for each v in graph[u]
                    if color[v] is none
                        color[v] ← 1 - color[u]
                        queue.push(v)
                    else if color[v] = color[u]
                        return false  // same side
    return true
`,
  run({ n, links }, t) {
    const g = adjOf(n, links), color: (number | null)[] = Array(n).fill(null);
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(color.map((c, i) => [i, c === null ? "discard" : side(c)] as [number, Tone])), ...extra });
    const notes = () => Object.fromEntries(color.map((c, i) => [i, c === null ? "" : c ? "B" : "A"]).filter(([, s]) => s));
    let asked = 0;
    t.step({ title: "Start", line: 3, array: [], graphs: graphOf(n, links, tones(), notes()), vars: {}, message: `Bipartite means the nodes split into two sides, A and B, with every edge going between the sides. Colour a node A, its neighbours B, theirs A, and so on; a clash means it can't be done.` });
    for (let s = 0; s < n; s++) {
      if (color[s] !== null) continue;
      color[s] = 0;
      const q = [s];
      t.step({ title: `Start at ${s}`, line: 5, array: [], graphs: graphOf(n, links, tones({ [s]: "found" }), notes()), stack: [...q].reverse().map(String), stackTitle: "Queue, front on top", vars: { node: s }, message: `Node ${s} has no colour yet: put it on side A and search from it.` });
      while (q.length) {
        const u = q.shift()!;
        const fresh: number[] = [];
        for (const v of g[u]) {
          t.op();
          if (color[v] === null) { color[v] = 1 - color[u]!; q.push(v); fresh.push(v); }
          else if (color[v] === color[u]) {
            t.step({ title: `${u}–${v} clash`, line: 13, array: [], graphs: graphOf(n, links, tones({ [u]: "miss", [v]: "miss" }), notes()), stack: [...q].reverse().map(String), stackTitle: "Queue, front on top", vars: { answer: "false" }, done: "notfound", message: `${u} and ${v} are joined but both on side ${color[u] ? "B" : "A"}. The two sides can't be split: false.` });
            return;
          }
        }
        let ask: Ask = {};
        if (asked < 3 && fresh.length) { asked++; const right = color[u] ? "A" : "B", opts = [right, right === "A" ? "B" : "A"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${u} is on side ${color[u] ? "B" : "A"}. Which side do its uncoloured neighbours go on?`, options: o2, answer: o2.indexOf(right) } }; }
        t.step({ ...ask, title: `From ${u}`, line: fresh.length ? 10 : 7, array: [], graphs: graphOf(n, links, tones({ [u]: "compare" }), notes()), stack: [...q].reverse().map(String), stackTitle: "Queue, front on top", vars: { node: u },
          message: fresh.length ? `${u} is on side ${color[u] ? "B" : "A"}, so ${fresh.join(", ")} go${fresh.length === 1 ? "es" : ""} on side ${color[u] ? "A" : "B"}.${g[u].length > fresh.length ? " Its other neighbours are already on the other side: fine." : ""}` : `All of ${u}'s neighbours are already on the other side: fine.` });
      }
    }
    t.step({ title: "Answer", line: 14, array: [], graphs: graphOf(n, links, tones(), notes()), vars: { answer: "true" }, done: "found", message: `Every edge joins A to B: true. Each node and edge is handled once: O(V + E).` });
  },
};

const uf: Approach<Input> = {
  id: "unionFind",
  name: "Union-find",
  code: `function isBipartite(graph)
    for each node u
        for each v in graph[u]
            if find(u) = find(v)
                return false  // same side
            union(graph[u][0], v)  // u's neighbours
    return true
`,
  run({ n, links }, t) {
    const g = adjOf(n, links), U = new UnionFind(n, true, true);
    t.step({ title: "Start", line: 2, array: [], trees: U.view(), grid: U.panel(), vars: {}, message: `All of a node's neighbours must sit on the same side (the one opposite it). So union each node's neighbours into one group. If a node ever ends up in the same group as a neighbour, both sides would be the same: not bipartite.` });
    let asked = 0;
    for (let u = 0; u < n; u++) for (const v of g[u]) {
      t.op();
      const same = U.findRoot(u) === U.findRoot(v);
      if (same) {
        t.step({ title: `${u}, ${v}: same group`, line: 5, array: [], trees: U.view({ [u]: "miss", [v]: "miss" }), grid: U.panel([u, v]), vars: { answer: "false" }, done: "notfound", message: `${u} and ${v} are joined by an edge, but they were forced into the same group, so they'd be on the same side: false.` });
        return;
      }
      if (g[u][0] === v) {
        t.step({ title: `${u}: check ${v}`, line: 4, array: [], trees: U.view({ [u]: "compare", [v]: "compare" }), grid: U.panel([u, v]), vars: { u, v }, message: `${u} and ${v} are in different groups: fine. ${v} is ${u}'s first neighbour, the one the others join.` });
        continue;
      }
      unionSteps(U, g[u][0], v, t, { find: 6, same: 6, link: 6 }, () => ({}), asked++ === 0, ["first", "v"]);
    }
    t.step({ title: "Answer", line: 7, array: [], trees: U.view(), grid: U.panel(), vars: { answer: "true" }, done: "found", message: `No node shares a group with a neighbour: true. About O(V + E) finds and unions, each nearly O(1).` });
  },
};

export const approaches = { bfs, unionFind: uf };
