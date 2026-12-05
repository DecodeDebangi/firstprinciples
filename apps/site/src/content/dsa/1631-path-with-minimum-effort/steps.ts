import { Heap, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows separated by commas: "1 3 8, 4 9 4". */
export type Input = { grid: string };

export const example: Input = { grid: "3 4 8, 5 7 5, 1 6 1" };

export const fields: InputField[] = [{ key: "grid", label: "heights (rows split by commas)", kind: "raw" }];

export const parseGrid = (s: string) => s.split(",").map((r) => r.trim().split(/\s+/).filter(Boolean).map(Number));

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  if (!g.length || !g[0].length) return { error: "Enter at least one number." };
  if (g.some((r) => r.length !== g[0].length)) return { error: "Every row needs the same number of values." };
  if (g.length > 4 || g[0].length > 4) return { error: "Use at most 4 rows and 4 columns." };
  if (g.flat().some((v) => !Number.isInteger(v) || v < 0 || v > 99)) return { error: "Use whole numbers from 0 to 99." };
  return { input: raw };
}

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const key = (r: number, c: number) => `${r},${c}`;

/**
 * A path's cost is its worst single step; find the cheapest path from the top-left to the bottom-right cell.
 * Shared with Swim in Rising Water, which differs only in what one step costs.
 */
export type Spec = {
  /** Cost of the path so far after stepping from (r, c) into (x, y), given its cost so far. */
  step: (g: number[][], r: number, c: number, x: number, y: number) => number;
  /** Cost of the path that is just the start cell. */
  start: (g: number[][]) => number;
  /** The step's cost in words, e.g. "|9 − 6| = 3". */
  say: (g: number[][], r: number, c: number, x: number, y: number) => string;
  /** "effort", "time"… */
  word: string;
  /** Lowest and highest answers possible, for binary search. */
  range: (g: number[][]) => [number, number];
  /** Why Dijkstra's algorithm applies, in one or two sentences. */
  why: string;
};

const fmt = (v: number) => (v === Infinity ? "∞" : v);

export function makeSearch(spec: Spec): Approach<Input>["run"] {
  return (input, t) => {
    const g = parseGrid(input.grid);
    const R = g.length, C = g[0].length;
    let [lo, hi] = spec.range(g);
    const vars = (extra = {}) => ({ lo, hi, ...extra });
    t.step({ title: "Binary search", line: 16, array: [], board: { rows: g, tones: { [key(0, 0)]: "found", [key(R - 1, C - 1)]: "side-a" }, labels: true }, vars: vars(),
      message: `The answer is somewhere from ${lo} to ${hi}. If the corner can be reached with ${spec.word} at most L, it can with any bigger L too. So binary search on L, and for each guess flood out from the start using only steps within L.` });
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      t.op();
      const seen = g.map((row) => row.map(() => false));
      const ok = spec.start(g) <= mid;
      let reached = false;
      if (ok) {
        seen[0][0] = true;
        const stack: [number, number][] = [[0, 0]];
        while (stack.length) {
          const [r, c] = stack.pop()!;
          t.op();
          if (r === R - 1 && c === C - 1) { reached = true; break; }
          for (const [dr, dc] of DIRS) {
            const x = r + dr, y = c + dc;
            t.op();
            if (x < 0 || x >= R || y < 0 || y >= C || seen[x][y]) continue;
            if (spec.step(g, r, c, x, y) <= mid) { seen[x][y] = true; stack.push([x, y]); }
          }
        }
      }
      const tones: Record<string, Tone> = {};
      g.forEach((row, r) => row.forEach((_, c) => { tones[key(r, c)] = seen[r][c] ? "settled" : "discard"; }));
      tones[key(R - 1, C - 1)] = reached ? "found" : "miss";
      const [l0, h0] = [lo, hi];
      if (reached) hi = mid; else lo = mid + 1;
      t.step({ title: `Try L = ${mid}`, ask: { q: `Range ${l0} to ${h0}: try L = ${mid}. Can the bottom-right corner be reached using only steps with ${spec.word} at most ${mid}?`, options: reached ? ["Yes", "No"] : ["No", "Yes"], answer: 0 },
        line: reached ? 20 : 22, array: [], board: { rows: g, tones, labels: true }, vars: vars({ L: mid }),
        message: reached ? `With L = ${mid} the flood (light cells) reaches the corner. ${mid} works, so the answer is at most ${mid}: hi = ${mid}.` : `With L = ${mid} the flood stops before the corner. Too small: lo = ${mid + 1}.` });
    }
    t.step({ title: "Done", line: 23, array: [], board: { rows: g, tones: { [key(R - 1, C - 1)]: "found" }, labels: true }, vars: vars({ answer: lo }), done: "found",
      message: `lo = hi = ${lo}: the smallest L that works. Return ${lo}. Each guess floods the whole grid again: O(m × n × log H) for answers up to H.` });
  };
}

