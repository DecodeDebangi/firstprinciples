import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { parseLinks } from "../../concepts/43-union-find/steps";

/** n nodes (numbered from 0) and the edges as "0-1, 1-2". */
export type Input = { n: number; edges: string };
export const example: Input = { n: 5, edges: "0-1, 1-2, 2-3, 1-4" };
export const fields: InputField[] = [
  { key: "n", label: "nodes n (up to 5)", kind: "number" },
  { key: "edges", label: "edges (like 0-1, 1-2)", kind: "text" },
];

const pairsOf = (s: string) => parseLinks(s);
function adjOf(n: number, pairs: [number, number][]) {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of pairs) { adj[a].push(b); adj[b].push(a); }
  for (const l of adj) l.sort((x, y) => x - y);
  return adj;
}
/** Steps from s to every node, and the node each was reached from. */
function bfsFrom(adj: number[][], s: number) {
  const d = Array(adj.length).fill(-1), from = Array(adj.length).fill(-1), q = [s];
  d[s] = 0;
  while (q.length) { const x = q.shift()!; for (const y of adj[x]) if (d[y] < 0) { d[y] = d[x] + 1; from[y] = x; q.push(y); } }
  return { d, from };
}

export function prepare(raw: Input): Prepared<Input> {
  const { n } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 5) return { error: "Use 1 to 5 nodes; every order of them is drawn." };
  const l = pairsOf(raw.edges);
  if (l.some(([a, b]) => a >= n || b >= n)) return { error: `Nodes are numbered 0 to ${n - 1}.` };
  if (l.some(([a, b]) => a === b)) return { error: "An edge joins two different nodes." };
  const seen = new Set<string>(), uniq = l.filter(([a, b]) => { const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (seen.has(k)) return false; seen.add(k); return true; });
  if (bfsFrom(adjOf(n, uniq), 0).d.some((x) => x < 0)) return { error: "Every node must be reachable: join the graph into one piece." };
  return { input: { n, edges: uniq.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const order2 = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const bits = (m: number, n: number) => m.toString(2).padStart(n, "0");
/** The edge key in the listed direction, for edgeTones. */
const edgeKey = (pairs: [number, number][], a: number, b: number) => (pairs.some(([x, y]) => x === a && y === b) ? `${a}>${b}` : `${b}>${a}`);
function graph(n: number, pairs: [number, number][], tones: Record<string, Tone> = {}, notes: Record<string, string> = {}, edgeTones: Record<string, Tone> = {}): GraphData[] {
  return [{ nodes: Array.from({ length: n }, (_, i) => ({ id: String(i), label: i })), edges: pairs.map(([a, b]) => ({ a: String(a), b: String(b) })), tones, notes, edgeTones }];
}
/** Every order of 0..n-1, in the order a simple recursion lists them. */
function orders(n: number): number[][] {
  const out: number[][] = [], p: number[] = [], used = Array(n).fill(false);
  const go = () => {
    if (p.length === n) { out.push(p.slice()); return; }
    for (let v = 0; v < n; v++) if (!used[v]) { used[v] = true; p.push(v); go(); p.pop(); used[v] = false; }
  };
  go();
  return out;
}

const tryOrders: Approach<Input> = {
  id: "orders",
  name: "Try every order",
  code: `function shortestPathLength(graph)
    n ← length(graph)
    dist ← steps between each pair  // BFS from each
    best ← infinity
    for each order of the n nodes
        if order[0] > order[n - 1]
            continue  // its reverse was tried
        length ← 0
        for j ← 1 to n - 1
            length += dist[order[j - 1]][order[j]]
        best ← min(best, length)
    return best
`,
  run({ n, edges }, t) {
    const pairs = pairsOf(edges), adj = adjOf(n, pairs), all = Array.from({ length: n }, (_, s) => bfsFrom(adj, s));
    const dist = all.map((x) => x.d);
    t.op(n * (n + pairs.length));
    const grid = { title: "dist: steps between nodes", rows: dist.map((r) => r.slice()), rowLabels: dist.map((_, i) => i), colLabels: dist.map((_, i) => i) };
    const list = orders(n).filter((o) => o[0] <= o[n - 1]);
    if (t.record) t.step({ title: "Start", line: 4, array: [], graphs: graph(n, pairs), grid, vars: { n, orders: list.length },
      message: `A shortest visit-everything walk goes from node to node by shortest paths, in some order. First BFS from every node to get dist, the steps between each pair. Then try all ${n === 1 ? 1 : list.length * 2} orders of the ${n} nodes, skipping each order whose reverse (the same walk backwards) was already tried: ${list.length} to add up.` });
    let best = Infinity, asked = 0;
    for (const o of list) {
      t.op();
      let len = 0;
      const eT: Record<string, Tone> = {}, parts: number[] = [];
      for (let j = 1; j < n; j++) {
        t.op();
        const a = o[j - 1], b = o[j], d = dist[a][b];
        len += d; parts.push(d);
        if (t.record) { let x = b; const from = all[a].from; while (x !== a) { eT[edgeKey(pairs, from[x], x)] = "compare"; x = from[x]; } }
      }
      const better = len < best;
      if (better) best = len;
      if (!t.record) continue;
      const notes: Record<string, string> = {}, tones: Record<string, Tone> = {};
      o.forEach((v, k) => { notes[v] = `#${k + 1}`; tones[v] = k === 0 ? "found" : "settled"; });
      let ask: Ask = {};
      if (asked < 2 && parts.some((d) => d > 1)) { asked++; ask = { ask: { q: `Order ${o.join(" → ")}. Using dist, how many steps is the walk?`, ...order2(String(len), String(len - 1), asked) } }; }
      t.step({ ...ask, title: `${o.join("→")}: ${len}`, key: better, line: better ? 11 : 10, array: [], graphs: graph(n, pairs, tones, notes, eT), grid, vars: { order: o.join(" → "), length: len, best },
        message: `${o.join(" → ")}: ${n > 1 ? parts.join(" + ") : "0"} = ${len} steps${parts.some((d) => d > 1) ? " (a gap of more than 1 walks back through visited nodes)" : ""}. ${better ? `New best: ${len}.` : `Not better than ${best}.`}` });
    }
    if (n === 1) best = 0;
    t.step({ title: `Answer ${best}`, line: 12, array: [], graphs: graph(n, pairs), grid, vars: { answer: best }, done: "found",
      message: `The shortest walk takes ${best} steps. With n! orders of n − 1 additions each, this is O(n! · n): fine for 5 nodes, hopeless for 12.` });
  },
};

const bfs: Approach<Input> = {
  id: "bfs",
  name: "BFS over (node, visited set)",
  code: `function shortestPathLength(graph)
    n ← length(graph)
    full ← 2ⁿ - 1  // every bit set
    queue ← empty queue
    seen ← empty set
    for v ← 0 to n - 1  // start anywhere
        start ← (v, only bit v set)
        queue.push(start); seen.add(start)
    steps ← 0
    while queue not empty
        repeat length(queue) times  // one round
            (v, mask) ← queue.popFront()
            if mask = full
                return steps
            for each u next to v
                next ← mask with bit u set
                if (u, next) not in seen
                    seen.add((u, next))
                    queue.push((u, next))
        steps += 1
`,
  run({ n, edges }, t) {
    const pairs = pairsOf(edges), adj = adjOf(n, pairs), full = (1 << n) - 1;
    type St = [number, number];
    const key = ([v, m]: St) => v * 4096 + m;
    const parent = new Map<number, St | null>();
    let front: St[] = [];
    for (let v = 0; v < n; v++) { const s: St = [v, 1 << v]; front.push(s); parent.set(key(s), null); }
    const label = ([v, m]: St) => `${v} · ${bits(m, n)}`;
    const visitedOf = (m: number) => Array.from({ length: n }, (_, i) => i).filter((i) => (m >> i) & 1);
    const walkOf = (s: St) => { const w: number[] = []; let x: St | null = s; while (x) { w.unshift(x[0]); x = parent.get(key(x))!; } return w; };
    const view = (states: St[], lead: St | null) => {
      const tones: Record<string, Tone> = {}, notes: Record<string, string> = {}, eT: Record<string, Tone> = {};
      const count = Array(n).fill(0);
      for (const [v] of states) count[v]++;
      if (lead) {
        const w = walkOf(lead);
        for (const i of visitedOf(lead[1])) tones[i] = "settled";
        tones[lead[0]] = "found";
        for (let j = 1; j < w.length; j++) eT[edgeKey(pairs, w[j - 1], w[j])] = "compare";
      }
      count.forEach((c, v) => { if (c) notes[v] = `${c} here`; });
      return {
        array: [], graphs: graph(n, pairs, tones, notes, eT),
        map: { title: `States this round (${states.length}): node · mask`, entries: states.map((s) => [label(s), `{${visitedOf(s[1]).join(", ")}}`] as [string, string]), highlight: lead ? label(lead) : undefined },
      };
    };
    const leadOf = (states: St[]) => states.reduce<St | null>((b, s) => (!b || visitedOf(s[1]).length > visitedOf(b[1]).length ? s : b), null);
    if (t.record) t.step({ title: "Start", line: 9, ...view(front, null), vars: { n, full: bits(full, n), steps: 0 },
      message: `A state is (where you stand, which nodes you've visited), the visited set as a mask: bit i is 1 once node i is visited. Start on every node at once: (v, only bit v). BFS goes round by round, so the first state with every bit set (${bits(full, n)}) is reached by a shortest walk.` });
    let steps = 0, asked = 0;
    while (front.length) {
      const done = front.find((s) => s[1] === full);
      t.op(front.length);
      if (done) {
        const w = walkOf(done);
        const eT: Record<string, Tone> = {}, notes: Record<string, string> = {}, tones: Record<string, Tone> = {};
        for (let j = 1; j < w.length; j++) eT[edgeKey(pairs, w[j - 1], w[j])] = "found";
        w.forEach((v, j) => { notes[v] = notes[v] ? `${notes[v]},${j + 1}` : `#${j + 1}`; tones[v] = "settled"; });
        tones[w[0]] = "found";
        t.step({ title: `Answer ${steps}`, line: 14, array: [], graphs: graph(n, pairs, tones, notes, eT), vars: { state: label(done), answer: steps }, done: "found",
          message: `State ${label(done)} has every bit set, after ${steps} step${steps === 1 ? "" : "s"}: the walk ${w.join(" → ")}. At most n · 2ⁿ states, each looking at its node's edges: O(2ⁿ · n²) at worst, and only O(n · 2ⁿ) memory.` });
        return;
      }
      const next: St[] = [];
      let dup = 0, ask: Ask = {};
      for (const s of front) {
        const [v, m] = s;
        for (const u of adj[v]) {
          t.op();
          const nx: St = [u, m | (1 << u)];
          if (parent.has(key(nx))) { dup++; continue; }
          if (!ask.ask && asked < 2 && t.record && !((m >> u) & 1)) { asked++; ask = { ask: { q: `From state (${v}, ${bits(m, n)}), move to node ${u}. What is the new mask?`, ...order2(bits(nx[1], n), bits(m, n), asked) } }; }
          parent.set(key(nx), s); next.push(nx);
        }
      }
      steps++;
      if (t.record) {
        const lead = leadOf(next);
        t.step({ ...ask, title: `Round ${steps}: ${next.length} new`, key: steps === 1, line: 20, ...view(next, lead), vars: { steps, "new states": next.length, "already seen": dup },
          message: `Every state from round ${steps - 1} moves along each edge: ${next.length} new states, walks of ${steps} step${steps === 1 ? "" : "s"}${dup ? `, and ${dup} moves that reach a state already seen are dropped` : ""}. ${lead ? `Furthest along: ${walkOf(lead).join(" → ")}, ${visitedOf(lead[1]).length} of ${n} nodes visited.` : ""}` });
      }
      front = next;
    }
  },
};

export const approaches = { orders: tryOrders, bfs };

/** A path 0 – 1 – … – (n − 2), with node n − 1 hanging off node 1: one dead end forces a walk back. */
export const growth = measureGrowth(
  [{ approach: tryOrders, slot: 1 }, { approach: bfs, slot: 3 }],
  (n) => ({ n, edges: [...Array.from({ length: n - 2 }, (_, i) => `${i}-${i + 1}`), `1-${n - 1}`].join(", ") }),
  [3, 4, 5, 6, 7, 8],
);
