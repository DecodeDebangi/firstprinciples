import { Heap, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** roads as flat triples (a, b, length), both directions. */
export type Input = { n: number; roads: number[]; limit: number };

export const example: Input = { n: 5, roads: [0, 1, 2, 1, 2, 3, 2, 3, 1, 0, 4, 8, 3, 4, 2, 1, 4, 6], limit: 5 };

export const fields: InputField[] = [
  { key: "n", label: "cities n", kind: "number" },
  { key: "roads", label: "roads (a, b, length)", kind: "numbers", max: 40 },
  { key: "limit", label: "distance limit", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, roads: r, limit } = raw;
  if (!Number.isInteger(n) || n < 2 || n > 6) return { error: "Use 2 to 6 cities so the table fits." };
  if (r.length % 3) return { error: "Roads come in threes: a, b, length." };
  if (r.length > 30) return { error: "Use at most 10 roads." };
  if (!Number.isInteger(limit) || limit < 1 || limit > 99) return { error: "The limit is a whole number from 1 to 99." };
  const seen = new Set<string>();
  for (let i = 0; i < r.length; i += 3) {
    const [a, b, w] = [r[i], r[i + 1], r[i + 2]];
    if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x < n)) return { error: `Cities are numbered 0 to ${n - 1}.` };
    if (a === b) return { error: `A road from ${a} to itself goes nowhere; leave it out.` };
    if (!Number.isInteger(w) || w < 1 || w > 99) return { error: "Lengths are whole numbers from 1 to 99." };
    const k = [a, b].sort().join(",");
    if (seen.has(k)) return { error: `The road ${a} – ${b} is listed twice.` };
    seen.add(k);
  }
  return { input: raw };
}

export const triples = (flat: number[]) => Array.from({ length: flat.length / 3 }, (_, i) => [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]] as const);
const fmt = (d: number) => (d === Infinity ? "∞" : d);
const and = (xs: number[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

function setup({ n, roads }: Input) {
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i), label: i }));
  const edges = triples(roads).map(([a, b, w]) => ({ a: String(a), b: String(b), label: w }));
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  return { draw };
}

/** Pick the city with the fewest others within the limit; ties go to the larger number. */
function pick(counts: number[]) {
  let answer = -1, fewest = Infinity;
  counts.forEach((c, i) => { if (c <= fewest) { fewest = c; answer = i; } });
  return answer;
}

