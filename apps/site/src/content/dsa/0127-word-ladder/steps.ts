import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** words: space-separated. */
export type Input = { begin: string; end: string; words: string };

export const example: Input = { begin: "cold", end: "warm", words: "cord card ward warm corm worm word" };

export const fields: InputField[] = [
  { key: "begin", label: "begin", kind: "text" },
  { key: "end", label: "end", kind: "text" },
  { key: "words", label: "word list", kind: "raw" },
];

export const splitWords = (s: string, upper = false) => (upper ? s.toUpperCase() : s.toLowerCase()).split(/[\s,]+/).filter(Boolean);

/** Shared with Minimum Genetic Mutation: the same search over strings one change apart. */
export type Spec = {
  alphabet: string;
  /** "word", "gene" */
  thing: string;
  /** What a step is called in the answer: "words" (counting the first) or "mutations". */
  unit: string;
  /** The answer for the start itself: 1 word, or 0 mutations. */
  first: number;
  /** The answer when the end can't be reached. */
  fail: number;
  /** Written in capitals (genes). */
  upper?: boolean;
};

export function makePrepare(spec: Spec, maxLen: number) {
  return (raw: Input): Prepared<Input> => {
    const [b, e] = splitWords(`${raw.begin} ${raw.end}`, spec.upper);
    const list = splitWords(raw.words, spec.upper);
    const all = [b, e, ...list];
    const ok = new RegExp(`^[${spec.alphabet}]+$`);
    if (!b || !e) return { error: `Enter a start and an end ${spec.thing}.` };
    if (all.some((w) => !ok.test(w))) return { error: `Use only the letters ${spec.alphabet.length > 6 ? "a to z" : spec.alphabet.split("").join(", ")}.` };
    if (all.some((w) => w.length !== b.length)) return { error: `Every ${spec.thing} must have the same length as the start.` };
    if (b.length < 2 || b.length > maxLen) return { error: `Use ${spec.thing}s of 2 to ${maxLen} letters.` };
    if (new Set(list).size !== list.length) return { error: `A ${spec.thing} is listed twice.` };
    if (!list.length) return { error: `Add at least one ${spec.thing} to the list.` };
    if (new Set([b, ...list]).size > 9) return { error: `Use at most 9 ${spec.thing}s in all, counting the start, so the graph fits.` };
    if (b === e) return { error: "Start and end must differ." };
    return { input: raw };
  };
}

const differ = (a: string, b: string) => [...a].filter((ch, i) => ch !== b[i]).length;

function setup(input: Input, upper = false) {
  const [begin, end] = splitWords(`${input.begin} ${input.end}`, upper);
  const words = splitWords(input.words, upper);
  const all = [...new Set([begin, ...words])];
  const edges: { a: string; b: string }[] = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (differ(all[i], all[j]) === 1) edges.push({ a: all[i], b: all[j] });
  // Columns by distance from the start (a plain BFS just for the layout); unreachable words go last.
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
  const draw = (tones: Record<string, Tone>, notes: Record<string, string>, edgeTones: Record<string, Tone> = {}, at?: string): GraphData[] =>
    [{ nodes, edges, pos, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: at } }];
  const ek = (a: string, b: string) => (edges.some((e) => e.a === a && e.b === b) ? `${a}>${b}` : `${b}>${a}`);
  return { begin, end, words, draw, ek };
}

