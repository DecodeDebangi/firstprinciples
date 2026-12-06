import { Heap, measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** edges as flat pairs (a, b), undirected; probs[i] is the chance of getting across edge i. */
export type Input = { n: number; edges: number[]; probs: number[]; start: number; end: number };

export const example: Input = { n: 5, edges: [3, 4, 1, 3, 2, 3, 2, 1, 0, 1, 0, 2], probs: [0.9, 0.8, 0.4, 0.5, 0.5, 0.9], start: 0, end: 4 };

export const fields: InputField[] = [
  { key: "n", label: "nodes n", kind: "number" },
  { key: "edges", label: "edges (a, b)", kind: "numbers" },
  { key: "probs", label: "chance per edge", kind: "numbers", decimals: true },
  { key: "start", label: "start", kind: "number" },
  { key: "end", label: "end", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, edges: e, probs: p, start, end } = raw;
  if (!Number.isInteger(n) || n < 2 || n > 7) return { error: "Use 2 to 7 nodes so the graph fits." };
  if (e.length % 2) return { error: "Edges come in pairs: a, b." };
  if (e.length > 20) return { error: "Use at most 10 edges." };
  if (p.length !== e.length / 2) return { error: `Give one chance per edge: ${e.length / 2} edges, ${p.length} chances.` };
  if (e.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return { error: `Nodes are numbered 0 to ${n - 1}.` };
  if (p.some((x) => !(x > 0 && x <= 1) || Math.round(x * 100) !== x * 100)) return { error: "Each chance is between 0.01 and 1, with at most 2 decimals." };
  if (![start, end].every((x) => Number.isInteger(x) && x >= 0 && x < n) || start === end) return { error: `Start and end are two different nodes from 0 to ${n - 1}.` };
  const seen = new Set<string>();
  for (let i = 0; i < e.length; i += 2) {
    if (e[i] === e[i + 1]) return { error: `An edge from ${e[i]} to itself does nothing; leave it out.` };
    const k = [e[i], e[i + 1]].sort().join(",");
    if (seen.has(k)) return { error: `The edge ${e[i]} – ${e[i + 1]} is listed twice.` };
    seen.add(k);
  }
  return { input: raw };
}

export const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]] as const);
/** Rounded for display: products of decimals pick up float noise. */
export const fmt = (x: number) => String(Number(x.toFixed(4)));

function setup({ n, edges, probs }: Input) {
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i), label: i }));
  const lines = pairs(edges).map(([a, b], i) => ({ a: String(a), b: String(b), label: probs[i] }));
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges: lines, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  /** Edge tones are keyed in the listed order, whichever way the edge is crossed. */
  const ek = (a: number, b: number) => (pairs(edges).some(([x, y]) => x === a && y === b) ? `${a}>${b}` : `${b}>${a}`);
  return { draw, ek };
}

