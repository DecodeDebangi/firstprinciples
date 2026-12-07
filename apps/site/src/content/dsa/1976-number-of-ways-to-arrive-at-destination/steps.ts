import { Heap, measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** roads as flat triples (u, v, time), two-way. Nodes are 0 to n - 1. */
export type Input = { n: number; roads: number[] };

export const example: Input = { n: 5, roads: [0, 1, 2, 0, 2, 1, 2, 1, 1, 1, 4, 3, 2, 3, 3, 3, 4, 1, 2, 4, 5] };

export const fields: InputField[] = [
  { key: "n", label: "places n", kind: "number" },
  { key: "roads", label: "roads (u, v, time)", kind: "numbers", max: 40 },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, roads: r } = raw;
  if (!Number.isInteger(n) || n < 2 || n > 7) return { error: "Use 2 to 7 places so the map fits." };
  if (r.length % 3) return { error: "Roads come in threes: u, v, time." };
  if (r.length > 33) return { error: "Use at most 11 roads." };
  const seen = new Set<string>();
  for (let i = 0; i < r.length; i += 3) {
    const [u, v, w] = [r[i], r[i + 1], r[i + 2]];
    if (![u, v].every((x) => Number.isInteger(x) && x >= 0 && x < n)) return { error: `Places are numbered 0 to ${n - 1}.` };
    if (u === v) return { error: `A road from ${u} to itself does nothing; leave it out.` };
    if (!Number.isInteger(w) || w < 1 || w > 99) return { error: "Times are whole numbers from 1 to 99." };
    const key = `${Math.min(u, v)},${Math.max(u, v)}`;
    if (seen.has(key)) return { error: `The road between ${u} and ${v} is listed twice.` };
    seen.add(key);
  }
  return { input: raw };
}

const M = 1_000_000_007;
const triples = (flat: number[]) => Array.from({ length: flat.length / 3 }, (_, i) => [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]] as const);
const fmt = (d: number) => (d === Infinity ? "∞" : String(d));

function setup({ n, roads }: Input) {
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i), label: i }));
  const list = triples(roads);
  const edges = list.map(([u, v, w]) => ({ a: String(u), b: String(v), label: w }));
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of list) { adj[u].push([v, w]); adj[v].push([u, w]); }
  const ek = (u: number, v: number) => (list.some(([a, b]) => a === u && b === v) ? `${u}>${v}` : `${v}>${u}`);
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges, directed: false, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  return { draw, adj, ek };
}

