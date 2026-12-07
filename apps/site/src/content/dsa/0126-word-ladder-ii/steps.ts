import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** words: space-separated. */
export type Input = { begin: string; end: string; words: string };
export const example: Input = { begin: "cold", end: "warm", words: "cord card ward warm corm worm word" };
export const fields: InputField[] = [
  { key: "begin", label: "begin", kind: "text" },
  { key: "end", label: "end", kind: "text" },
  { key: "words", label: "word list", kind: "raw" },
];

const split = (s: string) => s.toLowerCase().split(/[\s,]+/).filter(Boolean);
const differ = (a: string, b: string) => [...a].filter((ch, i) => ch !== b[i]).length;

export function prepare(raw: Input): Prepared<Input> {
  const [b, e] = split(`${raw.begin} ${raw.end}`);
  const list = split(raw.words);
  if (!b || !e) return { error: "Enter a start and an end word." };
  if ([b, e, ...list].some((w) => !/^[a-z]+$/.test(w))) return { error: "Use only the letters a to z." };
  if ([e, ...list].some((w) => w.length !== b.length)) return { error: "Every word must have the same length as the start." };
  if (b.length < 2 || b.length > 5) return { error: "Use words of 2 to 5 letters." };
  if (new Set(list).size !== list.length) return { error: "A word is listed twice." };
  if (!list.length) return { error: "Add at least one word to the list." };
  if (new Set([b, ...list]).size > 9) return { error: "Use at most 9 words in all, counting the start, so the graph fits." };
  if (b === e) return { error: "Start and end must differ." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const out = (ps: string[][]) => JSON.stringify([...ps].sort((a, b) => a.join().localeCompare(b.join())));

function setup(input: Input) {
  const [begin, end] = split(`${input.begin} ${input.end}`);
  const words = split(input.words);
  const all = [...new Set([begin, ...words])];
  const edges: { a: string; b: string }[] = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (differ(all[i], all[j]) === 1) edges.push({ a: all[i], b: all[j] });
  const level = new Map<string, number>([[begin, 0]]);
  const q = [begin];
  while (q.length) { const w = q.shift()!; for (const e of edges) { const x = e.a === w ? e.b : e.b === w ? e.a : null; if (x && !level.has(x)) { level.set(x, level.get(w)! + 1); q.push(x); } } }
  const far = Math.max(...level.values()) + 1;
  const col = (w: string) => level.get(w) ?? far;
  const cols = Math.max(...all.map(col)) + 1;
  const pos: Record<string, { x: number; y: number }> = {};
  for (let c = 0; c < cols; c++) {
    const here = all.filter((w) => col(w) === c);
    here.forEach((w, i) => { pos[w] = { x: cols === 1 ? 0.5 : 0.08 + (0.84 * c) / (cols - 1), y: here.length === 1 ? 0.5 : 0.12 + (0.76 * i) / (here.length - 1) }; });
  }
  const nodes = all.map((w) => ({ id: w, label: w }));
  const ek = (a: string, b: string) => (edges.some((e) => e.a === a && e.b === b) ? `${a}>${b}` : `${b}>${a}`);
  const pathEdges = (p: string[], tn: Tone) => Object.fromEntries(p.slice(1).map((w, i) => [ek(p[i], w), tn]));
  const draw = (tones: Record<string, Tone>, notes: Record<string, string> = {}, edgeTones: Record<string, Tone> = {}): GraphData[] => [{ nodes, edges, pos, tones, notes, edgeTones }];
  const nbrs = (w: string) => edges.flatMap((e) => (e.a === w ? [e.b] : e.b === w ? [e.a] : []));
  return { begin, end, words, all, draw, pathEdges, nbrs };
}

function pathsGrid(ps: string[][], fresh = 0) {
  const rows = ps.length ? ps.map((p) => [p.join(" → ")]) : [["—"]];
  const tones: Record<string, Tone> = {};
  for (let i = ps.length - fresh; i < ps.length; i++) tones[`${i},0`] = "found";
  return { title: `shortest sequences (${ps.length})`, rows, tones };
}

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Try every path",
  code: `function findLadders(begin, end, wordList)
    best ← [], path ← [begin]
    function dfs(w)
        if best not empty and path longer than best
            return  // can't be shortest
        if w = end
            if path is shorter, best ← [] first
            best.push(copy(path))
            return
        for each unused x one letter from w
            path.push(x), dfs(x), path.pop()
    dfs(begin)
    return best
`,
  run(input, t) {
    const G = setup(input);
    const dict = new Set(G.words);
    let best: string[][] = [];
    const path = [G.begin];
    let asked = 0;
    const tones = (extra: Record<string, Tone> = {}) => ({ ...Object.fromEntries(G.all.map((w) => [w, (path.includes(w) ? "side-a" : "discard") as Tone])), ...extra });
    t.step({ title: "Start", line: 12, array: [], graphs: G.draw(tones({ [G.begin]: "found" })), grid: pathsGrid(best), stack: [`dfs(${G.begin})`], vars: { end: G.end }, message: `Lines join words one letter apart. Walk every path from ${G.begin} that doesn't revisit a word, keeping the shortest ones that reach ${G.end}.` });
    const go = (w: string) => {
      t.op();
      const stack = path.map((x) => `dfs(${x})`);
      if (best.length && path.length > best[0].length) {
        t.step({ title: `${w}: too long`, line: 5, array: [], graphs: G.draw(tones({ [w]: "miss" }), {}, G.pathEdges(path, "compare")), grid: pathsGrid(best), stack, vars: { length: path.length }, message: `This path already has ${path.length} words, more than the best (${best[0].length}): stop.` });
        return;
      }
      if (w === G.end) {
        if (best.length && path.length < best[0].length) best = [];
        best.push([...path]);
        t.step({ title: `Reach ${w}`, line: 8, array: [], graphs: G.draw(tones({ [w]: "found" }), {}, G.pathEdges(path, "found")), grid: pathsGrid(best, 1), stack, vars: { length: path.length }, key: true, message: `${path.join(" → ")} reaches ${G.end} in ${path.length} words. Keep it.` });
        return;
      }
      const next = G.nbrs(w).filter((x) => dict.has(x) && !path.includes(x));
      let ask: Ask = {};
      if (asked < 2 && path.length > 1 && next.length) { asked++; const other = G.all.find((x) => x !== w && !next.includes(x))!; const opts = [next[0], other], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `At ${w}. Which word can the path try next?`, options: o2, answer: o2.indexOf(next[0]) } }; }
      t.step({ ...ask, title: path.length > 1 ? `Go to ${w}` : `From ${w}`, line: 10, array: [], graphs: G.draw(tones({ [w]: "compare" }), {}, G.pathEdges(path, "compare")), grid: pathsGrid(best), stack, vars: { length: path.length },
        message: next.length ? `${path.join(" → ")}. Unused words one letter away: ${next.join(", ")}.` : `${path.join(" → ")}: no unused word is one letter away. Dead end.` });
      for (const x of next) { path.push(x); go(x); path.pop(); }
    };
    if (dict.has(G.end)) go(G.begin);
    t.step({ title: "Answer", line: 13, array: [], graphs: G.draw(tones()), grid: pathsGrid(best), stack: [], vars: { answer: out(best) }, done: best.length ? "found" : "notfound", message: `${best.length} shortest sequence${best.length === 1 ? "" : "s"}${dict.has(G.end) ? "" : ` (${G.end} isn't in the list)`}. But it walked long paths too: the number of paths can grow exponentially with the word count.` });
  },
};

const bfs: Approach<Input> = {
  id: "bfs",
  name: "Layers, then walk back",
  code: `function findLadders(begin, end, wordList)
    parents ← empty map  // word → words before it
    layer ← [begin], seen ← {begin}
    while layer not empty and end not in seen
        next ← empty set
        for each w in layer
            for each x in wordList one letter from w
                if x not in seen
                    next.add(x), parents[x].add(w)
        seen ← seen + next, layer ← next
    paths ← []
    function back(w, path)
        if w = begin
            paths.push(reverse(path))
            return
        for each p in parents[w]
            back(p, path + [p])
    if end in seen
        back(end, [end])
    return paths
`,
  run(input, t) {
    const G = setup(input);
    const dict = new Set(G.words);
    const parents = new Map<string, string[]>();
    const dist = new Map<string, number>([[G.begin, 0]]);
    const seen = new Set([G.begin]);
    let layer = [G.begin], d = 0, asked = 0;
    const notes = () => Object.fromEntries([...parents].map(([w, ps]) => [w, `← ${ps.join(", ")}`]));
    const tones = (extra: Record<string, Tone> = {}) => ({ ...Object.fromEntries(G.all.map((w) => [w, (seen.has(w) ? "settled" : "discard") as Tone])), ...extra });
    t.step({ title: "Layer 0", line: 3, array: [], graphs: G.draw(tones({ [G.begin]: "found" })), grid: pathsGrid([]), vars: { layer: 0 }, message: `Search outwards from ${G.begin}, one layer (one change) at a time. For every word reached, remember all the words in the layer before that lead to it.` });
    while (layer.length && !seen.has(G.end)) {
      const next = new Set<string>();
      for (const w of layer) for (const x of G.nbrs(w)) { t.op(); if (dict.has(x) && !seen.has(x)) { next.add(x); parents.set(x, [...(parents.get(x) ?? []), w]); } }
      d++;
      let ask: Ask = {};
      const nx = [...next];
      if (asked < 2 && nx.some((x) => parents.get(x)!.length > 1)) { asked++; const x = nx.find((y) => parents.get(y)!.length > 1)!; const right = `${parents.get(x)!.length}`, wrong = "1"; const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `How many words in layer ${d - 1} lead to ${x}?`, options: o2, answer: o2.indexOf(right) } }; }
      for (const x of nx) { seen.add(x); dist.set(x, d); }
      layer = nx;
      t.step({ ...ask, title: `Layer ${d}`, line: 10, array: [], graphs: G.draw(tones(Object.fromEntries(nx.map((x) => [x, "found" as Tone]))), notes()), grid: pathsGrid([]), vars: { layer: d },
        message: nx.length ? `Layer ${d}: ${nx.map((x) => `${x} (from ${parents.get(x)!.join(" and ")})`).join(", ")}.${seen.has(G.end) ? ` ${G.end} is reached, so stop: every shortest sequence has ${d} changes.` : ""}` : `No new words: ${G.end} can't be reached.` });
    }
    const paths: string[][] = [];
    if (seen.has(G.end)) {
      const back = (w: string, path: string[]) => {
        t.op();
        if (w === G.begin) {
          const p = [...path].reverse(); paths.push(p);
          t.step({ title: `Path ${paths.length}`, line: 14, array: [], graphs: G.draw(tones(), notes(), G.pathEdges(p, "found")), grid: pathsGrid(paths, 1), stack: path.map((x) => `back(${x})`), vars: { paths: paths.length }, key: true, message: `Back at ${G.begin}: ${p.join(" → ")}.` });
          return;
        }
        for (const p of parents.get(w)!) back(p, [...path, p]);
      };
      t.step({ title: "Walk back", line: 19, array: [], graphs: G.draw(tones({ [G.end]: "found" }), notes()), grid: pathsGrid([]), stack: [`back(${G.end})`], vars: {}, message: `From ${G.end}, follow every remembered parent back to ${G.begin}. Every such walk is a shortest sequence, and no other path is ever looked at.` });
      back(G.end, [G.end]);
    }
    t.step({ title: "Answer", line: 20, array: [], graphs: G.draw(tones(), notes()), grid: pathsGrid(paths), stack: [], vars: { answer: out(paths) }, done: paths.length ? "found" : "notfound", message: `${paths.length} shortest sequence${paths.length === 1 ? "" : "s"}. The search touches each word and pair of neighbours once, O(n² · L) here; walking back costs only as much as the answer.` });
  },
};

export const approaches = { dfs, bfs };

export const growth = measureGrowth(
  [{ approach: dfs, slot: 1 }, { approach: bfs, slot: 2 }],
  (n) => { const ws: string[] = []; for (let i = 0; i < n; i++) ws.push(String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26))); return { begin: "aa", end: ws[n - 1], words: ws.slice(1).join(" ") }; },
  [4, 6, 8, 10],
);
