import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** flights as flat triples (from, to, price). */
export type Input = { n: number; flights: number[]; src: number; dst: number; k: number };

export const example: Input = { n: 5, flights: [0, 1, 100, 1, 2, 100, 2, 4, 100, 0, 3, 200, 3, 4, 400, 1, 4, 450], src: 0, dst: 4, k: 1 };

export const fields: InputField[] = [
  { key: "n", label: "cities n", kind: "number" },
  { key: "flights", label: "flights (from, to, price)", kind: "numbers", max: 40 },
  { key: "src", label: "from", kind: "number" },
  { key: "dst", label: "to", kind: "number" },
  { key: "k", label: "most stops k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, flights: f, src, dst, k } = raw;
  if (!Number.isInteger(n) || n < 2 || n > 7) return { error: "Use 2 to 7 cities so the graph fits." };
  if (f.length % 3) return { error: "Flights come in threes: from, to, price." };
  if (f.length > 30) return { error: "Use at most 10 flights." };
  if (![src, dst].every((x) => Number.isInteger(x) && x >= 0 && x < n) || src === dst) return { error: `From and to are two different cities, 0 to ${n - 1}.` };
  if (!Number.isInteger(k) || k < 0 || k > 4) return { error: "Use 0 to 4 stops." };
  const seen = new Set<string>();
  for (let i = 0; i < f.length; i += 3) {
    const [u, v, p] = [f[i], f[i + 1], f[i + 2]];
    if (![u, v].every((x) => Number.isInteger(x) && x >= 0 && x < n)) return { error: `Cities are numbered 0 to ${n - 1}.` };
    if (u === v) return { error: `A flight from ${u} to itself goes nowhere; leave it out.` };
    if (!Number.isInteger(p) || p < 1 || p > 999) return { error: "Prices are whole numbers from 1 to 999." };
    if (seen.has(`${u},${v}`)) return { error: `The flight ${u} → ${v} is listed twice.` };
    seen.add(`${u},${v}`);
  }
  return { input: raw };
}

export const triples = (flat: number[]) => Array.from({ length: flat.length / 3 }, (_, i) => [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]] as const);
const fmt = (d: number) => (d === Infinity ? "∞" : String(d));

