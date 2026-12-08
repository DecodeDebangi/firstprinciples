import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Points as "x y" pairs split by "/". */
export type Input = { points: string };
export const example: Input = { points: "0 1 / 3 2 / 1 5 / 4 4 / 8 3" };
export const fields: InputField[] = [{ key: "points", label: "points (x y, split by /)", kind: "raw" }];

export const parsePoints = (s: string) => s.split("/").map((p) => p.trim().split(/[\s,]+/).filter(Boolean).map(Number)).filter((p) => p.length);

export function prepare(raw: Input): Prepared<Input> {
  const ps = parsePoints(raw.points);
  if (ps.length < 1) return { error: 'Type at least one point, like "1 1 / 4 2".' };
  if (ps.some((p) => p.length !== 2 || p.some((v) => !Number.isInteger(v)))) return { error: "Each point is two whole numbers, x and y." };
  if (ps.length > 7) return { error: "Use at most 7 points so the drawing fits." };
  if (ps.some((p) => p.some((v) => Math.abs(v) > 99))) return { error: "Keep coordinates between −99 and 99." };
  if (new Set(ps.map((p) => p.join(","))).size !== ps.length) return { error: "Every point must be different." };
  return { input: { points: ps.map((p) => p.join(" ")).join(" / ") } };
}

const dist = (a: number[], b: number[]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
type Link = [number, number];
const ek = ([a, b]: Link) => (a < b ? `${a}>${b}` : `${b}>${a}`);
const name = (ps: number[][], i: number) => `(${ps[i][0]}, ${ps[i][1]})`;

/** The points at their real places; only the links in `links` are drawn, each labelled with its cost. */
function view(ps: number[][], links: Link[], tones: Record<number, Tone> = {}, linkTones: Record<string, Tone> = {}, notes: Record<number, string> = {}): GraphData[] {
  const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x0), h = Math.max(1, Math.max(...ys) - y0);
  const pos = Object.fromEntries(ps.map((p, i) => [String(i), { x: 0.1 + (0.8 * (p[0] - x0)) / w, y: 0.9 - (0.8 * (p[1] - y0)) / h }]));
  const seen = new Set<string>(), edges = links.filter((l) => !seen.has(ek(l)) && (seen.add(ek(l)), true)).map(([a, b]) => (a < b ? { a: String(a), b: String(b), label: dist(ps[a], ps[b]) } : { a: String(b), b: String(a), label: dist(ps[a], ps[b]) }));
  return [{ nodes: ps.map((p, i) => ({ id: String(i), label: i })), edges, pos, tones: Object.fromEntries(Object.entries(tones).map(([k, v]) => [k, v])), edgeTones: linkTones, notes: Object.fromEntries(Object.entries(notes).map(([k, v]) => [k, v])) }];
}
const settledLinks = (tree: Link[]) => Object.fromEntries(tree.map((l) => [ek(l), "settled" as Tone]));
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan every link out",
  code: `function minCostConnectPoints(points)
    inTree ← {point 0}, total ← 0
    repeat n - 1 times
        best ← ∞
        for each point a in inTree
            for each point b not in inTree
                if dist(a, b) < best
                    best ← dist(a, b), add ← b
        put add in inTree, total += best
    return total
`,
  run({ points }, t) {
    const ps = parsePoints(points), n = ps.length, inTree = new Set([0]), tree: Link[] = [];
    let total = 0;
    const tones = () => Object.fromEntries([...inTree].map((i) => [i, "settled" as Tone]));
    t.step({ title: "Start", line: 2, array: [], graphs: view(ps, [], tones()), vars: { total }, message: `The cost of linking two points is |x1 − x2| + |y1 − y2|. Start a tree with point 0. Each round, look at every link from a point in the tree to a point outside it, and add the cheapest.` });
    for (let r = 1; r < n; r++) {
      let best = Infinity, a0 = -1, b0 = -1;
      for (const a of inTree) for (let b = 0; b < n; b++) if (!inTree.has(b)) { t.op(); const d = dist(ps[a], ps[b]); if (d < best) { best = d; a0 = a; b0 = b; } }
      const tried = [...inTree].length * (n - inTree.size);
      const other = [...Array(n).keys()].find((b) => !inTree.has(b) && b !== b0);
      const ask = r === 2 && other !== undefined ? { ask: { q: `The tree holds ${[...inTree].join(", ")}. Which point joins next, by the cheapest link out?`, ...pick(`${b0}`, `${other}`, r) } } : {};
      inTree.add(b0); tree.push([a0, b0]); total += best;
      t.step({ ...ask, title: `Round ${r}: add ${b0}`, line: 9, array: [], graphs: view(ps, tree, { ...tones(), [b0]: "found" }, { ...settledLinks(tree), [ek([a0, b0])]: "found" }), vars: { best, total },
        message: `Of the ${tried} links leaving the tree, the cheapest is ${a0}–${b0}: |${ps[a0][0]} − ${ps[b0][0]}| + |${ps[a0][1]} − ${ps[b0][1]}| = ${best}. Add point ${b0}; total = ${total}.` });
    }
    t.step({ title: "Answer", line: 10, array: [], graphs: view(ps, tree, tones(), settledLinks(tree)), vars: { answer: total }, done: "found",
      message: `All ${n} points are joined for ${total}. Each round looked at up to n² / 4 links, and there are n − 1 rounds: O(n³).` });
  },
};

