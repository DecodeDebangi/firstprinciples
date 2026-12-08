import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { UnionFind } from "../../concepts/43-union-find/steps";

/** Equations as "x/y=2, y/z=4" and queries as "x/z, z/x". */
export type Input = { equations: string; queries: string };
export const example: Input = { equations: "x/y=2, y/z=4, w/v=3, x/z=8", queries: "x/z, z/x, y/v, w/w, q/q" };
export const fields: InputField[] = [
  { key: "equations", label: "equations (x/y=2, …)", kind: "raw" },
  { key: "queries", label: "queries (x/z, …)", kind: "raw" },
];

type Eq = [string, string, number];
const parseEqs = (s: string): Eq[] => [...s.matchAll(/([a-z]+)\s*\/\s*([a-z]+)\s*=\s*([0-9.]+)/g)].map((m) => [m[1], m[2], Number(m[3])]);
const parseQs = (s: string): [string, string][] => [...s.matchAll(/([a-z]+)\s*\/\s*([a-z]+)/g)].map((m) => [m[1], m[2]]);

export function prepare(raw: Input): Prepared<Input> {
  const eqs = parseEqs(raw.equations), qs = parseQs(raw.queries);
  if (!eqs.length) return { error: 'Type at least one equation, like "x/y=2".' };
  if (eqs.length > 6) return { error: "Use at most 6 equations." };
  if (!qs.length || qs.length > 6) return { error: 'Type 1 to 6 queries, like "x/z".' };
  if (eqs.some(([a, b, k]) => a === b || !(k > 0) || k > 99)) return { error: "Each equation divides two different variables, with a value above 0 and at most 99." };
  const vars = new Set(eqs.flatMap(([a, b]) => [a, b]));
  if (vars.size > 7) return { error: "Use at most 7 different variables so the drawing fits." };
  if ([...vars].some((v) => v.length > 3) || qs.some(([a, b]) => a.length > 3 || b.length > 3)) return { error: "Keep variable names to 3 letters." };
  return { input: { equations: eqs.map(([a, b, k]) => `${a}/${b}=${k}`).join(", "), queries: qs.map(([a, b]) => `${a}/${b}`).join(", ") } };
}

/** Rounded to 5 decimals so answers print cleanly. */
const r5 = (v: number) => Math.round(v * 1e5) / 1e5;
const fmt = (v: number) => String(r5(v));
const varsOf = (eqs: Eq[]) => [...new Set(eqs.flatMap(([a, b]) => [a, b]))];
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const answersGrid = (qs: [string, string][], ans: (number | null)[]) => ({ title: "answers", rows: qs.map(([a, b], i) => [`${a}/${b}`, ans[i] === null ? "" : fmt(ans[i]!)]) });