export function makeRun(spec: Spec, generate: boolean): Approach<Input>["run"] {
  return (input, t) => {
    const G = setup(input, spec.upper);
    const dict = new Set(G.words);
    const steps = new Map<string, number>([[G.begin, spec.first]]);
    const queue: string[] = [G.begin];
    const popped = new Set<string>();
    const tree: Record<string, Tone> = {};
    const notes = () => Object.fromEntries([...steps].map(([w, s]) => [w, String(s)]));
    const tones = (extra: Record<string, Tone> = {}) => {
      const o: Record<string, Tone> = {};
      for (const w of [G.begin, ...G.words]) o[w] = popped.has(w) ? "settled" : steps.has(w) ? "side-b" : "discard";
      if (!steps.has(G.end) && dict.has(G.end)) o[G.end] = "side-a";
      return { ...o, ...extra };
    };
    const panel = () => ({ stack: [...queue].reverse().map((w) => `${w} · ${steps.get(w)}`), stackTitle: "Queue, front on top" });
    const L = generate ? { miss: 4, found: 10, push: 16, end: 17 } : { miss: 4, found: 10, push: 14, end: 15 };
    if (!dict.has(G.end)) {
      t.op();
      t.step({ title: "Not in the list", line: L.miss, array: [], graphs: G.draw(tones(), notes()), ...panel(), vars: { answer: spec.fail }, done: "notfound",
        message: `${G.end} isn't in the list, and every ${spec.thing} after the start must be. No sequence can end there: return ${spec.fail}.` });
      return;
    }
    t.step({ title: "Start the search", line: generate ? 6 : 5, array: [], graphs: G.draw(tones({ [G.begin]: "found" }), notes()), ...panel(), vars: {},
      message: `Lines join ${spec.thing}s that differ in exactly one letter: each is one allowed change. The shortest sequence is the fewest changes, so search breadth-first from ${G.begin}. The number under each ${spec.thing} is its count of ${spec.unit} so far.` });
    while (queue.length) {
      const w = queue.shift()!;
      const s = steps.get(w)!;
      t.op();
      popped.add(w);
      if (w === G.end) {
        let back = w;
        const path = [w];
        while (back !== G.begin) { back = [...steps].find(([x, k]) => k === steps.get(back)! - 1 && differ(x, back) === 1 && popped.has(x))![0]; path.unshift(back); }
        t.step({ title: `${G.end} reached`, line: L.found, array: [], graphs: G.draw(tones(Object.fromEntries(path.map((p) => [p, "found" as Tone]))), notes(), Object.fromEntries(path.slice(1).map((p, i) => [G.ek(path[i], p), "found" as Tone])), w), ...panel(), vars: { answer: s }, done: "found",
          message: `${G.end} comes out of the queue at ${s}: ${path.join(" → ")}. Breadth-first search takes every ${spec.thing} at ${s - 1} out of the queue before any at ${s}, so no shorter sequence exists. Return ${s}.` });
        return;
      }
      const fresh: string[] = [];
      let tried = 0;
      if (generate) {
        for (let i = 0; i < w.length; i++) for (const c of spec.alphabet) {
          t.op(); tried++;
          const x = w.slice(0, i) + c + w.slice(i + 1);
          if (dict.has(x) && !steps.has(x)) { steps.set(x, s + 1); queue.push(x); fresh.push(x); }
        }
      } else {
        for (const x of G.words) {
          t.op(w.length); tried++;
          if (!steps.has(x) && differ(w, x) === 1) { steps.set(x, s + 1); queue.push(x); fresh.push(x); }
        }
      }
      for (const x of fresh) tree[G.ek(w, x)] = "settled";
      const how = generate ? `Changing each of its ${w.length} letters to each of ${spec.alphabet.length} letters gives ${tried} candidates; checking each in the set` : `Comparing it with all ${tried} ${spec.thing}s in the list, letter by letter,`;
      t.step({ title: `Take ${w}`, ask: { q: `${w} comes out of the queue at ${s}. How many new ${spec.thing}s does it add?`, options: [String(fresh.length), String(fresh.length + 1)], answer: 0 },
        line: fresh.length ? L.push : L.push - 2, array: [], graphs: G.draw(tones({ [w]: "found", ...Object.fromEntries(fresh.map((x) => [x, "active" as Tone])) }), notes(), { ...tree, ...Object.fromEntries(fresh.map((x) => [G.ek(w, x), "found" as Tone])) }, w), ...panel(), vars: { [spec.thing]: w, at: s },
        message: `Take ${w} (${s}). ${how} ${fresh.length ? `finds new ones: ${fresh.join(", ")}, each at ${s + 1}.` : `finds nothing new.`}` });
    }
    t.step({ title: "Never reached", line: L.end, array: [], graphs: G.draw(tones({ [G.end]: "miss" }), notes(), tree), ...panel(), vars: { answer: spec.fail }, done: "notfound",
      message: `The queue is empty and ${G.end} was never reached: no chain of single changes leads there. Return ${spec.fail}.` });
  };
}

const spec: Spec = { alphabet: "abcdefghijklmnopqrstuvwxyz", thing: "word", unit: "words", first: 1, fail: 0 };

export const prepare = makePrepare(spec, 5);

const compare: Approach<Input> = {
  id: "compare",
  name: "Breadth-first, comparing against every word",
  code: `// differ(a, b): how many positions differ
function ladderLength(begin, end, words)
    if end not in words
        return 0
    queue ← queue of [(begin, 1)]
    seen ← set of [begin]
    while queue not empty
        (w, steps) ← queue.popFront()
        if w = end
            return steps
        for each x in words
            if x not in seen and differ(w, x) = 1
                seen.add(x)
                queue.push((x, steps + 1))
    return 0
`,
  run: makeRun(spec, false),
};

const letters: Approach<Input> = {
  id: "letters",
  name: "Breadth-first, changing one letter at a time",
  code: `function ladderLength(begin, end, words)
    dict ← set of words
    if end not in dict
        return 0
    queue ← queue of [(begin, 1)]
    seen ← set of [begin]
    while queue not empty
        (w, steps) ← queue.popFront()
        if w = end
            return steps
        for i ← 0 to length(w) - 1
            for each letter c from a to z
                x ← w with letter i changed to c
                if x in dict and x not in seen
                    seen.add(x)
                    queue.push((x, steps + 1))
    return 0
`,
  run: makeRun(spec, true),
};

export const approaches = { compare, letters };

/** n four-letter words in a chain, each one letter from the next. */
const chain = (n: number) => {
  const out = ["aaaa"];
  for (let i = 1; i <= n; i++) { const w = [...out[i - 1]]; const p = i % 4; w[p] = String.fromCharCode(((w[p].charCodeAt(0) - 97 + 1) % 26) + 97); out.push(w.join("")); }
  return out;
};
export const growth = measureGrowth(
  [{ approach: compare, slot: 1 }, { approach: letters, slot: 2 }],
  (n) => { const c = chain(n); return { begin: c[0], end: c[n], words: c.slice(1).join(" ") }; },
  [10, 20, 40, 60, 80],
);