const brute: Approach<Input> = {
  id: "brute",
  name: "Walk every path",
  code: `function countPaths(n, roads)
    best ← ∞, ways ← 0
    seen ← {0}
    function walk(u, time)
        if u = n - 1
            if time < best
                best ← time, ways ← 1
            else if time = best
                ways ← ways + 1
            return
        for each (v, w) next to u
            if v not in seen
                add v to seen
                walk(v, time + w)
                remove v from seen
    walk(0, 0)
    return ways mod 1000000007
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    let best = Infinity, ways = 0, asked = 0;
    const path = [0];
    const seen = new Set([0]);
    const stack: string[] = [];
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(path.map((p) => [p, "visited" as Tone])), [n - 1]: "side-b" as Tone, ...extra });
    const pathEdges = (tone: Tone = "settled") => Object.fromEntries(path.slice(1).map((p, i) => [G.ek(path[i], p), tone]));
    const notes = () => ({ [n - 1]: best === Infinity ? "goal" : `best ${best} · ${ways}×` });
    const vars = (time: number) => ({ path: path.join(" → "), time, best: fmt(best), ways });
    const walk = (u: number, time: number) => {
      t.op();
      stack.push(`walk(${u}, ${time})`);
      if (u === n - 1) {
        const [b0, w0] = [best, ways];
        const kind = time < best ? 0 : time === best ? 1 : 2;
        const say = ["Faster: start a new count", "A tie: add one way", "Slower: ignore it"];
        let ask = {};
        if (asked < 3 && b0 !== Infinity) { asked++; const opts = asked % 2 ? say : [...say].reverse(); ask = { ask: { q: `This path reaches ${n - 1} at time ${time}. The best so far is ${b0}. What happens?`, options: opts, answer: opts.indexOf(say[kind]) } }; }
        if (kind === 0) { best = time; ways = 1; } else if (kind === 1) ways++;
        t.step({ ...ask, title: `Reach ${n - 1} at ${time}`, key: kind < 2, line: kind === 0 ? 7 : kind === 1 ? 9 : 10, array: [], graphs: G.draw(tones({ [u]: kind < 2 ? "found" : "miss" }), notes(), pathEdges(kind < 2 ? "found" : "miss"), u), stack: [...stack], stackTitle: "Calls", vars: vars(time),
          message: kind === 0 ? `${path.join(" → ")} reaches ${n - 1} at time ${time}, ${b0 === Infinity ? "the first arrival" : `faster than ${b0}`}. New best ${time}, counted once.` : kind === 1 ? `${path.join(" → ")} reaches ${n - 1} at ${time}, the same as the best. One more way: ${w0} + 1 = ${ways}.` : `${path.join(" → ")} reaches ${n - 1} at ${time}, slower than ${b0}. It doesn't count.` });
        stack.pop();
        return;
      }
      t.step({ title: `Walk to ${u} (${time})`, line: u === 0 ? 16 : 14, array: [], graphs: G.draw(tones({ [u]: "active" }), notes(), pathEdges(), u), stack: [...stack], stackTitle: "Calls", vars: vars(time),
        message: u === 0 ? `Start at 0 at time 0. Under ${n - 1}: the best time seen so far and how many paths took it. Try every path that never repeats a place.` : `At ${u}, time ${time} so far. Try every neighbour not already on this path.` });
      for (const [v, w] of G.adj[u]) {
        t.op();
        if (seen.has(v)) continue;
        seen.add(v); path.push(v);
        walk(v, time + w);
        seen.delete(v); path.pop();
      }
      stack.pop();
    };
    walk(0, 0);
    const ans = ways % M;
    t.step({ title: ans ? "Done" : "Never reached", line: 17, array: [], graphs: G.draw(tones(), notes()), stack: [], stackTitle: "Calls", vars: { best: fmt(best), answer: ans }, done: ans ? "found" : "notfound",
      message: ans ? `Every path has been walked. The fastest time is ${best}, taken by ${ans} path${ans === 1 ? "" : "s"}: return ${ans}. But the number of paths can double with each extra place: exponential time.` : `No path reaches ${n - 1}: return 0.` });
  },
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Dijkstra, counting ties",
  code: `function countPaths(n, roads)
    M ← 1000000007
    adj ← neighbour lists from roads
    dist ← array of n, all ∞
    ways ← array of n, all 0
    dist[0] ← 0, ways[0] ← 1
    heap ← min-heap of [(0, 0)]  // (time, node)
    while heap not empty
        (d, u) ← heap.popMin()
        if d > dist[u]
            continue  // an old, slower entry
        for each (v, w) in adj[u]
            if d + w < dist[v]
                dist[v] ← d + w, ways[v] ← ways[u]
                heap.push((dist[v], v))
            else if d + w = dist[v]
                ways[v] ← (ways[v] + ways[u]) mod M
    return ways[n - 1]
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const dist = Array(n).fill(Infinity), ways = Array(n).fill(0);
    dist[0] = 0; ways[0] = 1;
    const done = new Set<number>();
    const heap = new Heap<[number, number]>((a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]), () => t.op());
    heap.push([0, 0]);
    const notes = () => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, dist[i] === Infinity ? "∞" : `${dist[i]} · ${ways[i]}×`]));
    const tones = (extra: Record<number, Tone> = {}) => {
      const o: Record<number, Tone> = {};
      for (let i = 0; i < n; i++) o[i] = done.has(i) ? "settled" : dist[i] < Infinity ? "side-b" : "discard";
      return { ...o, ...extra };
    };
    const panel = () => ({ stack: [...heap.items].sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(([d, u]) => `place ${u} · time ${d}`), stackTitle: "Min-heap, smallest on top" });
    /** Roads on some fastest route found so far: from a finished place, and exactly as fast as the best. */
    const on = () => {
      const o: Record<string, Tone> = {};
      for (const [a, b, w] of triples(input.roads)) {
        if (done.has(a) && dist[a] + w === dist[b]) o[G.ek(a, b)] = "settled";
        if (done.has(b) && dist[b] + w === dist[a]) o[G.ek(a, b)] = "settled";
      }
      return o;
    };
    let asked = 0;
    t.step({ title: "Start at 0", line: 7, array: [], graphs: G.draw(tones({ 0: "found" }), notes()), ...panel(), vars: {},
      message: `Under each place: the fastest time found so far · how many fastest paths reach it. Place 0 is reached at time 0 in 1 way. Always continue from the closest unfinished place.` });
    while (heap.size) {
      const [d, u] = heap.pop()!;
      if (d > dist[u]) {
        t.step({ title: `${u} again: skip`, line: 11, array: [], graphs: G.draw(tones({ [u]: "compare" }), notes(), on(), u), ...panel(), vars: { d, u },
          message: `Out comes ${u} at ${d}, but ${u} was already finished at ${dist[u]}. This entry is old and slower: skip it.` });
        continue;
      }
      done.add(u);
      t.step({ title: `Finish ${u}`, key: true, line: 9, array: [], graphs: G.draw(tones({ [u]: "found" }), notes(), on(), u), ...panel(), vars: { d, u, "ways[u]": ways[u] },
        message: `Out comes ${u} at ${d}, the closest unfinished place. Every fastest path into ${u} comes from a place nearer to 0, all finished already, so both its time ${d} and its count ${ways[u]} are final.` });
      for (const [v, w] of G.adj[u]) {
        t.op();
        const key = G.ek(u, v);
        const [was, wv] = [dist[v], ways[v]];
        const kind = d + w < dist[v] ? 0 : d + w === dist[v] ? 1 : 2;
        if (done.has(v) && kind === 2) continue;
        const say = ["Faster: copy the count", "A tie: add the counts", "Slower: ignore it"];
        let ask = {};
        if (asked < 4 && was !== Infinity) { asked++; const opts = asked % 2 ? say : [...say].reverse(); ask = { ask: { q: `Through ${u}, place ${v} is ${d} + ${w} = ${d + w} away. Its best so far is ${was}. What happens?`, options: opts, answer: opts.indexOf(say[kind]) } }; }
        if (kind === 0) { dist[v] = d + w; ways[v] = ways[u]; heap.push([dist[v], v]); }
        else if (kind === 1) ways[v] = (ways[v] + ways[u]) % M;
        t.step({ ...ask, title: `${u} → ${v}: ${["faster", "tie", "slower"][kind]}`, line: kind === 0 ? 15 : kind === 1 ? 17 : 16, array: [], graphs: G.draw(tones({ [u]: "found", [v]: kind < 2 ? "active" : "miss" }), notes(), { ...on(), [key]: kind < 2 ? "found" : "miss" }, v), ...panel(), vars: { d, u, "ways[u]": ways[u] },
          message: kind === 0 ? `${d} + ${w} = ${d + w} < ${fmt(was)}: a faster way to ${v}. Its old count is thrown away; it now has ${u}'s ${ways[u]} way${ways[u] === 1 ? "" : "s"}. Push (${d + w}, ${v}).` : kind === 1 ? `${d} + ${w} = ${d + w}, a tie with ${v}'s best. Every fastest path to ${u} extends to ${v}: ${wv} + ${ways[u]} = ${ways[v]} ways.` : `${d} + ${w} = ${d + w}, slower than ${was}. Nothing changes.` });
      }
    }
    const ans = ways[n - 1];
    t.step({ title: ans ? "Done" : "Never reached", line: 18, array: [], graphs: G.draw(tones(), notes(), on()), ...panel(), vars: { answer: ans }, done: ans ? "found" : "notfound",
      message: ans ? `The heap is empty. ${n - 1} is reached at ${dist[n - 1]} in ${ans} way${ans === 1 ? "" : "s"}: return ${ans}. Each road was looked at twice, and each heap step costs O(log E): O(E log V).` : `${n - 1} was never reached: return 0.` });
  },
};

export const approaches = { brute, dijkstra };

/** A chain of k diamonds: two equal routes around each, so 2^k fastest paths. */
export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: dijkstra, slot: 2 }],
  (k) => {
    const roads: number[] = [];
    for (let i = 0; i < k; i++) { const j = 3 * i; roads.push(j, j + 1, 1, j, j + 2, 1, j + 1, j + 3, 1, j + 2, j + 3, 1); }
    return { n: 3 * k + 1, roads };
  },
  [2, 4, 6, 8, 10],
);