const search: Approach<Input> = {
  id: "search",
  name: "Search per query",
  code: `function calcEquation(equations, queries)
    for each a / b = k in equations
        add edge a → b with k, and b → a with 1 / k
    for each query x / y
        if x or y is unknown then answer -1
        else answer search(x, y, 1, {x})
    return the answers

function search(u, y, product, seen)
    if u = y then return product
    for each edge u → v with k, v not in seen
        seen.add(v)
        r ← search(v, y, product · k, seen)
        if r ≠ -1 then return r
    return -1
`,
  run({ equations, queries }, t) {
    const eqs = parseEqs(equations), qs = parseQs(queries), V = varsOf(eqs);
    const adj = new Map<string, [string, number][]>(V.map((v) => [v, []]));
    for (const [a, b, k] of eqs) { adj.get(a)!.push([b, k]); adj.get(b)!.push([a, 1 / k]); }
    const edges = eqs.map(([a, b, k]) => ({ a, b, label: `×${fmt(k)}` }));
    const draw = (tones: Record<string, Tone> = {}, notes: Record<string, string> = {}, et: Record<string, Tone> = {}): GraphData[] => [{ nodes: V.map((v) => ({ id: v, label: v })), edges, directed: true, tones, notes, edgeTones: et }];
    const ans: (number | null)[] = qs.map(() => null);
    t.step({ title: "Start", line: 3, array: [], graphs: draw(), grid: answersGrid(qs, ans), vars: {},
      message: `a / b = k means a is k times b. Draw it as an arrow a → b worth ×k; going back, b → a, is worth ×1/k. Then x / y is the product along any path from x to y: each step multiplies one more ratio in.` });
    let asked = 0;
    qs.forEach(([x, y], qi) => {
      if (!adj.has(x) || !adj.has(y)) {
        t.op(); ans[qi] = -1;
        t.step({ title: `${x}/${y}: unknown`, line: 5, array: [], graphs: draw(), grid: answersGrid(qs, ans), vars: { query: `${x}/${y}`, answer: -1 },
          message: `${!adj.has(x) ? x : y} never appears in an equation, so nothing is known about it: -1.` });
        return;
      }
      const seen = new Set([x]), stack: string[] = [], path: string[] = [];
      const go = (u: string, product: number): number => {
        t.op();
        stack.push(`search(${u}, ×${fmt(product)})`); path.push(u);
        const tones: Record<string, Tone> = Object.fromEntries([...seen].map((s) => [s, "visited" as Tone]));
        path.forEach((p) => (tones[p] = "compare")); tones[u] = "active"; tones[y] = u === y ? "found" : "side-b";
        const ask = asked < 1 && u !== x && u !== y ? (asked++, { ask: { q: `The path so far has multiplied to ×${fmt(product)} on reaching ${u}. Is ${u} the target ${y}?`, ...pick("No: keep going", "Yes: return it", 1) } }) : {};
        t.step({ ...ask, title: u === y ? `Reach ${y}: ${fmt(product)}` : `search(${u})`, line: u === y ? 10 : 11, array: [], graphs: draw(tones, { [u]: `×${fmt(product)}` }), grid: answersGrid(qs, ans), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { query: `${x}/${y}`, product: fmt(product) },
          message: u === y ? `Reached ${y}: the product along ${path.join(" → ")} is ${fmt(product)}, so ${x} / ${y} = ${fmt(product)}.` : `At ${u}, the product from ${x} is ${fmt(product)}. Try each unseen neighbour, multiplying by that arrow's ratio.` });
        if (u === y) { stack.pop(); path.pop(); return product; }
        for (const [v, k] of adj.get(u)!) {
          if (seen.has(v)) continue;
          seen.add(v);
          const r = go(v, product * k);
          if (r !== -1) { stack.pop(); path.pop(); return r; }
        }
        stack.pop(); path.pop();
        t.step({ title: `${u}: dead end`, line: 15, array: [], graphs: draw({ [u]: "discard" }), grid: answersGrid(qs, ans), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { query: `${x}/${y}` },
          message: `Every neighbour of ${u} is already seen and none led to ${y}: return -1 to the caller.` });
        return -1;
      };
      ans[qi] = r5(go(x, 1));
      t.step({ title: `${x}/${y} = ${fmt(ans[qi]!)}`, key: true, line: 6, array: [], graphs: draw(), grid: answersGrid(qs, ans), vars: { query: `${x}/${y}`, answer: fmt(ans[qi]!) },
        message: ans[qi] === -1 ? `No path joins ${x} and ${y}: they're in separate groups of equations, so -1.` : `${x} / ${y} = ${fmt(ans[qi]!)}. Each query may search the whole graph: O(Q · (V + E)) for Q queries.` });
    });
    t.step({ title: "Answer", line: 7, array: [], graphs: draw(), grid: answersGrid(qs, ans), vars: { answer: JSON.stringify(ans) }, done: "found",
      message: `[${ans.map((a) => fmt(a!)).join(", ")}]. Every query started a fresh search; with many queries that's a lot of repeated walking.` });
  },
};

