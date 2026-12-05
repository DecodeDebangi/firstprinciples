import { measureGrowth, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";
import { makeDijkstra, makeSearch, parseGrid, type Input, type Spec } from "../1631-path-with-minimum-effort/steps";

export { parseGrid };
export type { Input };

export const example: Input = { grid: "0 1 3, 5 4 8, 2 7 6" };

export const fields: InputField[] = [{ key: "grid", label: "elevations (rows split by commas)", kind: "raw" }];

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const n = g.length;
  if (!n || g.some((r) => r.length !== n)) return { error: "The grid must be square: n rows of n numbers." };
  if (n > 4) return { error: "Use at most 4 rows and 4 columns." };
  const vals = g.flat();
  if (vals.some((v) => !Number.isInteger(v)) || [...vals].sort((a, b) => a - b).some((v, i) => v !== i)) return { error: `Use each number from 0 to ${n * n - 1} exactly once.` };
  return { input: raw };
}

const time: Spec = {
  step: (g, _r, _c, x, y) => g[x][y],
  start: (g) => g[0][0],
  say: (g, _r, _c, x, y) => `elevation ${g[x][y]}`,
  word: "time",
  range: (g) => [Math.max(g[0][0], g[g.length - 1][g.length - 1]), g.length * g.length - 1],
  why: "A route can be swum once the water covers its highest cell, so a route's time is its highest elevation, and going further never lowers it. That's the one property Dijkstra's algorithm needs, with \"highest so far\" in place of \"distance so far\".",
};

const search: Approach<Input> = {
  id: "search",
  name: "Binary search the time, flood to check",
  code: `function swimInWater(grid)
    function canReach(t)  // cells ≤ t only
        seen ← grid-sized table, all false
        seen[0][0] ← true
        stack ← [(0, 0)]
        while stack not empty
            (r, c) ← stack.pop()
            if (r, c) is the bottom-right cell
                return true
            for each neighbour (x, y) of (r, c)
                cell ← grid[x][y]
                if cell ≤ t and not seen[x][y]
                    seen[x][y] ← true
                    stack.push((x, y))
        return false
    lo ← max(start, end); hi ← n × n − 1
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if canReach(mid)
            hi ← mid  // mid works; try lower
        else
            lo ← mid + 1
    return lo
`,
  run: makeSearch(time),
};

const dijkstra: Approach<Input> = {
  id: "dijkstra",
  name: "Lowest cell first, from a min-heap (Dijkstra)",
  code: `function swimInWater(grid)
    best ← grid-sized table, all ∞
    best[0][0] ← grid[0][0]
    heap ← min-heap of [(best[0][0], 0, 0)]
    while heap not empty
        (e, r, c) ← heap.popMin()
        if (r, c) is the bottom-right cell
            return e
        if e > best[r][c]
            continue  // an old entry
        for each neighbour (x, y) of (r, c)
            cell ← grid[x][y]
            cost ← max(e, cell)  // highest so far
            if cost < best[x][y]
                best[x][y] ← cost
                heap.push((cost, x, y))
`,
  run: makeDijkstra(time),
};

export const approaches = { search, dijkstra };

/** An n × n grid numbered in a snake, so the cheapest route winds through every row. */
export const growth = measureGrowth(
  [{ approach: search, slot: 1 }, { approach: dijkstra, slot: 2 }],
  (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + (r % 2 ? n - 1 - c : c)).join(" ")).join(", ") }),
  [2, 4, 8, 16, 32],
);
