import type { Approach, GraphData, InputField, Prepared, Tone } from "@firstprinciples/ui";

/** edges as flat pairs (a, b), both directions; nodes are 1 to n and the copy starts at node 1. */
export type Input = { n: number; edges: number[] };

export const example: Input = { n: 4, edges: [1, 2, 2, 3, 3, 1, 3, 4] };

export const fields: InputField[] = [
  { key: "n", label: "nodes n", kind: "number" },
  { key: "edges", label: "edges (a, b)", kind: "numbers" },
];

const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]] as const);

export function prepare(raw: Input): Prepared<Input> {
  const { n, edges: e } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 7) return { error: "Use 1 to 7 nodes so both graphs fit." };
  if (e.length % 2) return { error: "Edges come in pairs: a, b." };
  if (e.length > 24) return { error: "Use at most 12 edges." };
  if (e.some((v) => !Number.isInteger(v) || v < 1 || v > n)) return { error: `Nodes are numbered 1 to ${n}.` };
  const seen = new Set<string>();
  for (const [a, b] of pairs(e)) {
    if (a === b) return { error: `Node ${a} can't be its own neighbour here.` };
    const k = [a, b].sort().join(",");
    if (seen.has(k)) return { error: `The edge ${a} – ${b} is listed twice.` };
    seen.add(k);
  }
  const adj = adjacency(raw);
  const reach = new Set([1]);
  const q = [1];
  while (q.length) for (const v of adj[q.shift()!]) if (!reach.has(v)) { reach.add(v); q.push(v); }
  if (reach.size < n) return { error: "Every node must be connected to node 1, as in the problem." };
  return { input: raw };
}

/** Neighbour lists in the order the edges are listed. */
function adjacency({ n, edges }: Input) {
  const adj: number[][] = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of pairs(edges)) { adj[a].push(b); adj[b].push(a); }
  return adj;
}

function setup(input: Input) {
  const { n } = input;
  const pos = Object.fromEntries(Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [String(i + 1), n === 1 ? { x: 0.5, y: 0.5 } : { x: 0.5 + 0.42 * Math.cos(angle), y: 0.5 + 0.45 * Math.sin(angle) }];
  }));
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i + 1), label: i + 1 }));
  const edges = pairs(input.edges).map(([a, b]) => ({ a: String(a), b: String(b) }));
  const ek = (a: number, b: number) => (edges.some((e) => e.a === String(a) && e.b === String(b)) ? `${a}>${b}` : `${b}>${a}`);
  /** The original, and the copy so far: its nodes, and each edge once either end has linked it. */
  const draw = (made: Set<number>, links: Set<string>, otones: Record<number, Tone>, ctones: Record<number, Tone>, oedge: Record<string, Tone> = {}, at?: number): GraphData[] => [
    { label: "original", nodes, edges, pos, tones: otones, edgeTones: oedge, pointers: at === undefined ? {} : { u: String(at) } },
    { label: "copy", nodes: nodes.filter((x) => made.has(Number(x.id))), edges: edges.filter((e) => links.has(`${e.a}>${e.b}`)), pos, tones: ctones },
  ];
  return { draw, ek };
}

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Depth-first, copying on the way down",
  code: `function cloneGraph(node)
    copies ← empty map  // original → copy
    function clone(u)
        if u in copies
            return copies[u]
        c ← new node with u.val
        copies[u] ← c  // before the neighbours!
        for each v in u.neighbors
            c.neighbors.push(clone(v))
        return c
    return clone(node)
`,
  run(input, t) {
    const adj = adjacency(input);
    const G = setup(input);
    const made = new Set<number>();
    const links = new Set<string>();
    const path: number[] = [];
    const used: Record<string, Tone> = {};
    const otones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries([...made].map((m) => [m, "settled" as Tone])), ...Object.fromEntries(path.map((p) => [p, "side-a" as Tone])), ...extra });
    const ctones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries([...made].map((m) => [m, "settled" as Tone])), ...extra });
    const panel = () => ({ stack: path.map((p) => `clone(${p})`), map: { title: "copies", entries: [...made].map((m) => [String(m), `copy of ${m}`] as [string, string]) } });
    t.step({ title: "The plan", line: 2, array: [], graphs: G.draw(made, links, {}, {}), ...panel(), vars: {},
      message: "Build a separate graph with the same shape: one new node per original node, linked the same way. The map from each original node to its copy does two jobs: it finds the copy when a neighbour is linked, and it stops the search from going round a cycle forever." });
    const clone = (u: number, from?: number): void => {
      t.op();
      if (made.has(u)) {
        if (from !== undefined) {
          links.add(G.ek(from, u));
          used[G.ek(from, u)] = "settled";
          t.step({ title: `${u} already copied`, ask: { q: `clone(${from}) asks for clone(${u}). Node ${u} is already in the map. What happens?`, options: [`Return its copy; link ${from}'s copy to it`, `Make another copy of ${u}`], answer: 0 },
            line: 5, array: [], graphs: G.draw(made, links, otones({ [u]: "compare" }), ctones({ [u]: "found", [from]: "active" }), { ...used, [G.ek(from, u)]: "found" }, u), ...panel(), vars: { u },
            message: `${u} has a copy already, so return it: copy ${from} gets copy ${u} as a neighbour. No new node, and no going round the loop again.` });
        }
        return;
      }
      made.add(u);
      path.push(u);
      if (from !== undefined) used[G.ek(from, u)] = "active";
      t.step({ title: `Copy ${u}`, line: 7, array: [], graphs: G.draw(made, links, otones({ [u]: "active" }), ctones({ [u]: "found" }), used, u), ...panel(), vars: { u },
        message: `clone(${u}): make a copy of ${u} and record it in the map right away, before visiting its neighbours ${adj[u].join(", ")}. A neighbour that leads back to ${u} will then find it.` });
      for (const v of adj[u]) { t.op(); clone(v, u); }
      path.pop();
      if (from !== undefined) { links.add(G.ek(from, u)); used[G.ek(from, u)] = "settled"; }
      t.step({ title: `Copy ${u} complete`, line: from === undefined ? 11 : 10, array: [], graphs: G.draw(made, links, otones({ [u]: "found" }), ctones({ [u]: "found", ...(from !== undefined ? { [from]: "active" } : {}) }), used, u), ...panel(), vars: { u },
        message: from === undefined ? `Every neighbour of ${u} is linked, so copy ${u} is complete, and with it the whole copy. Each node was copied once and each edge followed from both ends: O(V + E).` : `Copy ${u} has all ${adj[u].length} of its neighbours: return it, and copy ${from} links to it.` });
    };
    clone(1);
    t.step({ title: "Done", line: 11, array: [], graphs: G.draw(made, links, otones(), ctones(), used), ...panel(), vars: { nodes: made.size, edges: links.size }, done: "found",
      message: `Return the copy of node 1. It has the same ${made.size} nodes and ${links.size} edges as the original, but none of its nodes are shared with it.` });
  },
};