function setup({ n, flights }: Input) {
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i), label: i }));
  const edges = triples(flights).map(([u, v, p]) => ({ a: String(u), b: String(v), label: p }));
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges, directed: true, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  return { draw };
}

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Try every route with at most k stops",
  code: `function findCheapestPrice(n, flights, src, dst, k)
    out ← n empty lists
    for each (u, v, p) in flights
        out[u].push((v, p))
    best ← ∞
    function fly(u, cost, left)  // left: flights
        if u = dst
            best ← min(best, cost)
            return
        if left = 0
            return  // no flights left to take
        for each (v, p) in out[u]
            fly(v, cost + p, left - 1)
    fly(src, 0, k + 1)
    return -1 if best = ∞ else best
`,
  run(input, t) {
    const { n, src, dst, k } = input;
    const G = setup(input);
    const out: [number, number][][] = Array.from({ length: n }, () => []);
    for (const [u, v, p] of triples(input.flights)) { t.op(); out[u].push([v, p]); }
    let best = Infinity;
    let routes = 0;
    const path: [number, number][] = [];
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(path.map(([u]) => [u, "side-a" as Tone])), [dst]: "side-b" as Tone, ...extra });
    const edgeT = () => Object.fromEntries(path.slice(1).map(([u], i) => [`${path[i][0]}>${u}`, "active" as Tone]));
    const panel = () => ({ stack: path.map(([u, c], i) => `fly(${u}, ${c}, ${k + 1 - i})`) });
    t.step({ title: "Every route", line: 5, array: [], graphs: G.draw(tones({ [src]: "found" }), {}), ...panel(), vars: { best: fmt(best) },
      message: `The number on each arrow is the flight's price. At most ${k} stop${k === 1 ? "" : "s"} means at most ${k + 1} flight${k ? "s" : ""}. Try every route from ${src} that uses up to ${k + 1} flights, and keep the cheapest that lands at ${dst}.` });
    const fly = (u: number, cost: number, left: number) => {
      t.op();
      path.push([u, cost]);
      const route = path.map(([x]) => x).join(" → ");
      if (u === dst) {
        routes++;
        const better = cost < best;
        const was = best;
        best = Math.min(best, cost);
        t.step({ title: `Reach ${dst} for ${cost}`, ask: { q: `Route ${route} lands at ${dst} for ${cost}. The best so far is ${fmt(was)}. Keep it?`, options: better ? [`Yes: ${cost} is cheaper`, "No"] : ["No", `Yes: ${cost} is cheaper`], answer: 0 },
          line: 8, array: [], graphs: G.draw(tones({ [u]: better ? "found" : "miss" }), {}, edgeT(), u), ...panel(), vars: { best: fmt(best) },
          message: better ? `${route} reaches ${dst} for ${cost}: the cheapest so far.` : `${route} reaches ${dst} for ${cost}, not cheaper than ${was}.` });
      } else if (left === 0) {
        t.step({ title: "Dead end", line: 11, array: [], graphs: G.draw(tones({ [u]: "miss" }), {}, edgeT(), u), ...panel(), vars: { best: fmt(best) },
          message: `${route}: no flights left, and ${u} isn't ${dst}. Dead end.` });
      } else {
        t.step({ title: `Fly from ${u}`, line: 12, array: [], graphs: G.draw(tones({ [u]: "active" }), {}, edgeT(), u), ...panel(), vars: { best: fmt(best) },
          message: `fly(${u}): ${cost} spent so far, ${left} flight${left === 1 ? "" : "s"} left.${out[u].length ? ` Try each flight out: to ${out[u].map(([v]) => v).join(", ")}.` : " No flights leave here."}` });
        for (const [v, p] of out[u]) { t.op(); fly(v, cost + p, left - 1); }
      }
      path.pop();
    };
    fly(src, 0, k + 1);
    const ans = best === Infinity ? -1 : best;
    t.step({ title: "Done", line: 15, array: [], graphs: G.draw(tones(), {}), ...panel(), vars: { best: fmt(best), answer: ans }, done: ans < 0 ? "notfound" : "found",
      message: ans < 0 ? `No route reaches ${dst} within ${k} stops: return -1.` : `Every route was tried: return ${ans}. But the number of routes can grow exponentially with k, and routes sharing a beginning were walked again each time.` });
  },
};

