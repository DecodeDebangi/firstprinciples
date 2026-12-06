import { Heap, measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** times as flat triples (u, v, w): a signal from u reaches v after w. Nodes are 1 to n. */
export type Input = { n: number; times: number[]; k: number };

export const example: Input = { n: 5, times: [1, 2, 4, 3, 2, 2, 2, 4, 1, 1, 3, 1, 3, 4, 6, 4, 5, 3], k: 1 };

export const fields: InputField[] = [
  { key: "n", label: "nodes n", kind: "number" },
  { key: "times", label: "links (u, v, time)", kind: "numbers", max: 40 },
  { key: "k", label: "start k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, times: t, k } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 7) return { error: "Use 1 to 7 nodes so the graph fits." };
  if (t.length % 3) return { error: "Links come in threes: u, v, time." };
  if (t.length > 33) return { error: "Use at most 11 links." };
  if (!Number.isInteger(k) || k < 1 || k > n) return { error: `The start is a node from 1 to ${n}.` };
  const seen = new Set<string>();
  for (let i = 0; i < t.length; i += 3) {
    const [u, v, w] = [t[i], t[i + 1], t[i + 2]];
    if (![u, v].every((x) => Number.isInteger(x) && x >= 1 && x <= n)) return { error: `Nodes are numbered 1 to ${n}.` };
    if (u === v) return { error: `A link from ${u} to itself does nothing; leave it out.` };
    if (!Number.isInteger(w) || w < 0 || w > 99) return { error: "Times are whole numbers from 0 to 99." };
    if (seen.has(`${u},${v}`)) return { error: `The link ${u} → ${v} is listed twice.` };
    seen.add(`${u},${v}`);
  }
  return { input: raw };
}

export const triples = (flat: number[]) => Array.from({ length: flat.length / 3 }, (_, i) => [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]] as const);
const fmt = (d: number) => (d === Infinity ? "∞" : String(d));

function setup({ n, times }: Input) {
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i + 1), label: i + 1 }));
  const edges = triples(times).map(([u, v, w]) => ({ a: String(u), b: String(v), label: w }));
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges, directed: true, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  return { draw };
}

const finish = (dist: number[], n: number) => {
  const longest = Math.max(...dist.slice(1, n + 1));
  return longest === Infinity ? -1 : longest;
};

