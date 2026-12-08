import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { gridError, gridText, parseGrid } from "../../concepts/35-grids/steps";
import { tablePanel } from "../../concepts/44-dp-on-a-grid/steps";

export type Input = { grid: string };
export const example: Input = { grid: "-3 1 -4 / -6 -2 2 / 5 -8 -1" };
export const fields: InputField[] = [{ key: "grid", label: "rooms (rows split by /)", kind: "raw" }];

/** Calls the plain recursion makes on an m × n grid. */
export function callsFor(m: number, n: number) {
  const c = (r: number, k: number): number => (r === m - 1 && k === n - 1 ? 1 : 1 + (r + 1 < m ? c(r + 1, k) : 0) + (k + 1 < n ? c(r, k + 1) : 0));
  return c(0, 0);
}

export function prepare(raw: Input): Prepared<Input> {
  const g = parseGrid(raw.grid);
  const e = gridError(g, 4, 4);
  if (e) return { error: e };
  if (g.flat().some((v) => !Number.isInteger(v) || v < -20 || v > 20)) return { error: "Use whole numbers from -20 to 20." };
  const k = callsFor(g.length, g[0].length);
  if (k > 40) return { error: `The plain recursion would make ${k} calls on a ${g.length} × ${g[0].length} grid, too many to draw. Try 3 × 3 or smaller.` };
  return { input: { grid: gridText(g) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const opts = (right: number, others: number[], asked: number) => {
  const o = [`${right}`, ...others.map(String)].filter((x, k, a) => a.indexOf(x) === k).slice(0, 3);
  if (o.length < 2) o.push(`${right + 1}`);
  const options = asked % 2 ? o : [...o].reverse();
  return { options, answer: options.indexOf(`${right}`) };
};
const room = (v: number) => (v < 0 ? `costs ${-v}` : v > 0 ? `gives ${v}` : "does nothing");

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: what's needed from here?",
  code: `function calculateMinimumHP(dungeon)
    return need(0, 0)
function need(r, c)  // health needed at (r, c)
    if r = m - 1 and c = n - 1
        return max(1, 1 - dungeon[r][c])
    next ← ∞
    if r + 1 < m
        next ← min(next, need(r + 1, c))
    if c + 1 < n
        next ← min(next, need(r, c + 1))
    return max(1, next - dungeon[r][c])
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, r: number, c: number): number => {
      const id = tree.add(parent, `${r},${c}`);
      label.set(id, `need(${r}, ${c})`);
      const here = { [`${r},${c}`]: "active" as Tone };
      if (r === m - 1 && c === n - 1) {
        const v = Math.max(1, 1 - g[r][c]);
        tree.log({ id, kind: "solution", line: 5, title: `Last room: ${v}`, note: String(v), grid: tablePanel("rooms", g, here), vars: { r, c, returns: v },
          message: `The last room ${room(g[r][c])}, and the knight must leave it with at least 1 health. So entering it needs max(1, 1 − (${g[r][c]})) = ${v}.` });
        return v;
      }
      const key = `${r},${c}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `need(${r}, ${c})`, grid: tablePanel("rooms", g, here), vars: { r, c },
        message: `${again ? `need(${r}, ${c}) again, worked out from scratch. ` : ""}From (${r}, ${c}) the knight goes ${[r + 1 < m ? "down" : "", c + 1 < n ? "right" : ""].filter(Boolean).join(" or ")}. Find what each way needs on arrival.` });
      const parts: { dir: string; v: number }[] = [];
      if (r + 1 < m) parts.push({ dir: "down", v: go(id, r + 1, c) });
      if (c + 1 < n) parts.push({ dir: "right", v: go(id, r, c + 1) });
      const next = Math.min(...parts.map((p) => p.v)), v = Math.max(1, next - g[r][c]);
      let ask: Ask = {};
      if (asked < 2 && parts.length === 2) { asked++; ask = { ask: { q: `Going on needs ${parts.map((p) => `${p.v} (${p.dir})`).join(" or ")}, and room (${r}, ${c}) ${room(g[r][c])}. What health is needed on entering it?`, ...opts(v, [Math.max(1, Math.max(...parts.map((p) => p.v)) - g[r][c]), next + g[r][c]].filter((x) => x !== v && x > 0), asked) } }; }
      tree.log({ id, kind: "call", line: 11, title: `need(${r}, ${c}) = ${v}`, note: String(v), ...ask, grid: tablePanel("rooms", g, here), vars: { r, c, returns: v },
        message: `The cheaper way on needs ${next}. This room ${room(g[r][c])}, so arrive with ${next} − (${g[r][c]}) = ${next - g[r][c]}${next - g[r][c] < 1 ? `. But the knight needs at least 1 health to be alive: ${v}` : ""}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: tablePanel("rooms", g, {}), vars: { m, n },
        message: `The knight starts top-left and moves only right or down to the bottom-right. Negative rooms take health, positive rooms give it, and health must stay at least 1 the whole way. Work backwards: what must the health be on entering each room? Each node is a room r,c; the number under it is the health it needs.` },
      finish: () => ({ line: 2, title: `Answer ${ans}`, grid: tablePanel("rooms", g, {}), vars: { answer: ans }, done: "found",
        message: `The knight needs ${ans} health to start. That took ${tree.nodes.length} calls for ${m * n} rooms${repeats ? `; ${repeats} were repeats (red)` : ""}: the calls double with each step of the route.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table backwards from the last room",
  code: `function calculateMinimumHP(dungeon)
    dp ← m × n grid  // at(r, c) is ∞ outside it
    for r ← m - 1 down to 0
        for c ← n - 1 down to 0
            next ← min(at(r + 1, c), at(r, c + 1))
            if r = m - 1 and c = n - 1
                next ← 1  // leave with 1 or more
            dp[r][c] ← max(1, next - dungeon[r][c])
    return dp[0][0]
`,
  run({ grid }, t) {
    const g = parseGrid(grid), m = g.length, n = g[0].length;
    const dp: (number | string)[][] = g.map((row) => row.map(() => ""));
    const at = (r: number, c: number) => (r >= m || c >= n ? Infinity : (dp[r][c] as number));
    const done: Record<string, Tone> = {};
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: { rows: g, tones: {}, labels: true }, grid: tablePanel("dp: health needed on entering", dp), vars: { m, n },
      message: `dp[r][c] is the least health needed on entering room (r, c) to get through to the end. It depends on the rooms after it, so fill from the bottom-right corner backwards. Going forwards doesn't work: the best route so far depends on how much health it has left and how low it dipped, two numbers that can't be compared.` });
    for (let r = m - 1; r >= 0; r--) for (let c = n - 1; c >= 0; c--) {
      t.op();
      const last = r === m - 1 && c === n - 1;
      const down = at(r + 1, c), right = at(r, c + 1), next = last ? 1 : Math.min(down, right), v = Math.max(1, next - g[r][c]);
      let ask: Ask = {};
      if (asked < 2 && down !== Infinity && right !== Infinity) { asked++; ask = { ask: { q: `Room (${r}, ${c}) ${room(g[r][c])}. Below needs ${down}, right needs ${right}. What's dp[${r}][${c}]?`, ...opts(v, [Math.max(1, Math.max(down, right) - g[r][c]), next + g[r][c]].filter((x) => x !== v && x > 0), asked) } }; }
      dp[r][c] = v;
      const src: Record<string, Tone> = {};
      if (!last) { if (down === next) src[`${r + 1},${c}`] = "compare"; else src[`${r},${c + 1}`] = "compare"; }
      t.step({ ...ask, title: `dp[${r}][${c}] = ${v}`, line: 8, array: [], board: { rows: g, tones: { [`${r},${c}`]: "active" }, labels: true }, grid: tablePanel("dp: health needed on entering", dp, { ...done, ...src, [`${r},${c}`]: "found" }), vars: { r, c, next },
        message: last
          ? `The last room ${room(g[r][c])} and the knight must leave with at least 1: max(1, 1 − (${g[r][c]})) = ${v}.`
          : `${[down !== Infinity ? `Down needs ${down}` : "", right !== Infinity ? `right needs ${right}` : ""].filter(Boolean).join(", ")}: take ${next}. The room ${room(g[r][c])}: max(1, ${next} − (${g[r][c]})) = ${v}.` });
      done[`${r},${c}`] = "settled";
    }
    t.step({ title: `Answer ${dp[0][0]}`, line: 9, array: [], board: { rows: g, tones: { "0,0": "found" }, labels: true }, grid: tablePanel("dp: health needed on entering", dp, { ...done, "0,0": "found" }), vars: { answer: dp[0][0] }, done: "found",
      message: `The knight must start with ${dp[0][0]} health. One step per room: O(m · n) time and space (one row is enough, as each row only reads the row below).` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ grid: gridText(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r * 5 + c * 3) % 7) - 4))) }),
  [2, 3, 4, 5, 6],
);