const bfs: Approach<Input> = {
  id: "bfs",
  name: "Breadth-first, with a queue",
  code: `function cloneGraph(node)
    copies ← map of [node → new node with node.val]
    queue ← queue of [node]
    while queue not empty
        u ← queue.popFront()
        for each v in u.neighbors
            if v not in copies
                copies[v] ← new node with v.val
                queue.push(v)
            copies[u].neighbors.push(copies[v])
    return copies[node]
`,
  run(input, t) {
    const adj = adjacency(input);
    const G = setup(input);
    const made = new Set<number>([1]);
    const links = new Set<string>();
    const queue = [1];
    const done = new Set<number>();
    const used: Record<string, Tone> = {};
    const otones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries([...made].map((m) => [m, (done.has(m) ? "settled" : "side-b") as Tone])), ...extra });
    const ctones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries([...made].map((m) => [m, "settled" as Tone])), ...extra });
    const panel = () => ({ stack: [...queue].reverse().map((q) => `node ${q}`), stackTitle: "Queue, front on top", map: { title: "copies", entries: [...made].map((m) => [String(m), `copy of ${m}`] as [string, string]) } });
    t.step({ title: "Copy node 1", line: 3, array: [], graphs: G.draw(made, links, otones({ 1: "found" }), ctones({ 1: "found" })), ...panel(), vars: {},
      message: "Copy node 1 and put it in the queue. Each node taken from the queue gets its copy linked to the copies of all its neighbours, copying any neighbour seen for the first time." });
    while (queue.length) {
      const u = queue.shift()!;
      t.op();
      const fresh: number[] = [];
      for (const v of adj[u]) {
        t.op();
        if (!made.has(v)) { made.add(v); queue.push(v); fresh.push(v); }
        links.add(G.ek(u, v));
        used[G.ek(u, v)] = "settled";
      }
      done.add(u);
      const n0 = adj[u].find((v) => !fresh.includes(v));
      t.step({ title: `Take ${u}`, ...(n0 !== undefined && fresh.length ? { ask: { q: `Node ${u}'s neighbours are ${adj[u].join(", ")}. Which of them need a new copy?`, options: [fresh.join(", "), adj[u].join(", ")], answer: 0 } } : {}),
        line: fresh.length ? 9 : 10, array: [], graphs: G.draw(made, links, otones({ [u]: "found", ...Object.fromEntries(fresh.map((f) => [f, "active" as Tone])) }), ctones({ [u]: "found", ...Object.fromEntries(fresh.map((f) => [f, "active" as Tone])) }), used, u), ...panel(), vars: { u },
        message: `Take ${u}. Its neighbours: ${adj[u].join(", ")}. ${fresh.length ? `${fresh.join(", ")} ${fresh.length === 1 ? "has" : "have"} no copy yet: make ${fresh.length === 1 ? "it" : "them"} and queue ${fresh.length === 1 ? "it" : "them"}. ` : "All already have copies. "}Link copy ${u} to each neighbour's copy.` });
    }
    t.step({ title: "Done", line: 11, array: [], graphs: G.draw(made, links, otones(), ctones(), used), ...panel(), vars: { nodes: made.size, edges: links.size }, done: "found",
      message: `The queue is empty. Return the copy of node 1: ${made.size} nodes and ${links.size} edges, the same shape, no shared nodes. Each node is queued once and each edge handled from both ends: O(V + E).` });
  },
};

export const approaches = { dfs, bfs };
