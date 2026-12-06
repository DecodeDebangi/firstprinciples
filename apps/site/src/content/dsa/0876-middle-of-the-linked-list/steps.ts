import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

type LN = { id: string; val: number | string; kind?: "null" | "dummy" };
const NONE: LN = { id: "end", val: "none", kind: "null" };
const mk = (values: number[]): LN[] => values.map((v, i) => ({ id: `n${i}`, val: v }));
/** One list row in next order, ending in none. Pointers and tones are keyed by node id. */
function row(nodes: LN[], pointers: Record<string, string | null> = {}, tones: Record<string, Tone> = {}, label?: string): ListRow {
  const all = [...nodes, NONE];
  return { label, nodes: all, arrows: all.slice(1).map(() => "right" as const), pointers, tones };
}
type Ask = { ask?: { q: string; options: string[]; answer: number } };

export type Input = { values: number[] };
export const example: Input = { values: [4, 7, 1, 8, 2, 6] };
export const fields: InputField[] = [{ key: "values", label: "list values", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.values.length) return { error: "Give the list at least one node." };
  if (raw.values.length > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  return { input: raw };
}

const fromHere = (nodes: LN[], m: number) => JSON.stringify(nodes.slice(m).map((x) => x.val));

const count: Approach<Input> = {
  id: "count",
  name: "Count, then walk half",
  code: `function middleNode(head)
    n ← 0, curr ← head
    while curr ≠ none
        n += 1, curr ← curr.next
    curr ← head
    repeat floor(n / 2) times
        curr ← curr.next
    return curr
`,
  run({ values }, t) {
    const nodes = mk(values), n = nodes.length;
    t.step({ title: "Start", line: 2, array: [], lists: [row(nodes, { curr: nodes[0].id })], vars: {}, message: "A list doesn't know its length. Walk it once to count, then walk again to the middle." });
    for (let i = 0; i < n; i++) t.op();
    t.step({ title: "Count", line: 4, array: [], lists: [row(nodes, { curr: null }, Object.fromEntries(nodes.map((x) => [x.id, "visited" as Tone])))], vars: { n }, message: `Counted ${n} nodes. The middle is ${Math.floor(n / 2)} steps from the head${n % 2 ? "" : " (the second of the two middles)"}.` });
    let c = 0;
    for (let k = 0; k < Math.floor(n / 2); k++) {
      t.op();
      c++;
      t.step({ title: `Step ${k + 1}`, line: 7, array: [], lists: [row(nodes, { curr: nodes[c].id }, { [nodes[c].id]: "active" })], vars: { n, steps: k + 1 }, message: `Step ${k + 1} of ${Math.floor(n / 2)}: curr is at ${nodes[c].val}.` });
    }
    t.step({ title: "Answer", line: 8, array: [], lists: [row(nodes, { middle: nodes[c].id }, Object.fromEntries(nodes.slice(c).map((x) => [x.id, "found" as Tone])))], vars: { answer: fromHere(nodes, c) }, done: "found", message: `Return the node ${nodes[c].val}. Two walks: about 1.5n steps.` });
  },
};

const fastSlow: Approach<Input> = {
  id: "fast",
  name: "Slow and fast pointers",
  code: `function middleNode(head)
    slow ← head, fast ← head
    while fast ≠ none and fast.next ≠ none
        slow ← slow.next
        fast ← fast.next.next
    return slow
`,
  run({ values }, t) {
    const nodes = mk(values), n = nodes.length;
    let s = 0, f = 0, asked = 0;
    const id = (i: number) => (i < n ? nodes[i].id : NONE.id);
    t.step({ title: "Start", line: 2, array: [], lists: [row(nodes, { slow: id(0), fast: id(0) })], vars: {}, message: "Move fast two nodes for every one slow moves. When fast runs off the end, slow has covered half the distance: the middle." });
    while (f < n && f + 1 < n) {
      t.op();
      const opts = [nodes[s + 1].val, s + 2 < n ? nodes[s + 2].val : "none"].map(String);
      let ask: Ask = {};
      if (asked < 2 && opts[0] !== opts[1]) { asked++; const order = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `slow is at ${nodes[s].val}, fast at ${nodes[f].val}. Where is slow after this round?`, options: order, answer: order.indexOf(opts[0]) } }; }
      s++; f += 2;
      t.step({ ...ask, title: `Round ${s}`, line: 5, array: [], lists: [row(nodes, { slow: id(s), fast: id(f) }, { [nodes[s].id]: "active", ...(f < n ? { [nodes[f].id]: "compare" } : {}) })], vars: { slow: String(nodes[s].val), fast: f < n ? String(nodes[f].val) : "none" },
        message: f >= n ? `fast ran past the end. slow sits at ${nodes[s].val}.` : f + 1 >= n ? `fast is on the last node, so it can't take two more steps. slow sits at ${nodes[s].val}.` : `slow moves one to ${nodes[s].val}, fast two to ${nodes[f].val}.` });
    }
    t.step({ title: "Answer", line: 6, array: [], lists: [row(nodes, { middle: nodes[s].id }, Object.fromEntries(nodes.slice(s).map((x) => [x.id, "found" as Tone])))], vars: { answer: fromHere(nodes, s) }, done: "found", message: `Return the node ${nodes[s].val}. One walk: fast covers the list once, about n steps.` });
  },
};

export const approaches = { count, fast: fastSlow };

export const growth = measureGrowth(
  [{ approach: count, slot: 1 }, { approach: fastSlow, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64],
);
