import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { parseLinks } from "../../concepts/43-union-find/steps";

/** n servers 0..n-1 and the connections as "0-1, 1-2". */
export type Input = { n: number; links: string };
export const example: Input = { n: 7, links: "0-1, 1-2, 2-0, 1-3, 3-4, 4-5, 5-3, 5-6" };
export const fields: InputField[] = [
  { key: "n", label: "servers n", kind: "number" },
  { key: "links", label: "connections (0-1, …)", kind: "raw" },
];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.n;
  if (!Number.isInteger(n) || n < 2 || n > 8) return { error: "Use 2 to 8 servers so the network fits." };
  const L = parseLinks(raw.links);
  if (L.some(([a, b]) => a >= n || b >= n)) return { error: `Servers are numbered 0 to ${n - 1}.` };
  if (L.some(([a, b]) => a === b)) return { error: "A connection joins two different servers." };
  const keys = L.map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`));
  if (new Set(keys).size !== keys.length) return { error: "Each connection may be listed only once." };
  if (L.length > 11) return { error: "Use at most 11 connections." };
  const p = Array.from({ length: n }, (_, i) => i), f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
  L.forEach(([a, b]) => (p[f(a)] = f(b)));
  if (new Set(p.map((_, i) => f(i))).size !== 1) return { error: "Every server must be reachable from every other." };
  return { input: { n, links: L.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

const ek = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
/** Sorted [small, big] pairs, sorted: one fixed order for the answer. */
const canon = (bs: [number, number][]) => bs.map(([a, b]) => (a < b ? [a, b] : [b, a])).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
function setup(n: number, links: string) {
  const L = parseLinks(links), adj: number[][] = Array.from({ length: n }, () => []);
  L.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const draw = (tones: Record<number, Tone> = {}, et: Record<string, Tone> = {}, notes: Record<number, string> = {}): GraphData[] => [{
    nodes: Array.from({ length: n }, (_, i) => ({ id: String(i), label: i })),
    edges: L.map(([a, b]) => ({ a: String(a), b: String(b) })),
    tones, notes,
    edgeTones: Object.fromEntries(Object.entries(et).map(([k, v]) => { const [a, b] = k.split("-").map(Number); const l = L.find(([x, y]) => (x === a && y === b) || (x === b && y === a))!; return [`${l[0]}>${l[1]}`, v]; })),
  }];
  return { L, adj, draw };
}
const listGrid = (bs: [number, number][]) => ({ title: "critical connections", rows: [bs.length ? bs.map(([a, b]) => `${a}–${b}`) : ["none yet"]] });
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const removeEach: Approach<Input> = {
  id: "removeEach",
  name: "Remove each connection",
  code: `function criticalConnections(n, connections)
    critical ← empty list
    for each connection (a, b)
        take it out
        search from a, never using (a, b)
        if the search can't reach b
            critical.add((a, b))
        put it back
    return critical
`,
  run({ n, links }, t) {
    const { L, adj, draw } = setup(n, links), out: [number, number][] = [];
    const bridgeTones = () => Object.fromEntries(out.map(([a, b]) => [ek(a, b), "miss" as Tone]));
    t.step({ title: "Start", line: 3, array: [], graphs: draw(), grid: listGrid(out), vars: { connections: L.length },
      message: `A connection is critical if cutting it splits the network. The direct test: take each connection out in turn, and search from one end to see whether the other end can still be reached.` });
    let asked = 0;
    for (const [a, b] of L) {
      const seen = new Set([a]), q = [a];
      while (q.length) { const u = q.shift()!; for (const v of adj[u]) { t.op(); if ((u === a && v === b) || (u === b && v === a) || seen.has(v)) continue; seen.add(v); q.push(v); } }
      const cut = !seen.has(b);
      if (cut) out.push([a, b]);
      const tones: Record<number, Tone> = Object.fromEntries([...seen].map((v) => [v, "visited" as Tone]));
      tones[a] = "active"; tones[b] = cut ? "miss" : "found";
      const ask = asked < 1 && cut ? (asked++, { ask: { q: `With ${a}–${b} taken out, the search from ${a} reaches ${[...seen].sort((x, y) => x - y).join(", ")}. Is ${a}–${b} critical?`, ...pick("Yes", "No", 1) } }) : {};
      t.step({ ...ask, title: `${a}–${b}: ${cut ? "critical" : "not critical"}`, key: cut, line: cut ? 7 : 6, array: [], graphs: draw(tones, { ...bridgeTones(), [ek(a, b)]: cut ? "miss" : "discard" }), grid: listGrid(canon(out) as [number, number][]), vars: { reached: seen.size },
        message: cut ? `Without ${a}–${b}, the search from ${a} reaches only ${[...seen].sort((x, y) => x - y).join(", ")}: ${b} is cut off. Critical.` : `Without ${a}–${b}, the search from ${a} still reaches ${b} another way. Not critical.` });
    }
    const ans = canon(out);
    t.step({ title: "Answer", line: 9, array: [], graphs: draw({}, bridgeTones()), grid: listGrid(ans as [number, number][]), vars: { answer: JSON.stringify(ans) }, done: "found",
      message: `${ans.length} critical connection${ans.length === 1 ? "" : "s"}. One whole search per connection: O(E · (V + E)).` });
  },
};

const tarjan: Approach<Input> = {
  id: "tarjan",
  name: "Tarjan's low-link",
  code: `function criticalConnections(n, connections)
    time ← 0, tin ← array of n, all none
    crit ← empty list
    dfs(0, none)
    return crit

