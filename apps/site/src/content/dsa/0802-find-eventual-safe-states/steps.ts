import type { Approach, GraphData, InputField, Prepared, Tone } from "@firstprinciples/ui";

/** edges as flat pairs (u, v): an arrow from u to v. */
export type Input = { n: number; edges: number[] };

export const example: Input = { n: 7, edges: [0, 1, 0, 2, 1, 3, 3, 4, 4, 1, 2, 5, 2, 6, 5, 6] };

export const fields: InputField[] = [
  { key: "n", label: "nodes n", kind: "number" },
  { key: "edges", label: "arrows (u, v: u → v)", kind: "numbers", max: 40 },
];

export function prepare(raw: Input): Prepared<Input> {
  const { n, edges: e } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 8) return { error: "Use 1 to 8 nodes so the graph fits." };
  if (e.length % 2) return { error: "Arrows come in pairs: u, v means an arrow from u to v." };
  if (e.length > 28) return { error: "Use at most 14 arrows." };
  if (e.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return { error: `Nodes are numbered 0 to ${n - 1}.` };
  const seen = new Set<string>();
  for (let i = 0; i < e.length; i += 2) {
    if (e[i] === e[i + 1]) return { error: `Node ${e[i]} points to itself: draw that as a two-node loop here instead.` };
    if (seen.has(`${e[i]},${e[i + 1]}`)) return { error: `The arrow ${e[i]} → ${e[i + 1]} is listed twice.` };
    seen.add(`${e[i]},${e[i + 1]}`);
  }
  return { input: raw };
}

const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]] as const);

function setup({ n, edges }: Input) {
  const out: number[][] = Array.from({ length: n }, () => []);
  const into: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of pairs(edges)) { out[u].push(v); into[v].push(u); }
  const nodes = Array.from({ length: n }, (_, i) => ({ id: String(i), label: i }));
  const lines = pairs(edges).map(([u, v]) => ({ a: String(u), b: String(v) }));
  const draw = (tones: Record<number, Tone>, notes: Record<number, string>, edgeTones: Record<string, Tone> = {}, at?: number): GraphData[] =>
    [{ nodes, edges: lines, directed: true, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: String(at) } }];
  return { out, into, draw };
}

const list = (xs: number[]) => `[${xs.join(", ")}]`;

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Depth-first with three states",
  code: `function eventualSafeNodes(n, edges)
    out ← n empty lists
    for each (u, v) in edges
        out[u].push(v)
    state ← n zeros  // 0 new, 1 open, 2 safe
    function isSafe(u)
        if state[u] > 0
            return state[u] = 2
        state[u] ← 1  // stays 1 if unsafe
        for each v in out[u]
            if not isSafe(v)
                return false
        state[u] ← 2
        return true
    return every i where isSafe(i), in order
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const state = Array(n).fill(0);
    const unsafe = new Set<number>();
    const path: number[] = [];
    const edgeT: Record<string, Tone> = {};
    const tones = (extra: Record<number, Tone> = {}) => {
      const o: Record<number, Tone> = {};
      state.forEach((s, i) => { if (s === 2) o[i] = "settled"; else if (unsafe.has(i)) o[i] = "discard"; else if (s === 1) o[i] = "side-a"; });
      return { ...o, ...extra };
    };
    const notes = () => Object.fromEntries(state.map((s, i) => [i, s === 2 ? "safe" : unsafe.has(i) ? "unsafe" : s === 1 ? "open" : ""]).filter(([, v]) => v));
    const panel = () => ({ stack: path.map((p) => `isSafe(${p})`) });
    const safeList = () => state.flatMap((s, i) => (s === 2 ? [i] : []));
    t.step({ title: "Depth-first", line: 5, array: [], graphs: G.draw(tones(), notes()), ...panel(), vars: { safe: list([]) },
      message: "A node is safe when every path from it ends at a node with no arrows out. So it's unsafe exactly when some path from it can reach a loop. Search depth-first; a node still open when we meet it again is on a loop." });
    const go = (u: number, from?: number): boolean => {
      t.op();
      if (state[u] > 0) {
        const ok = state[u] === 2;
        if (from !== undefined) {
          edgeT[`${from}>${u}`] = ok ? "settled" : "miss";
          const looped = !ok && path.includes(u);
          t.step({ title: `Arrow to ${u}`, ask: { q: `From ${from}, the arrow leads to ${u}, which is ${ok ? "already safe" : looped ? "still open on this path" : "already known unsafe"}. Is ${from} still possibly safe?`, options: ok ? ["Yes: this way out is fine", "No: it's unsafe"] : ["No: it's unsafe", "Yes: this way out is fine"], answer: 0 },
            line: 8, array: [], graphs: G.draw(tones({ [u]: ok ? "found" : "miss" }), notes(), edgeT, u), ...panel(), vars: { safe: list(safeList()) },
            message: ok ? `${u} is already known safe: this arrow is fine.` : looped ? `${u} is still open: the path ${[...path, u].join(" → ")} loops back. ${from} can reach a loop, so it's unsafe.` : `${u} was found unsafe earlier (it stays open forever). ${from} can reach it, so ${from} is unsafe too.` });
        }
        return ok;
      }
      state[u] = 1;
      path.push(u);
      if (from !== undefined) edgeT[`${from}>${u}`] = "active";
      t.step({ title: `Explore ${u}`, line: 9, array: [], graphs: G.draw(tones({ [u]: "active" }), notes(), edgeT, u), ...panel(), vars: { safe: list(safeList()) },
        message: `isSafe(${u}): mark it open.${G.out[u].length ? ` Its arrows go to ${G.out[u].join(", ")}; each must be safe.` : " It has no arrows out: nowhere to loop."}` });
      for (const v of G.out[u]) {
        t.op();
        if (!go(v, u)) {
          path.pop();
          unsafe.add(u);
          t.step({ title: `${u} is unsafe`, line: 12, array: [], graphs: G.draw(tones({ [u]: "miss" }), notes(), edgeT, u), ...panel(), vars: { safe: list(safeList()) },
            message: `${u} can reach a loop through ${v}: return false. Its state stays 1 (open), which from now on reads as "unsafe".` });
          return false;
        }
      }
      state[u] = 2;
      path.pop();
      if (from !== undefined) edgeT[`${from}>${u}`] = "settled";
      t.step({ title: `${u} is safe`, line: 14, array: [], graphs: G.draw(tones({ [u]: "found" }), notes(), edgeT, u), ...panel(), vars: { safe: list(safeList()) },
        message: G.out[u].length ? `Every arrow from ${u} leads somewhere safe: mark ${u} safe.` : `${u} has no way out: it's a dead end, so it's safe.` });
      return true;
    };
    for (let i = 0; i < n; i++) {
      t.op();
      if (state[i] > 0) continue;
      go(i);
    }
    const safe = safeList();
    t.step({ title: "Done", line: 15, array: [], graphs: G.draw(tones(), notes(), edgeT), ...panel(), vars: { safe: list(safe) }, done: "found",
      message: `Safe nodes: ${safe.length ? safe.join(", ") : "none"}. Each node was explored once and each arrow followed once: O(V + E).` });
  },
};