const bellman: Approach<Input> = {
  id: "bellman",
  name: "Check every link, round after round (Bellman-Ford)",
  code: `function networkDelayTime(times, n, k)
    dist ← array of n + 1, all ∞
    dist[k] ← 0
    repeat n - 1 times
        changed ← false
        for each (u, v, w) in times
            if dist[u] + w < dist[v]
                dist[v] ← dist[u] + w
                changed ← true
        if not changed
            break  // nothing can improve now
    longest ← max of dist[1..n]
    return -1 if longest = ∞ else longest
`,
  run(input, t) {
    const { n, k } = input;
    const G = setup(input);
    const dist = Array(n + 1).fill(Infinity);
    dist[k] = 0;
    const notes = () => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, fmt(dist[i + 1])]));
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, (dist[i + 1] < Infinity ? "visited" : "discard") as Tone])), ...extra });
    t.step({ title: `Start at ${k}`, line: 3, array: [], graphs: G.draw(tones({ [k]: "found" }), notes()), vars: { round: 0 },
      message: `The number on each link is how long a signal takes along it; under each node, the shortest time to it found so far. Only the start, ${k}, is known: 0. Now check every link, over and over, while anything improves.` });
    for (let round = 1; round <= n - 1; round++) {
      let changed = false;
      for (const [u, v, w] of triples(input.times)) {
        t.op();
        const key = `${u}>${v}`;
        if (dist[u] === Infinity) {
          t.step({ title: `Round ${round}: ${u} → ${v} skipped`, line: 7, array: [], graphs: G.draw(tones({ [u]: "compare" }), notes(), { [key]: "discard" }, u), vars: { round, link: `${u} → ${v}` },
            message: `Round ${round}, link ${u} → ${v}: ${u} hasn't been reached yet, so this link can't help (yet).` });
          continue;
        }
        const cand = dist[u] + w;
        const better = cand < dist[v];
        const was = dist[v];
        if (better) { dist[v] = cand; changed = true; }
        t.step({ title: `Round ${round}: ${u} → ${v}`, ask: { q: `Round ${round}: through ${u}, node ${v} is ${dist[u]} + ${w} = ${cand} away. Its best so far is ${fmt(was)}. Update it?`, options: better ? [`Yes: ${cand} is faster`, "No: keep the old time"] : ["No: keep the old time", `Yes: ${cand} is faster`], answer: 0 },
          line: better ? 8 : 7, array: [], graphs: G.draw(tones({ [u]: "compare", [v]: better ? "found" : "miss" }), notes(), { [key]: better ? "found" : "miss" }, v), vars: { round, link: `${u} → ${v}` },
          message: better ? `${dist[u]} + ${w} = ${cand} < ${fmt(was)}: a faster way to ${v}. dist[${v}] = ${cand}.` : `${dist[u]} + ${w} = ${cand}, not faster than ${was}. Keep it.` });
      }
      if (!changed) {
        t.step({ title: `Round ${round}: no change`, line: 11, array: [], graphs: G.draw(tones(), notes()), vars: { round },
          message: `Round ${round} changed nothing, so no later round will: every time is final.` });
        break;
      }
    }
    const ans = finish(dist, n);
    t.step({ title: ans < 0 ? "Someone unreached" : "Done", line: 13, array: [], graphs: G.draw(tones(), notes()), vars: { answer: ans }, done: ans < 0 ? "notfound" : "found",
      message: ans < 0 ? "Some node was never reached: the signal can't get everywhere. Return -1." : `Every node is reached; the last one hears the signal at ${ans}. Return ${ans}. But each round rechecked every link: up to V rounds of E links, O(V × E).` });
  },
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Closest node first, from a min-heap (Dijkstra)",
  code: `function networkDelayTime(times, n, k)
    out ← n + 1 empty lists
    for each (u, v, w) in times
        out[u].push((v, w))
    dist ← array of n + 1, all ∞
    dist[k] ← 0
    heap ← min-heap of [(0, k)]  // (time, node)
    while heap not empty
        (d, u) ← heap.popMin()
        if d > dist[u]
            continue  // an old, slower entry
        for each (v, w) in out[u]
            if d + w < dist[v]
                dist[v] ← d + w
                heap.push((dist[v], v))
    longest ← max of dist[1..n]
    return -1 if longest = ∞ else longest
`,
  run(input, t) {
    const { n, k } = input;
    const G = setup(input);
    const out: [number, number][][] = Array.from({ length: n + 1 }, () => []);
    for (const [u, v, w] of triples(input.times)) { t.op(); out[u].push([v, w]); }
    const dist = Array(n + 1).fill(Infinity);
    dist[k] = 0;
    const done = new Set<number>();
    const heap = new Heap<[number, number]>((a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]), () => t.op());
    heap.push([0, k]);
    const notes = () => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, fmt(dist[i + 1])]));
    const tones = (extra: Record<number, Tone> = {}) => {
      const o: Record<number, Tone> = {};
      for (let i = 1; i <= n; i++) o[i] = done.has(i) ? "settled" : dist[i] < Infinity ? "side-b" : "discard";
      return { ...o, ...extra };
    };
    const panel = () => ({ stack: [...heap.items].sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(([d, u]) => `node ${u} · time ${d}`), stackTitle: "Min-heap, smallest on top" });
    const used: Record<string, Tone> = {};
    t.step({ title: `Start at ${k}`, line: 7, array: [], graphs: G.draw(tones({ [k]: "found" }), notes()), ...panel(), vars: {},
      message: `The number on each link is how long a signal takes along it; under each node, the fastest time found so far. Start at ${k} with time 0. Always continue from the closest node not yet finished: the heap keeps it on top.` });
    while (heap.size) {
      const top = heap.peek()!;
      const ask = heap.size > 1 ? { q: `The heap holds ${[...heap.items].sort((a, b) => a[0] - b[0]).map(([d, u]) => `${u} at ${d}`).join(", ")}. Which comes out?`, options: [`${top[1]}, at time ${top[0]}`, ...(heap.items.find((x) => x[0] > top[0]) ? [`${heap.items.find((x) => x[0] > top[0])![1]}, at time ${heap.items.find((x) => x[0] > top[0])![0]}`] : [])], answer: 0 } : undefined;
      const [d, u] = heap.pop()!;
      if (d > dist[u]) {
        t.step({ title: `${u} again: skip`, ...(ask && ask.options.length > 1 ? { ask } : {}), line: 11, array: [], graphs: G.draw(tones({ [u]: "compare" }), notes(), used, u), ...panel(), vars: { d, u },
          message: `Out comes ${u} at ${d}, but ${u} was already finished at ${dist[u]}. This entry is old and slower: skip it.` });
        continue;
      }
      done.add(u);
      t.step({ title: `Finish ${u}`, ...(ask && ask.options.length > 1 ? { ask } : {}), line: 9, array: [], graphs: G.draw(tones({ [u]: "found" }), notes(), used, u), ...panel(), vars: { d, u },
        message: `Out comes ${u} at ${d}. It's the closest unfinished node, and links never take negative time, so nothing can reach ${u} faster later: ${d} is final.${out[u].length ? ` Try its links to ${out[u].map(([v]) => v).join(", ")}.` : " It has no links out."}` });
      for (const [v, w] of out[u]) {
        t.op();
        const key = `${u}>${v}`;
        const was = dist[v];
        const better = d + w < dist[v];
        if (better) { dist[v] = d + w; heap.push([dist[v], v]); used[key] = "settled"; }
        t.step({ title: `${u} → ${v}`, line: better ? 15 : 13, array: [], graphs: G.draw(tones({ [u]: "found", [v]: better ? "active" : "miss" }), notes(), { ...used, [key]: better ? "found" : "miss" }, v), ...panel(), vars: { d, u },
          message: better ? `${d} + ${w} = ${d + w} < ${fmt(was)}: a faster way to ${v}. Record it and push (${d + w}, ${v}).` : `${d} + ${w} = ${d + w}, not faster than ${was}. Nothing to do.` });
      }
    }
    const ans = finish(dist, n);
    t.step({ title: ans < 0 ? "Someone unreached" : "Done", line: 17, array: [], graphs: G.draw(tones(), notes(), used), ...panel(), vars: { answer: ans }, done: ans < 0 ? "notfound" : "found",
      message: ans < 0 ? "The heap is empty but some node was never reached. Return -1." : `The heap is empty. The last node hears the signal at ${ans}: return ${ans}. Each link was tried once, and each heap step costs O(log E): O(E log V).` });
  },
};

export const approaches = { bellman, dijkstra };

/** A chain with its links listed last to first, so each Bellman-Ford round reaches just one more node. */
export const growth = measureGrowth(
  [{ approach: bellman, slot: 1 }, { approach: dijkstra, slot: 2 }],
  (n) => ({ n, k: 1, times: Array.from({ length: n - 1 }, (_, i) => [n - 1 - i, n - i, 1]).flat() }),
  [4, 8, 16, 32, 64],
);
