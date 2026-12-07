import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "bananas" };
export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!/^[a-zA-Z0-9]{1,14}$/.test(raw.s)) return { error: "Use 1 to 14 letters or digits." };
  return { input: raw };
}
const countOf = (s: string, t: { op: () => void }) => { const c = new Map<string, number>(); for (const x of s) { t.op(); c.set(x, (c.get(x) ?? 0) + 1); } return c; };
const countPanel = (c: Map<string, number>, hl?: string) => ({ title: "count", entries: [...c].map(([w, n]) => [w, String(n)] as [string, string]), highlight: hl });

const sortAll: Approach<Input> = {
  id: "sort", name: "Sort every character by its count",
  code: `function frequencySort(s)
    count ← how often each character appears
    sort the characters of s by count, high first
        (equal characters kept together)
    return them joined
`,
  run({ s }, t) {
    const c = countOf(s, t);
    if (t.record) t.step({ line: 2, array: [...s], map: countPanel(c), vars: {}, message: "Count each character, then sort all of s's characters by their counts, highest first, keeping equal characters together." });
    const sorted = [...s].sort((a, b) => { t.op(); return c.get(b)! - c.get(a)! || (a < b ? -1 : a > b ? 1 : 0); });
    if (t.record) t.step({ line: 5, array: sorted, map: countPanel(c), vars: { out: sorted.join("") }, done: "found", message: `"${sorted.join("")}". Sorting all n characters costs O(n log n), though there are only ${c.size} different ones to order.` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Count, then a heap of the different characters",
  code: `function frequencySort(s)
    count ← how often each character appears
    heap ← max-heap of (count[c], c) for each c
    out ← ""
    while heap not empty
        (n, c) ← pop heap
        out ← out + c written n times
    return out
`,
  run({ s }, t) {
    const c = countOf(s, t);
    type I = { id: string; val: string; ch: string; n: number };
    const H = new Heap<I>((p, q) => p.n > q.n || (p.n === q.n && p.ch < q.ch), () => t.op());
    H.heapify([...c].map(([ch, n]) => ({ id: `c${ch}`, val: `${ch} ${n}`, ch, n })));
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones }];
    let out = "", asked = 0;
    if (t.record) t.step({ line: 3, array: [...s], trees: view(), map: countPanel(c), vars: { out: '""' }, message: `Only the ${c.size} different characters need ordering, not all ${s.length}. Put one (count, character) item each into a max-heap, then pop them, most frequent first.` });
    while (H.size) {
      const top = H.peek()!;
      const ask = t.record && asked < 1 && H.size > 1 ? (asked++, { ask: { q: `Which character comes out of the heap next?`, options: [...new Set(H.items.map((i) => i.ch))].sort((a, b) => (a === top.ch ? -1 : b === top.ch ? 1 : 0)).slice(0, 3), answer: 0 } }) : {};
      const x = H.pop()!; out += x.ch.repeat(x.n); t.op(x.n);
      if (t.record) t.step({ title: `Pop "${x.ch}"`, ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 7, array: [...out], trees: view(), map: countPanel(c, x.ch), vars: { popped: `${x.ch} × ${x.n}`, out: `"${out}"` }, message: `Pop "${x.ch}" (${x.n} time${x.n === 1 ? "" : "s"}) and write it ${x.n} time${x.n === 1 ? "" : "s"}.` });
    }
    if (t.record) t.step({ line: 8, array: [...out], map: countPanel(c), vars: { out: `"${out}"` }, done: "found", message: `"${out}". Counting is O(n); the heap orders only the d different characters: O(n + d log d).` });
  },
};

export const approaches = { sort: sortAll, heap };
/** n characters from a 10-letter alphabet. */
export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ s: Array.from({ length: n }, (_, k) => "abcdefghij"[(k * 7 + (k >> 2)) % 10]).join("") }),
  [8, 16, 32, 64, 128, 256],
);