const peel: Approach<Input> = {
  id: "peel",
  name: "Reverse the arrows and peel from the dead ends",
  code: `// queue: join at back, leave from front
function eventualSafeNodes(n, edges)
    into ← n empty lists
    outdeg ← array of n, all 0  // ways out
    for each (u, v) in edges
        into[v].push(u); outdeg[u] += 1
    ready ← queue of every i with outdeg[i] = 0
    safe ← n falses
    while ready not empty
        v ← ready.popFront()
        safe[v] ← true  // all its ways out are safe
        for each u in into[v]
            outdeg[u] -= 1  // one more safe way out
            if outdeg[u] = 0
                ready.push(u)
    return every i where safe[i], in order
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const outdeg = G.out.map((o) => o.length);
    t.op(input.edges.length / 2);
    const ready: number[] = [];
    for (let i = 0; i < n; i++) { t.op(); if (outdeg[i] === 0) ready.push(i); }
    const safe = Array(n).fill(false);
    const used: Record<string, Tone> = {};
    const notes = () => Object.fromEntries(outdeg.map((d, i) => [i, safe[i] ? "safe" : `out ${d}`]));
    const tones = (extra: Record<number, Tone> = {}) => {
      const o: Record<number, Tone> = {};
      for (const r of ready) o[r] = "side-b";
      safe.forEach((s, i) => { if (s) o[i] = "settled"; });
      return { ...o, ...extra };
    };
    const panel = () => ({ stack: [...ready].reverse().map((r) => `node ${r}`), stackTitle: "Ready, front first" });
    const safeList = () => safe.flatMap((s, i) => (s ? [i] : []));
    t.step({ title: "Count ways out", line: 7, array: [], graphs: G.draw(tones(), notes(), used), ...panel(), vars: { safe: list([]) },
      message: `Under each node: how many arrows lead out of it that aren't known safe yet. Dead ends (${ready.length ? ready.join(", ") : "none"}) have none, so they're safe. Walk the arrows backwards from them.` });
    while (ready.length) {
      const v = ready.shift()!;
      t.op();
      safe[v] = true;
      const freed: number[] = [];
      const fresh: Record<string, Tone> = {};
      const before = Object.fromEntries(G.into[v].map((u) => [u, outdeg[u]]));
      for (const u of G.into[v]) {
        t.op();
        outdeg[u]--;
        fresh[`${u}>${v}`] = "active";
        used[`${u}>${v}`] = "settled";
        if (outdeg[u] === 0) { ready.push(u); freed.push(u); }
      }
      const first = G.into[v][0];
      const ask = first !== undefined ? { q: `${v} is safe. Node ${first} points to it and had ${before[first]} way${before[first] === 1 ? "" : "s"} out not known safe. Is ${first} safe now?`, options: before[first] === 1 ? [`Yes: that was its last one`, `Not yet: it has others`] : [`Not yet: it has ${before[first] - 1} more`, `Yes: that was its last one`], answer: 0 } : undefined;
      t.step({ title: `${v} is safe`, ...(ask ? { ask } : {}), line: G.into[v].length ? 13 : 11, array: [], graphs: G.draw(tones({ [v]: "found" }), notes(), { ...used, ...fresh }, v), ...panel(), vars: { safe: list(safeList()) },
        message: `${v} is safe. ${G.into[v].length ? `Arrows into it come from ${G.into[v].join(", ")}: one fewer unknown way out each.` : "Nothing points to it."}${freed.length ? ` Now every way out of ${freed.join(", ")} is safe.` : ""}` });
    }
    const stuck = Array.from({ length: n }, (_, i) => i).filter((i) => !safe[i]);
    const res = safeList();
    t.step({ title: "Done", line: 16, array: [], graphs: G.draw(tones(Object.fromEntries(stuck.map((s) => [s, "discard" as Tone]))), notes(), used), ...panel(), vars: { safe: list(res) }, done: "found",
      message: `Safe nodes: ${res.length ? res.join(", ") : "none"}.${stuck.length ? ` ${stuck.join(", ")} never ran out of unknown ways out: each can reach a loop.` : ""} Each node and arrow was handled once: O(V + E).` });
  },
};

export const approaches = { dfs, peel };