export function makeDijkstra(spec: Spec): Approach<Input>["run"] {
  return (input, t) => {
    const g = parseGrid(input.grid);
    const R = g.length, C = g[0].length;
    const best = g.map((row) => row.map(() => Infinity));
    const from = new Map<string, string>();
    const done = new Set<string>();
    best[0][0] = spec.start(g);
    const heap = new Heap<[number, number, number]>((a, b) => a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2]))), () => t.op());
    heap.push([best[0][0], 0, 0]);
    const inHeap = () => new Set(heap.items.map(([, r, c]) => key(r, c)));
    const board = (extra: Record<string, Tone> = {}) => {
      const tones: Record<string, Tone> = {};
      const h = inHeap();
      g.forEach((row, r) => row.forEach((_, c) => { const k = key(r, c); if (done.has(k)) tones[k] = "settled"; else if (h.has(k)) tones[k] = "side-b"; }));
      return { rows: g, tones: { ...tones, ...extra }, labels: true };
    };
    const panels = () => ({
      grid: { title: `best ${spec.word} to each cell`, rows: best.map((row) => row.map(fmt)) },
      stack: [...heap.items].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]).map(([e, r, c]) => `(${r}, ${c}) · ${e}`),
      stackTitle: "Min-heap, smallest on top",
    });
    t.step({ title: "Start", line: 4, array: [], board: board({ [key(0, 0)]: "found", [key(R - 1, C - 1)]: "side-a" }), ...panels(), vars: {},
      message: `${spec.why} Start at (0, 0) with ${spec.word} ${best[0][0]}; the heap always hands back the cheapest cell not yet finished.` });
    while (heap.size) {
      const top = heap.peek()!;
      const other = heap.items.find((x) => x[0] > top[0]);
      const ask = other ? { q: `The heap's entries have ${spec.word} ${[...new Set(heap.items.map((x) => x[0]))].sort((a, b) => a - b).join(", ")}. Which cell comes out?`, options: [`(${top[1]}, ${top[2]}) at ${top[0]}`, `(${other[1]}, ${other[2]}) at ${other[0]}`], answer: 0 } : undefined;
      const [e, r, c] = heap.pop()!;
      const k = key(r, c);
      if (r === R - 1 && c === C - 1) {
        done.add(k);
        const path: string[] = [k];
        while (from.has(path[0])) path.unshift(from.get(path[0])!);
        t.step({ title: "Reach the corner", ...(ask ? { ask } : {}), line: 8, array: [], board: board(Object.fromEntries(path.map((p) => [p, "found" as Tone]))), ...panels(), vars: { answer: e }, done: "found",
          message: `Out comes the corner at ${e}. Everything left costs at least ${e}, so no path can do better: return ${e}. The path found is lit. Each cell is pushed a few times at O(log(m × n)) each: O(m × n × log(m × n)).` });
        return;
      }
      if (e > best[r][c]) {
        t.step({ title: `(${r}, ${c}) again: skip`, ...(ask ? { ask } : {}), line: 10, array: [], board: board({ [k]: "compare" }), ...panels(), vars: { [spec.word]: e },
          message: `Out comes (${r}, ${c}) at ${e}, but it was already finished at ${best[r][c]}. An old entry: skip it.` });
        continue;
      }
      done.add(k);
      const news: string[] = [];
      const fresh: Record<string, Tone> = {};
      for (const [dr, dc] of DIRS) {
        const x = r + dr, y = c + dc;
        t.op();
        if (x < 0 || x >= R || y < 0 || y >= C || done.has(key(x, y))) continue;
        const cost = Math.max(e, spec.step(g, r, c, x, y));
        if (cost < best[x][y]) {
          news.push(`(${x}, ${y}), ${spec.say(g, r, c, x, y)}: max(${e}, ${spec.step(g, r, c, x, y)}) = ${cost}${best[x][y] < Infinity ? `, down from ${best[x][y]}` : ""}`);
          best[x][y] = cost;
          from.set(key(x, y), k);
          heap.push([cost, x, y]);
          fresh[key(x, y)] = "active";
        }
      }
      t.step({ title: `Finish (${r}, ${c})`, ...(ask ? { ask } : {}), line: news.length ? 15 : 14, array: [], board: board({ ...fresh, [k]: "found" }), ...panels(), vars: { [spec.word]: e },
        message: `Out comes (${r}, ${c}) at ${e}, the cheapest unfinished cell, so ${e} is final for it. ${news.length ? `Better ways to: ${news.join("; ")}.` : "No neighbour improves."}` });
    }
  };
}