const floyd: Approach<Input> = {
  id: "floyd",
  name: "Every pair at once (Floyd-Warshall)",
  code: `function findTheCity(n, edges, limit)
    d ← n × n table, all ∞
    for i ← 0 to n - 1
        d[i][i] ← 0
    for each (a, b, w) in edges
        d[a][b] ← w; d[b][a] ← w
    for via ← 0 to n - 1
        for i ← 0 to n - 1
            for j ← 0 to n - 1
                if d[i][via] + d[via][j] < d[i][j]
                    d[i][j] ← d[i][via] + d[via][j]
    answer ← -1; fewest ← n
    for i ← 0 to n - 1
        count ← how many j ≠ i have d[i][j] ≤ limit
        if count ≤ fewest  // ties: larger i wins
            fewest ← count; answer ← i
    return answer
`,
  run(input, t) {
    const { n, limit } = input;
    const G = setup(input);
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [a, b, w] of triples(input.roads)) { t.op(); d[a][b] = w; d[b][a] = w; }
    const labels = Array.from({ length: n }, (_, i) => i);
    const table = (tones: Record<string, Tone> = {}) => ({ grid: { title: "d[i][j]: shortest known distance", rows: d.map((r) => r.map(fmt)), rowLabels: labels, colLabels: labels, tones } });
    t.step({ title: "Road table", line: 6, array: [], graphs: G.draw({}, {}), ...table(), vars: { via: "none" },
      message: "The table starts with each road's length (∞ where there's no direct road). Then, for each city in turn, check whether going through it shortens the route between any two cities." });
    for (let via = 0; via < n; via++) {
      const better: [number, number, number][] = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        t.op();
        if (d[i][via] + d[via][j] < d[i][j]) { better.push([i, j, d[i][j]]); d[i][j] = d[i][via] + d[via][j]; }
      }
      const tones: Record<string, Tone> = {};
      for (let x = 0; x < n; x++) { tones[`${via},${x}`] = "compare"; tones[`${x},${via}`] = "compare"; }
      for (const [i, j] of better) tones[`${i},${j}`] = "found";
      const pairs = better.filter(([i, j]) => i < j);
      const first = pairs[0];
      t.step({ title: `Through ${via}`, ...(first ? { ask: { q: `Through city ${via}: what's the shortest known distance from ${first[0]} to ${first[1]} now? It was ${fmt(first[2])}.`, options: [`${d[first[0]][via]} + ${d[via][first[1]]} = ${d[first[0]][first[1]]}`, `Still ${fmt(first[2])}`], answer: 0 } } : {}),
        line: pairs.length ? 11 : 10, array: [], graphs: G.draw({ [via]: "active" }, {}, {}, via), ...table(tones), vars: { via },
        message: pairs.length ? `Through ${via} (its row and column are lit): ${pairs.map(([i, j, was]) => `${i} – ${j} drops from ${fmt(was)} to ${d[i][j]}`).join("; ")}. The table now holds the shortest routes that only stop at cities 0 to ${via}.` : `Going through ${via} shortens nothing.` });
    }
    const counts = d.map((row, i) => row.filter((x, j) => j !== i && x <= limit).length);
    const answer = pick(counts);
    const tones: Record<string, Tone> = {};
    d.forEach((row, i) => row.forEach((x, j) => { if (i !== j) tones[`${i},${j}`] = x <= limit ? "settled" : "discard"; }));
    const fewest = Math.min(...counts);
    t.step({ title: "Count neighbours", ask: { q: `Within ${limit}, the cities can reach ${counts.map((c, i) => `${i}: ${c}`).join(", ")} others. Which city is the answer?`, options: [String(answer), String(counts.indexOf(fewest) === answer ? (answer + 1) % n : counts.indexOf(fewest))], answer: 0 },
      line: 17, array: [], graphs: G.draw(Object.fromEntries(labels.map((i) => [i, (i === answer ? "found" : "visited") as Tone])), Object.fromEntries(counts.map((c, i) => [i, `${c} near`]))), ...table(tones), vars: { answer }, done: "found",
      message: `Count each row's entries within ${limit} (lit): ${counts.join(", ")}. The fewest is ${fewest}${counts.filter((c) => c === fewest).length > 1 ? `, shared by ${and(counts.flatMap((c, i) => (c === fewest ? [i] : [])))}; ties go to the larger number` : ""}. Return ${answer}. Three nested loops over the cities: O(V³).` });
  },
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Dijkstra from every city",
  code: `function findTheCity(n, edges, limit)
    adj ← n empty lists  // both directions
    answer ← -1; fewest ← n
    for s ← 0 to n - 1
        dist ← array of n, all ∞; dist[s] ← 0
        heap ← min-heap of [(0, s)]
        while heap not empty
            (d, u) ← heap.popMin()
            if d > dist[u]
                continue
            for each (v, w) in adj[u]
                if d + w < dist[v]
                    dist[v] ← d + w
                    heap.push((dist[v], v))
        count ← how many v ≠ s have dist[v] ≤ limit
        if count ≤ fewest  // ties: larger s wins
            fewest ← count; answer ← s
    return answer
`,
  run(input, t) {
    const { n, limit } = input;
    const G = setup(input);
    const adj: [number, number][][] = Array.from({ length: n }, () => []);
    for (const [a, b, w] of triples(input.roads)) { t.op(); adj[a].push([b, w]); adj[b].push([a, w]); }
    const counts: number[] = [];
    let answer = -1, fewest = n;
    t.step({ title: "Dijkstra per city", line: 3, array: [], graphs: G.draw({}, {}), vars: {},
      message: `The number on each road is its length. Run Dijkstra's algorithm from each city in turn to get its distance to every other, and count the cities within ${limit}.` });
    for (let s = 0; s < n; s++) {
      const dist = Array(n).fill(Infinity);
      dist[s] = 0;
      const heap = new Heap<[number, number]>((a, b) => a[0] < b[0], () => t.op());
      heap.push([0, s]);
      while (heap.size) {
        const [d, u] = heap.pop()!;
        if (d > dist[u]) continue;
        for (const [v, w] of adj[u]) { t.op(); if (d + w < dist[v]) { dist[v] = d + w; heap.push([dist[v], v]); } }
      }
      const near = dist.flatMap((x, v) => (v !== s && x <= limit ? [v] : []));
      counts.push(near.length);
      const ties = near.length === fewest;
      const wins = near.length <= fewest;
      const was = fewest;
      if (wins) { fewest = near.length; answer = s; }
      t.step({ title: `From ${s}`, ...(s > 0 ? { ask: { q: `From ${s}, ${near.length} cit${near.length === 1 ? "y is" : "ies are"} within ${limit}. The fewest so far is ${was}. Does ${s} become the answer?`, options: wins ? ["Yes", "No"] : ["No", "Yes"], answer: 0 } } : {}),
        line: wins ? 17 : 15, array: [], graphs: G.draw({ ...Object.fromEntries(dist.map((x, v) => [v, (x <= limit ? "settled" : "discard") as Tone])), [s]: "active" }, Object.fromEntries(dist.map((x, v) => [v, String(fmt(x))])), {}, s), vars: { city: s, near: near.length, answer },
        message: `Distances from ${s} are under each city. Within ${limit}: ${near.length ? near.join(", ") : "none"}, so ${near.length}. ${wins ? (ties ? `That ties with ${was}, and ties go to the larger number: ${s} is the answer for now.` : `Fewer than ${was === n ? "any so far" : was}: ${s} is the answer for now.`) : `More than ${was}: keep ${answer}.`}` });
    }
    t.step({ title: "Done", line: 18, array: [], graphs: G.draw({ [answer]: "found" }, Object.fromEntries(counts.map((c, i) => [i, `${c} near`]))), vars: { answer }, done: "found",
      message: `Return ${answer}. V runs of Dijkstra, each O(E log V): O(V × E log V). On a sparse map that beats O(V³); on a dense one it doesn't.` });
  },
};

export const approaches = { floyd, dijkstra };