const weighted: Approach<Input> = {
  id: "unionFind",
  name: "Weighted union-find",
  code: `function calcEquation(equations, queries)
    // ratio[v] = v / parent[v]; find(v) gives
    // (root, v / root), compressing the path
    for each a / b = k in equations
        (ra, wa) ← find(a), (rb, wb) ← find(b)
        if ra ≠ rb
            parent[ra] ← rb
            ratio[ra] ← k · wb / wa  // ra / rb
    for each query x / y
        (rx, wx) ← find(x), (ry, wy) ← find(y)
        if x or y unknown, or rx ≠ ry
            answer -1
        else answer wx / wy
    return the answers
`,
  run({ equations, queries }, t) {
    const eqs = parseEqs(equations), qs = parseQs(queries), V = varsOf(eqs), id = new Map(V.map((v, i) => [v, i]));
    const parent = V.map((_, i) => i), ratio = V.map(() => 1);
    const U = new UnionFind(V.length, false, false, [...V]);
    const sync = () => { U.parent = [...parent]; U.names = V.map((v, i) => (parent[i] === i ? v : `${v} ×${fmt(ratio[i])}`)); };
    const find = (x: number): [number, number] => {
      t.op();
      if (parent[x] === x) return [x, 1];
      const [r, w] = find(parent[x]);
      ratio[x] *= w; parent[x] = r;
      return [r, ratio[x]];
    };
    const ans: (number | null)[] = qs.map(() => null);
    sync();
    t.step({ title: "Start", line: 4, array: [], trees: U.view(), grid: answersGrid(qs, ans), vars: {},
      message: `Keep the variables in union-find groups, and store with each one its ratio to its parent: "y ×4" under z means y = 4 · z. Multiplying the ratios up to the root gives v / root, so any two variables with the same root can be divided directly.` });
    let asked = 0;
    for (const [a, b, k] of eqs) {
      const [ra, wa] = find(id.get(a)!), [rb, wb] = find(id.get(b)!);
      if (ra === rb) {
        sync();
        t.step({ title: `${a}/${b}: already linked`, line: 6, array: [], trees: U.view({ [ra]: "found" }), grid: answersGrid(qs, ans), vars: { equation: `${a}/${b}=${fmt(k)}` },
          message: `${a} and ${b} already share root ${V[ra]}: this equation adds nothing new.` });
        continue;
      }
      parent[ra] = rb; ratio[ra] = (k * wb) / wa;
      sync();
      t.step({ title: `Link ${V[ra]} under ${V[rb]}`, key: true, line: 8, array: [], trees: U.view({ [ra]: "found", [rb]: "settled" }), grid: answersGrid(qs, ans), vars: { equation: `${a}/${b}=${fmt(k)}`, [`${a}/${V[ra]}`]: fmt(wa), [`${b}/${V[rb]}`]: fmt(wb) },
        message: `${a} / ${b} = ${fmt(k)}. ${a} is ${fmt(wa)} × its root ${V[ra]}, and ${b} is ${fmt(wb)} × its root ${V[rb]}. So ${V[ra]} / ${V[rb]} = ${fmt(k)} · ${fmt(wb)} / ${fmt(wa)} = ${fmt(ratio[ra])}: hang ${V[ra]} under ${V[rb]} with that ratio.` });
    }
    qs.forEach(([x, y], qi) => {
      const known = id.has(x) && id.has(y);
      const [rx, wx] = known ? find(id.get(x)!) : [-1, 0], [ry, wy] = known ? find(id.get(y)!) : [-2, 0];
      ans[qi] = !known || rx !== ry ? -1 : r5(wx / wy);
      sync();
      const ask = known && rx === ry && asked < 1 && fmt(wx / wy) !== fmt(wy / wx) ? (asked++, { ask: { q: `${x} = ${fmt(wx)} × root and ${y} = ${fmt(wy)} × root. What is ${x} / ${y}?`, ...pick(fmt(wx / wy), fmt(wy / wx), 1) } }) : {};
      t.step({ ...ask, title: `${x}/${y} = ${fmt(ans[qi]!)}`, line: !known || rx !== ry ? 12 : 13, array: [], trees: U.view(known ? { [rx]: rx === ry ? "found" : "miss", [ry]: rx === ry ? "found" : "miss" } : {}), grid: answersGrid(qs, ans), vars: { query: `${x}/${y}`, answer: fmt(ans[qi]!) },
        message: !known ? `${!id.has(x) ? x : y} never appears in an equation: -1.` : rx !== ry ? `${x} has root ${V[rx]} but ${y} has root ${V[ry]}: no equation links them, so -1.` : `Both have root ${V[rx]}: ${x} = ${fmt(wx)} × ${V[rx]} and ${y} = ${fmt(wy)} × ${V[rx]}, so ${x} / ${y} = ${fmt(wx)} / ${fmt(wy)} = ${fmt(ans[qi]!)}.` });
    });
    t.step({ title: "Answer", line: 14, array: [], trees: U.view(), grid: answersGrid(qs, ans), vars: { answer: JSON.stringify(ans) }, done: "found",
      message: `[${ans.map((a) => fmt(a!)).join(", ")}]. Each equation and each query costs two finds, nearly O(1) each with path compression: about O(E + Q).` });
  },
};

export const approaches = { search, unionFind: weighted };

/** A chain v0/v1 = 2, v1/v2 = 2, …, asked about its two ends, n times. */
export const growth = measureGrowth(
  [{ approach: search, slot: 1 }, { approach: weighted, slot: 3 }],
  (n) => {
    const names = Array.from({ length: n + 1 }, (_, i) => "abcdefghijklmnopqrstuvwxyz"[i % 26] + "abcdefghijklmnopqrstuvwxyz"[Math.floor(i / 26)]);
    return { equations: names.slice(0, n).map((v, i) => `${v}/${names[i + 1]}=2`).join(", "), queries: Array.from({ length: n }, () => `${names[0]}/${names[n]}`).join(", ") };
  },
  [4, 8, 12, 16, 20, 24],
);