const effort: Spec = {
  step: (g, r, c, x, y) => Math.abs(g[x][y] - g[r][c]),
  start: () => 0,
  say: (g, r, c, x, y) => `|${g[x][y]} − ${g[r][c]}| = ${Math.abs(g[x][y] - g[r][c])}`,
  word: "effort",
  range: (g) => [0, Math.max(...g.flat()) - Math.min(...g.flat())],
  why: "A path's effort is its biggest climb, and taking more steps never lowers it. That's the one property Dijkstra's algorithm needs, with \"worst step so far\" in place of \"distance so far\".",
};

const search: Approach<Input> = {
  id: "search",
  name: "Binary search the effort, flood to check",
  code: `function minimumEffortPath(h)
    function canReach(limit)  // climbs ≤ limit
        seen ← grid-sized table, all false
        seen[0][0] ← true
        stack ← [(0, 0)]
        while stack not empty
            (r, c) ← stack.pop()
            if (r, c) is the bottom-right cell
                return true
            for each neighbour (x, y) of (r, c)
                climb ← |h[x][y] − h[r][c]|
                if climb ≤ limit and not seen[x][y]
                    seen[x][y] ← true
                    stack.push((x, y))
        return false
    lo ← 0; hi ← largest h − smallest h
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if canReach(mid)
            hi ← mid  // mid works; try lower
        else
            lo ← mid + 1
    return lo
`,
  run: makeSearch(effort),
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Lowest effort first, from a min-heap (Dijkstra)",
  code: `function minimumEffortPath(h)
    best ← grid-sized table, all ∞
    best[0][0] ← 0
    heap ← min-heap of [(0, 0, 0)]  // (cost, r, c)
    while heap not empty
        (e, r, c) ← heap.popMin()
        if (r, c) is the bottom-right cell
            return e
        if e > best[r][c]
            continue  // an old entry
        for each neighbour (x, y) of (r, c)
            climb ← |h[x][y] − h[r][c]|
            cost ← max(e, climb)  // worst step
            if cost < best[x][y]
                best[x][y] ← cost
                heap.push((cost, x, y))
`,
  run: makeDijkstra(effort),
};

export const approaches = { search, dijkstra };

/** An n × n grid of big, varied heights, so the binary search needs many guesses. */
export const growth = measureGrowth(
  [{ approach: search, slot: 1 }, { approach: dijkstra, slot: 2 }],
  (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r * 7919 + c * 104729) % 1000000)).join(" ")).join(", ") }),
  [2, 4, 8, 16, 32],
);
