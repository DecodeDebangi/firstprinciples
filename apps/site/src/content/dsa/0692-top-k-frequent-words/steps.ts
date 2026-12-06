import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { words: string; k: number };
export const example: Input = { words: "go, at, go, to, at, go, up, to, at, be", k: 2 };
export const fields: InputField[] = [{ key: "words", label: "words", kind: "text", max: 80 }, { key: "k", label: "k", kind: "number" }];
const parse = (s: string) => s.toLowerCase().split(/[\s,]+/).filter(Boolean);
export function prepare(raw: Input): Prepared<Input> {
  const w = parse(raw.words);
  if (!w.length || w.length > 14) return { error: "Give 1 to 14 words, separated by commas." };
  if (w.some((x) => !/^[a-z]{1,5}$/.test(x))) return { error: "Use words of 1 to 5 letters a to z." };
  const d = new Set(w).size;
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > d) return { error: `Use k from 1 to ${d}, the number of different words.` };
  return { input: { words: w.join(", "), k: raw.k } };
}
const countOf = (w: string[], t: { op: () => void }) => { const c = new Map<string, number>(); for (const x of w) { t.op(); c.set(x, (c.get(x) ?? 0) + 1); } return c; };
/** a ranks above b: more often, or as often and earlier in the alphabet. */
const above = (a: [string, number], b: [string, number]) => a[1] > b[1] || (a[1] === b[1] && a[0] < b[0]);
const list = (a: string[]) => `[${a.join(", ")}]`;
const countPanel = (c: Map<string, number>, hl?: string) => ({ title: "count", entries: [...c].map(([w, n]) => [w, String(n)] as [string, string]), highlight: hl });

const sortAll: Approach<Input> = {
  id: "sort", name: "Count, then sort every word",
  code: `function topKFrequent(words, k)
    count ← how often each word appears
    order ← the distinct words, most frequent first,
            ties in alphabetical order
    return the first k of order
`,
  run({ words, k }, t) {
    const w = parse(words), c = countOf(w, t);
    if (t.record) t.step({ line: 2, array: w, map: countPanel(c), vars: { k }, message: "Count each word, then sort all the different words: most frequent first, and alphabetically when the counts tie." });
    const order = [...c].sort((a, b) => { t.op(); return above(a, b) ? -1 : 1; }).map(([x]) => x);
    if (t.record) t.step({ line: 5, array: order, tones: Object.fromEntries(order.map((_, i) => [i, (i < k ? "found" : "discard") as Tone])), map: countPanel(c), vars: { out: list(order.slice(0, k)) }, done: "found",
      message: `Sorted: ${order.map((x) => `${x} (${c.get(x)})`).join(", ")}. The first ${k}: ${list(order.slice(0, k))}. Sorting all m different words costs O(m log m), though only k were wanted.` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Count, then keep the best k in a small heap",
  code: `function topKFrequent(words, k)
    count ← how often each word appears
    heap ← empty min-heap  // weakest kept on top
    for each distinct word w
        push (count[w], w) onto heap
        if size(heap) > k
            pop heap  // drop the weakest
    return heap's words, strongest first
// weaker: a smaller count, or the same count
//         and later in the alphabet
`,
  run({ words, k }, t) {
    const w = parse(words), c = countOf(w, t);
    type I = { id: string; val: string; w: string; n: number };
    const H = new Heap<I>((p, q) => above([q.w, q.n], [p.w, p.n]), () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones }];
    let asked = 0;
    if (t.record) t.step({ line: 3, array: [], trees: view(), map: countPanel(c), vars: { k }, message: `Keep only the ${k} strongest words seen so far, in a min-heap with the weakest of them on top. A new word joins; if that makes ${k + 1}, the weakest leaves. Each push or pop costs O(log k), not O(log m).` });
    for (const [x, n] of c) {
      const item = { id: `w${x}`, val: `${x} ${n}`, w: x, n };
      H.push(item);
      let dropped: I | undefined;
      const ask = t.record && asked < 2 && H.size > k ? (asked++, { ask: { q: `The heap now holds ${k + 1} words: one too many. Which one leaves?`, options: [...new Set([H.peek()!.w, x, ...H.items.map((i) => i.w)])].slice(0, 3), answer: 0 } }) : {};
      if (H.size > k) dropped = H.pop();
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: dropped ? 7 : 5, array: [], trees: view(H.items.some((i) => i.id === item.id) ? { [item.id]: "found" } : {}), map: countPanel(c, x), vars: { word: x, count: n, kept: list(H.items.map((i) => i.w)) },
        message: dropped ? `Push "${x}" (${n}). That's ${k + 1} words, so pop the weakest: "${dropped.w}" (${dropped.n})${dropped.w === x ? `, the word just added` : ""}.` : `Push "${x}" (${n}). Only ${H.size} kept so far, so nothing leaves.` });
    }
    const out: string[] = []; while (H.size) out.push(H.pop()!.w); out.reverse();
    if (t.record) t.step({ line: 8, array: out, trees: view(), map: countPanel(c), vars: { out: list(out) }, done: "found", message: `${list(out)}. Popping gives weakest first, so reverse. The heap never held more than ${k + 1} words: O(m log k) after counting.` });
  },
};

export const approaches = { sort: sortAll, heap };
const word = (j: number) => [0, 1, 2].map((d) => String.fromCharCode(97 + (Math.floor(j / 26 ** d) % 26))).join("");
/** m different words with different counts, k = 3. */
export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 3 }],
  (m) => ({ words: Array.from({ length: m }, (_, j) => word(j)).flatMap((x, j) => Array(1 + (j * 7) % 5).fill(x)).join(", "), k: 3 }),
  [8, 16, 32, 64, 128, 256],
);