const kruskal: Approach<Input> = {
  id: "kruskal",
  name: "Kruskal's",
  code: `function minCostConnectPoints(points)
    links ← every pair (a, b), with dist(a, b)
    sort links by dist, cheapest first
    total ← 0, used ← 0
    for each (a, b, d) in links
        if find(a) ≠ find(b)  // not yet joined
            union(a, b)
            total += d, used += 1
            if used = n - 1 then return total
    return total  // a single point
`,
  run({ points }, t) {
    const ps = parsePoints(points), n = ps.length;
    const all: [number, number, number][] = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([a, b, dist(ps[a], ps[b])]);
    all.sort((x, y) => x[2] - y[2] || x[0] - y[0] || x[1] - y[1]);
    t.op(all.length * Math.max(1, Math.ceil(Math.log2(all.length || 1))));
    const parent = ps.map((_, i) => i);
    const find = (x: number): number => { t.op(); while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const mark: string[] = all.map(() => "");
    const panel = (at = -1) => ({ title: "links, cheapest first", rows: all.map(([a, b, d], i) => [`${a}–${b}`, d, mark[i]]), tones: Object.fromEntries(all.flatMap((_, i) => (i === at ? [[`${i},0`, "compare" as Tone], [`${i},1`, "compare" as Tone]] : mark[i] === "✓" ? [[`${i},0`, "settled" as Tone]] : mark[i] === "✗" ? [[`${i},0`, "discard" as Tone]] : []))) });
    const tree: Link[] = [];
    let total = 0, asked = 0;
    t.step({ title: "Start", line: 3, array: [], graphs: view(ps, [], {}), grid: panel(), vars: { links: all.length },
      message: `List all ${all.length} links between pairs of points and sort them, cheapest first. Then take each link unless its two points are already joined by links taken earlier: that one would only close a loop.` });
    if (n === 1) { t.step({ title: "Answer", line: 10, array: [], graphs: view(ps, []), vars: { answer: 0 }, done: "found", message: "A single point is already connected: 0." }); return; }
    for (let i = 0; i < all.length; i++) {
      const [a, b, d] = all[i];
      const ra = find(a), rb = find(b), join = ra !== rb;
      const ask = asked < 2 && (i > 0) && (!join || asked === 0) ? (asked++, { ask: { q: `Next is ${a}–${b} (cost ${d}). Are ${a} and ${b} already joined by the links taken so far?`, ...pick(join ? "No: take it" : "Yes: skip it", join ? "Yes: skip it" : "No: take it", asked) } }) : {};
      if (!join) {
        mark[i] = "✗";
        t.step({ ...ask, title: `Skip ${a}–${b}`, line: 6, array: [], graphs: view(ps, [...tree, [a, b]], {}, { ...settledLinks(tree), [ek([a, b])]: "miss" }), grid: panel(i), vars: { total, used: tree.length },
          message: `${a} and ${b} are already joined through the links taken so far, so ${a}–${b} (${d}) would close a loop. Skip it.` });
        continue;
      }
      parent[ra] = rb; tree.push([a, b]); total += d; mark[i] = "✓";
      const last = tree.length === n - 1;
      t.step({ ...ask, title: `Take ${a}–${b}: ${d}`, key: true, line: last ? 9 : 8, array: [], graphs: view(ps, tree, Object.fromEntries([[a, "found"], [b, "found"]]), { ...settledLinks(tree), [ek([a, b])]: "found" }), grid: panel(i), vars: { total, used: tree.length, ...(last ? { answer: total } : {}) }, ...(last ? { done: "found" as const } : {}),
        message: last ? `${a}–${b} (${d}) joins the last two groups: ${n - 1} links connect all ${n} points. Return ${total}. Sorting the n² / 2 links is O(n² log n), and the union-find work is nearly O(1) per link.` : `${a} and ${b} aren't joined yet: take ${a}–${b} for ${d}. total = ${total}, ${tree.length} of ${n - 1} links.` });
      if (last) return;
    }
  },
};

const prim: Approach<Input> = {
  id: "prim",
  name: "Prim's",
  code: `function minCostConnectPoints(points)
    near ← array of n, all ∞  // cheapest link in
    near[0] ← 0, total ← 0
    repeat n times
        u ← the outside point with the least near
        put u in the tree, total += near[u]
        for each point v not in the tree
            near[v] ← min(near[v], dist(u, v))
    return total
`,
  run({ points }, t) {
    const ps = parsePoints(points), n = ps.length;
    const near = ps.map(() => Infinity), from = ps.map(() => -1), inTree = ps.map(() => false), tree: Link[] = [];
    near[0] = 0;
    let total = 0, asked = 0;
    const notes = () => Object.fromEntries(near.map((v, i) => [i, inTree[i] ? "" : v === Infinity ? "∞" : String(v)]));
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(inTree.map((x, i) => [i, x ? "settled" as Tone : "discard" as Tone])), ...extra });
    const cand = () => ps.flatMap((_, v) => (!inTree[v] && from[v] >= 0 ? [[from[v], v] as Link] : []));
    t.step({ title: "Start", line: 3, array: [], graphs: view(ps, [], tones({ 0: "active" }), {}, notes()), vars: { total },
      message: `Grow one tree from point 0. near[v], under each point, is the cheapest link from the tree to v so far. Each round, the point with the smallest near joins, and then every point outside checks whether the newcomer is closer.` });
    for (let r = 0; r < n; r++) {
      let u = -1;
      for (let v = 0; v < n; v++) { t.op(); if (!inTree[v] && (u < 0 || near[v] < near[u])) u = v; }
      const others = ps.map((_, v) => v).filter((v) => !inTree[v] && v !== u);
      const second = others.length ? others.reduce((x, y) => (near[y] < near[x] ? y : x)) : -1;
      const ask = r > 0 && asked < 2 && second >= 0 && near[second] !== near[u] ? (asked++, { ask: { q: `Outside the tree, near is ${ps.map((_, v) => v).filter((v) => !inTree[v]).map((v) => `${v}: ${near[v] === Infinity ? "∞" : near[v]}`).join(", ")}. Which point joins next?`, ...pick(`${u}`, `${second}`, asked) } }) : {};
      inTree[u] = true; total += near[u];
      if (from[u] >= 0) tree.push([from[u], u]);
      t.step({ ...ask, title: r === 0 ? "Point 0 joins" : `Add ${u}: ${near[u]}`, key: r > 0, line: 6, array: [], graphs: view(ps, [...tree, ...cand()], tones({ [u]: "found" }), { ...settledLinks(tree), ...(from[u] >= 0 ? { [ek([from[u], u])]: "found" as Tone } : {}) }, notes()), vars: { u, total },
        message: r === 0 ? `Point 0 starts the tree with near 0: total stays 0.` : `${u} has the smallest near, ${near[u]}, through its link to ${from[u]}. It joins: total = ${total}.` });
      const better: number[] = [];
      for (let v = 0; v < n; v++) if (!inTree[v]) { t.op(); const d = dist(ps[u], ps[v]); if (d < near[v]) { near[v] = d; from[v] = u; better.push(v); } }
      if (inTree.every(Boolean)) break;
      t.step({ title: `Update from ${u}`, line: 8, array: [], graphs: view(ps, [...tree, ...cand()], tones({ [u]: "compare", ...Object.fromEntries(better.map((v) => [v, "active" as Tone])) }), settledLinks(tree), notes()), vars: { u, total },
        message: better.length ? `${u} is closer to ${better.map((v) => `${v} (${near[v]})`).join(", ")} than anything in the tree was, so ${better.length === 1 ? "that near drops" : "those nears drop"}. The grey links are each point's current cheapest way in.` : `${u} isn't closer to any point outside than the tree already was: nothing changes.` });
    }
    t.step({ title: "Answer", line: 9, array: [], graphs: view(ps, tree, tones(), settledLinks(tree)), vars: { answer: total }, done: "found",
      message: `All ${n} points are in the tree for ${total}. n rounds, each scanning the n nears twice: O(n²), with no list of links at all.` });
  },
};

export const approaches = { scan, kruskal, prim };

/** n points spread on a diagonal zigzag. */
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: kruskal, slot: 2 }, { approach: prim, slot: 3 }],
  (n) => ({ points: Array.from({ length: n }, (_, i) => `${i * 3} ${(i * 7) % 11}`).join(" / ") }),
  [4, 8, 12, 16, 20, 24],
);