const rounds: Approach<Input> = {
  id: "rounds",
  name: "k + 1 rounds of cheaper fares (Bellman-Ford)",
  code: `function findCheapestPrice(n, flights, src, dst, k)
    cost ← array of n, all ∞
    cost[src] ← 0
    repeat k + 1 times  // one more flight each
        next ← copy(cost)
        for each (u, v, p) in flights
            if cost[u] + p < next[v]
                next[v] ← cost[u] + p
        cost ← next
    return -1 if cost[dst] = ∞ else cost[dst]
`,
  run(input, t) {
    const { n, src, dst, k } = input;
    const G = setup(input);
    let cost = Array(n).fill(Infinity);
    cost[src] = 0;
    const notes = (arr: number[]) => Object.fromEntries(arr.map((c, i) => [i, fmt(c)]));
    const tones = (arr: number[], extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(arr.map((c, i) => [i, (c < Infinity ? "visited" : "discard") as Tone])), [dst]: "side-b" as Tone, ...extra });
    const table = (next?: number[]) => ({ grid: { title: "cheapest fare to each city", rows: next ? [cost.map(fmt), next.map(fmt)] : [cost.map(fmt)], rowLabels: next ? ["cost", "next"] : ["cost"], colLabels: Array.from({ length: n }, (_, i) => i) } });
    t.step({ title: "Round 0", line: 3, array: [], graphs: G.draw(tones(cost, { [src]: "found" }), notes(cost)), ...table(), vars: { round: 0 },
      message: `After round r, cost[c] is the cheapest fare to c using at most r flights. Round 0: only ${src}, at 0. At most ${k} stop${k === 1 ? "" : "s"} means ${k + 1} round${k ? "s" : ""}.` });
    for (let round = 1; round <= k + 1; round++) {
      const next = [...cost];
      t.op(n);
      t.step({ title: `Round ${round}`, line: 5, array: [], graphs: G.draw(tones(cost), notes(cost)), ...table(next), vars: { round },
        message: `Round ${round}: copy the fares into next. Every flight is judged from cost, the fares at the start of this round, so each round adds at most one flight to any route.` });
      for (const [u, v, p] of triples(input.flights)) {
        t.op();
        const key = `${u}>${v}`;
        if (cost[u] === Infinity) {
          const tricky = next[u] < Infinity;
          t.step({ title: `${u} → ${v}: skip`, ...(tricky ? { ask: { q: `Flight ${u} → ${v}: next[${u}] is ${next[u]} already, but cost[${u}] is still ∞. Can this flight improve ${v} in round ${round}?`, options: ["No: cost[u] is what counts", `Yes: ${next[u]} + ${p} = ${next[u] + p}`], answer: 0 } } : {}),
            line: 7, array: [], graphs: G.draw(tones(cost, { [u]: "compare" }), notes(next), { [key]: "discard" }, u), ...table(next), vars: { round, flight: `${u} → ${v}` },
            message: tricky ? `${u} was only just reached in this round. Using next[${u}] here would chain two flights into one round and break the stop limit, so the flight waits for the next round.` : `Flight ${u} → ${v}: ${u} isn't reachable yet with the flights so far. Skip.` });
          continue;
        }
        const cand = cost[u] + p;
        const better = cand < next[v];
        const was = next[v];
        if (better) next[v] = cand;
        t.step({ title: `${u} → ${v}`, ask: { q: `Round ${round}, flight ${u} → ${v}: cost[${u}] + ${p} = ${cand}. next[${v}] is ${fmt(was)}. Update it?`, options: better ? [`Yes: ${cand} is cheaper`, "No"] : ["No", `Yes: ${cand} is cheaper`], answer: 0 },
          line: better ? 8 : 7, array: [], graphs: G.draw(tones(cost, { [u]: "compare", [v]: better ? "found" : "miss" }), notes(next), { [key]: better ? "found" : "miss" }, v), ...table(next), vars: { round, flight: `${u} → ${v}` },
          message: better ? `${cost[u]} + ${p} = ${cand} < ${fmt(was)}: a cheaper fare to ${v} with at most ${round} flight${round === 1 ? "" : "s"}.` : `${cost[u]} + ${p} = ${cand}, not cheaper than ${was}.` });
      }
      cost = next;
      t.step({ title: `End of round ${round}`, line: 9, array: [], graphs: G.draw(tones(cost), notes(cost)), ...table(), vars: { round },
        message: `End of round ${round}: these are the cheapest fares using at most ${round} flight${round === 1 ? "" : "s"}.` });
    }
    const ans = cost[dst] === Infinity ? -1 : cost[dst];
    t.step({ title: "Done", line: 10, array: [], graphs: G.draw(tones(cost, { [dst]: ans < 0 ? "miss" : "found" }), notes(cost)), ...table(), vars: { answer: ans }, done: ans < 0 ? "notfound" : "found",
      message: ans < 0 ? `${dst} can't be reached within ${k + 1} flights: return -1.` : `After ${k + 1} rounds, the cheapest fare to ${dst} is ${ans}: return it. Each round copies the fares and checks every flight once: O(k × (V + E)).` });
  },
};

export const approaches = { dfs, rounds };

/** Every city flies to every later one and k allows them all: the number of routes doubles with each city. */
export const growth = measureGrowth(
  [{ approach: dfs, slot: 1 }, { approach: rounds, slot: 2 }],
  (n) => ({ n, src: 0, dst: n - 1, k: n - 2, flights: Array.from({ length: n }, (_, u) => Array.from({ length: n - u - 1 }, (_, j) => [u, u + j + 1, 1 + ((u * 7 + j * 3) % 9)])).flat(2) }),
  [3, 5, 7, 9, 11],
);