const rounds: Approach<Input> = {
  id: "rounds",
  name: "Improve along every edge until nothing changes",
  code: `function maxProbability(n, edges, probs, start, end)
    best ← array of n, all 0
    best[start] ← 1
    changed ← true
    while changed
        changed ← false
        for each edge (a, b) with chance p
            for each (x, y) in [(a, b), (b, a)]
                if best[x] × p > best[y]
                    best[y] ← best[x] × p
                    changed ← true
    return best[end]
`,
  run(input, t) {
    const { n, start, end } = input;
    const G = setup(input);
    const best = Array(n).fill(0);
    best[start] = 1;
    const notes = () => Object.fromEntries(best.map((b, i) => [i, fmt(b)]));
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(best.map((b, i) => [i, (b > 0 ? "visited" : "discard") as Tone])), [end]: "side-a" as Tone, ...extra });
    t.step({ title: "Start", line: 4, array: [], graphs: G.draw(tones({ [start]: "found" }), notes()), vars: { round: 0 },
      message: `The number on each edge is the chance of getting across it; a path's chance is the product along it. Under each node: the best chance of reaching it found so far. Start ${start} has chance 1. Sweep every edge, both ways, until a sweep changes nothing.` });
    let changed = true;
    let round = 0;
    while (changed) {
      changed = false;
      round++;
      pairs(input.edges).forEach(([a, b], i) => {
        const p = input.probs[i];
        const before = [best[a], best[b]];
        const ups: string[] = [];
        for (const [x, y] of [[a, b], [b, a]]) {
          t.op();
          const cand = best[x] * p;
          if (best[x] > 0 && cand > best[y] + 1e-12) { ups.push(`${fmt(best[x])} × ${p} = ${fmt(cand)} beats ${fmt(best[y])} at ${y}`); best[y] = cand; changed = true; }
        }
        if (!before[0] && !before[1]) return;
        const hit = ups.length > 0;
        const [hi, lo] = before[0] >= before[1] ? [a, b] : [b, a];
        const cand = Math.max(...before) * p;
        t.step({ title: `Sweep ${round}: ${a} – ${b}`, ask: { q: `Sweep ${round}, edge ${a} – ${b} (chance ${p}): ${hi} has ${fmt(Math.max(...before))}, ${lo} has ${fmt(Math.min(...before))}. Does ${lo} improve?`, options: hit ? [`Yes: ${fmt(cand)} is higher`, "No"] : ["No", `Yes: ${fmt(cand)} is higher`], answer: 0 },
          line: hit ? 10 : 9, array: [], graphs: G.draw(tones({ [hi]: "compare", [lo]: hit ? "found" : "miss" }), notes(), { [G.ek(a, b)]: hit ? "found" : "miss" }, lo), vars: { round },
          message: hit ? `${ups.join("; ")}: a likelier way.` : `${fmt(Math.max(...before))} × ${p} = ${fmt(cand)}, no better than ${fmt(Math.min(...before))} at ${lo}, and the other way can only be worse. Nothing changes.` });
      });
      if (!changed) t.step({ title: `Sweep ${round}: no change`, line: 5, array: [], graphs: G.draw(tones(), notes()), vars: { round },
        message: `Sweep ${round} changed nothing, so the chances are final.` });
    }
    const ans = Number(best[end].toFixed(5));
    t.step({ title: "Done", line: 12, array: [], graphs: G.draw(tones({ [end]: ans ? "found" : "miss" }), notes()), vars: { answer: ans }, done: ans ? "found" : "notfound",
      message: ans ? `The best chance of reaching ${end} is ${fmt(best[end])}. But each sweep rechecked every edge: up to V sweeps of E edges, O(V × E).` : `${end} can't be reached from ${start}: return 0.` });
  },
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Likeliest node first, from a max-heap (Dijkstra)",
  code: `function maxProbability(n, edges, probs, start, end)
    adj ← n empty lists  // both directions
    best ← array of n, all 0
    best[start] ← 1
    heap ← max-heap of [(1, start)]  // (c, node)
    while heap not empty
        (c, u) ← heap.popMax()
        if u = end
            return c  // the likeliest way there
        if c < best[u]
            continue  // an old, worse entry
        for each (v, p) in adj[u]
            if c × p > best[v]
                best[v] ← c × p
                heap.push((best[v], v))
    return 0  // end can't be reached
`,
  run(input, t) {
    const { n, start, end } = input;
    const G = setup(input);
    const adj: [number, number][][] = Array.from({ length: n }, () => []);
    pairs(input.edges).forEach(([a, b], i) => { t.op(); adj[a].push([b, input.probs[i]]); adj[b].push([a, input.probs[i]]); });
    const best = Array(n).fill(0);
    best[start] = 1;
    const done = new Set<number>();
    const heap = new Heap<[number, number]>((a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1]), () => t.op());
    heap.push([1, start]);
    const notes = () => Object.fromEntries(best.map((b, i) => [i, fmt(b)]));
    const tones = (extra: Record<number, Tone> = {}) => {
      const o: Record<number, Tone> = {};
      best.forEach((b, i) => { o[i] = done.has(i) ? "settled" : b > 0 ? "side-b" : "discard"; });
      if (!done.has(end)) o[end] = "side-a";
      return { ...o, ...extra };
    };
    const panel = () => ({ stack: [...heap.items].sort((a, b) => a[0] - b[0] || b[1] - a[1]).map(([c, u]) => `node ${u} · ${fmt(c)}`), stackTitle: "Max-heap, likeliest on top" });
    const used: Record<string, Tone> = {};
    t.step({ title: "Start", line: 5, array: [], graphs: G.draw(tones({ [start]: "found" }), notes()), ...panel(), vars: {},
      message: `The number on each edge is the chance of getting across it. Multiplying by a chance never makes a number bigger, so the likeliest unfinished node can't be improved later: always continue from it. Start ${start} has chance 1.` });
    while (heap.size) {
      const top = heap.peek()!;
      const other = heap.items.find((x) => x[0] < top[0]);
      const ask = other ? { q: `The heap holds ${[...heap.items].sort((a, b) => b[0] - a[0]).map(([c, u]) => `${u} at ${fmt(c)}`).join(", ")}. Which comes out?`, options: [`${top[1]}, at ${fmt(top[0])}`, `${other[1]}, at ${fmt(other[0])}`], answer: 0 } : undefined;
      const [c, u] = heap.pop()!;
      if (u === end) {
        done.add(u);
        const ans = Number(c.toFixed(5));
        t.step({ title: `Reach ${end}`, ...(ask ? { ask } : {}), line: 9, array: [], graphs: G.draw(tones({ [u]: "found" }), notes(), used, u), ...panel(), vars: { answer: ans }, done: "found",
          message: `Out comes ${end}, the end, at ${fmt(c)}. Nothing left in the heap is likelier, so no other path can beat it: return ${fmt(c)}. Each edge is tried at most twice, with O(log E) heap steps: O(E log V).` });
        return;
      }
      if (c < best[u]) {
        t.step({ title: `${u} again: skip`, ...(ask ? { ask } : {}), line: 11, array: [], graphs: G.draw(tones({ [u]: "compare" }), notes(), used, u), ...panel(), vars: { c: fmt(c), u },
          message: `Out comes ${u} at ${fmt(c)}, but it was already finished at ${fmt(best[u])}. An old entry: skip it.` });
        continue;
      }
      done.add(u);
      t.step({ title: `Finish ${u}`, ...(ask ? { ask } : {}), line: 7, array: [], graphs: G.draw(tones({ [u]: "found" }), notes(), used, u), ...panel(), vars: { c: fmt(c), u },
        message: `Out comes ${u} at ${fmt(c)}: the likeliest unfinished node, so its chance is final. Try its neighbours ${adj[u].map(([v]) => v).join(", ")}.` });
      for (const [v, p] of adj[u]) {
        t.op();
        const key = G.ek(u, v);
        const was = best[v];
        const better = c * p > best[v] + 1e-12;
        if (better) { best[v] = c * p; heap.push([best[v], v]); used[key] = "settled"; }
        t.step({ title: `Try ${v}`, line: better ? 15 : 13, array: [], graphs: G.draw(tones({ [u]: "found", [v]: better ? "active" : "miss" }), notes(), { ...used, [key]: better ? "found" : "miss" }, v), ...panel(), vars: { c: fmt(c), u },
          message: better ? `${fmt(c)} × ${p} = ${fmt(c * p)} beats ${fmt(was)}: push (${fmt(c * p)}, ${v}).` : `${fmt(c)} × ${p} = ${fmt(c * p)}, no better than ${fmt(was)}.` });
      }
    }
    t.step({ title: "No path", line: 16, array: [], graphs: G.draw(tones({ [end]: "miss" }), notes(), used), ...panel(), vars: { answer: 0 }, done: "notfound",
      message: `The heap ran out before reaching ${end}: there's no path. Return 0.` });
  },
};

export const approaches = { rounds, dijkstra };

/** A chain with its edges listed last to first, so each sweep reaches just one more node. */
export const growth = measureGrowth(
  [{ approach: rounds, slot: 1 }, { approach: dijkstra, slot: 2 }],
  (n) => ({ n, start: 0, end: n - 1, edges: Array.from({ length: n - 1 }, (_, i) => [n - 2 - i, n - 1 - i]).flat(), probs: Array(n - 1).fill(0.9) }),
  [4, 8, 16, 32, 64],
);