function dfs(u, parent)
    tin[u] ← time, low[u] ← time, time += 1
    for each neighbour v of u, v ≠ parent
        if tin[v] is none
            dfs(v, u)
            low[u] ← min(low[u], low[v])
            if low[v] > tin[u] then crit.add((u, v))
        else
            low[u] ← min(low[u], tin[v])
`,
  run({ n, links }, t) {
    const { adj, draw } = setup(n, links), out: [number, number][] = [];
    const tin: (number | null)[] = Array(n).fill(null), low: number[] = Array(n).fill(0), stack: string[] = [], tree: string[] = [];
    let time = 0, asked = 0;
    const notes = () => Object.fromEntries(tin.flatMap((x, i) => (x === null ? [] : [[i, `${x}/${low[i]}`]])));
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(tin.map((x, i) => [i, x === null ? "discard" as Tone : "visited" as Tone])), ...extra });
    const et = () => ({ ...Object.fromEntries(tree.map((k) => [k, "settled" as Tone])), ...Object.fromEntries(out.map(([a, b]) => [ek(a, b), "miss" as Tone])) });
    const S = () => [...stack].reverse();
    t.step({ title: "Start", line: 4, array: [], graphs: draw(tones()), grid: listGrid(out), stack: [], stackTitle: "Calls, newest on top", vars: {},
      message: `One depth-first search. Each server gets tin, the time it's first reached, and low, the earliest tin its part of the search can get back to through a connection the search didn't arrive by. Under each server: tin/low. If nothing below v can get back above u, then u–v is the only way in: critical.` });
    const dfs = (u: number, parent: number) => {
      tin[u] = time; low[u] = time; time++;
      stack.push(`dfs(${u})`);
      t.op();
      t.step({ title: `Reach ${u}: tin ${tin[u]}`, line: 8, array: [], graphs: draw(tones({ [u]: "active" }), et(), notes()), grid: listGrid(canon(out) as [number, number][]), stack: S(), stackTitle: "Calls, newest on top", vars: { u, tin: tin[u]!, low: low[u] },
        message: `${parent < 0 ? `Start at server ${u}` : `First visit to ${u}, from ${parent}`}: tin = low = ${tin[u]}.` });
      for (const v of adj[u]) {
        if (v === parent) continue;
        t.op();
        if (tin[v] === null) {
          tree.push(ek(u, v));
          dfs(v, u);
          const before = low[u];
          low[u] = Math.min(low[u], low[v]);
          const crit = low[v] > tin[u]!;
          if (crit) out.push([u, v]);
          const ask = asked < 2 && (crit || asked === 0) ? (asked++, { ask: { q: `low[${v}] = ${low[v]} and tin[${u}] = ${tin[u]}. Is ${u}–${v} critical?`, ...pick(crit ? "Yes" : "No", crit ? "No" : "Yes", asked) } }) : {};
          t.step({ ...ask, title: crit ? `${u}–${v} critical` : `Back at ${u}: low ${low[u]}`, key: crit, line: crit ? 13 : 12, array: [], graphs: draw(tones({ [u]: "active", [v]: crit ? "miss" : "compare" }), et(), notes()), grid: listGrid(canon(out) as [number, number][]), stack: S(), stackTitle: "Calls, newest on top", vars: { u, v, [`low[${v}]`]: low[v], [`tin[${u}]`]: tin[u]!, [`low[${u}]`]: low[u] },
            message: `dfs(${v}) returned with low ${low[v]}. ${low[u] < before ? `That's below low[${u}] = ${before}, so low[${u}] drops to ${low[u]}. ` : ""}${crit ? `low[${v}] = ${low[v]} > tin[${u}] = ${tin[u]}: nothing at or below ${v} can get back to ${u} or above without ${u}–${v}. Critical.` : `low[${v}] = ${low[v]} ≤ tin[${u}] = ${tin[u]}: ${v}'s side has another way back, so ${u}–${v} isn't critical.`}` });
        } else if (tin[v]! < tin[u]!) {
          const before = low[u];
          low[u] = Math.min(low[u], tin[v]!);
          t.step({ title: `${u} sees ${v} above`, line: 15, array: [], graphs: draw(tones({ [u]: "active", [v]: "found" }), { ...et(), [ek(u, v)]: "found" }, notes()), grid: listGrid(canon(out) as [number, number][]), stack: S(), stackTitle: "Calls, newest on top", vars: { u, v, [`tin[${v}]`]: tin[v]!, [`low[${u}]`]: low[u] },
            message: `${v} was reached earlier (tin ${tin[v]}), and ${u}–${v} isn't how the search got to ${u}: a way back up. ${low[u] < before ? `low[${u}] drops from ${before} to ${low[u]}.` : `low[${u}] is already ${low[u]}.`}` });
        }
      }
      stack.pop();
    };
    dfs(0, -1);
    const ans = canon(out);
    t.step({ title: "Answer", line: 5, array: [], graphs: draw(tones(), et(), notes()), grid: listGrid(ans as [number, number][]), stack: [], stackTitle: "Calls, newest on top", vars: { answer: JSON.stringify(ans) }, done: "found",
      message: `${ans.length} critical connection${ans.length === 1 ? "" : "s"}: ${ans.map(([a, b]) => `${a}–${b}`).join(", ") || "none"}. One search, each connection looked at from both ends: O(V + E).` });
  },
};

export const approaches = { removeEach, tarjan };

/** A ring of n servers with a short tail: E ≈ V. */
export const growth = measureGrowth(
  [{ approach: removeEach, slot: 1 }, { approach: tarjan, slot: 3 }],
  (n) => ({ n: n + 2, links: [...Array.from({ length: n }, (_, i) => `${i}-${(i + 1) % n}`), `${n - 1}-${n}`, `${n}-${n + 1}`].join(", ") }),
  [4, 8, 12, 16, 20, 24],
);
