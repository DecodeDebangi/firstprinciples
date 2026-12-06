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

export type Input = { values: number[]; at: number };
export const example: Input = { values: [6, 2, 9, 4, 7], at: 1 };
export const fields: InputField[] = [
  { key: "values", label: "list values (all different)", kind: "numbers" },
  { key: "at", label: "index of the node to delete", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.values.length;
  if (n < 2) return { error: "Give at least two nodes." };
  if (n > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  if (new Set(raw.values).size !== n) return { error: "Values must all be different." };
  if (!Number.isInteger(raw.at) || raw.at < 0 || raw.at > n - 2) return { error: `The node can't be the last one: pick an index from 0 to ${n - 2}.` };
  return { input: raw };
}

const shift: Approach<Input> = {
  id: "shift",
  name: "Shift every later value back",
  code: `function deleteNode(node)
    while node.next.next ≠ none
        node.val ← node.next.val
        node ← node.next
    node.val ← node.next.val
    node.next ← none  // drop the last node
`,
  run({ values, at }, t) {
    const nodes = mk(values), vals = [...values], n = nodes.length;
    const view = (p: number, tones: Record<string, Tone> = {}) => row(nodes.map((x, i) => ({ ...x, val: vals[i] })), { node: nodes[p].id }, tones);
    t.step({ title: "Start", line: 2, array: [], lists: [view(at, { [nodes[at].id]: "miss" })], vars: {}, message: `Only the node to delete is given, not the head, so nothing before it can be changed. Move every later value one place back, then drop the last node.` });
    let p = at;
    while (p < n - 1) {
      t.op();
      vals[p] = vals[p + 1];
      t.step({ title: `Copy ${vals[p]}`, line: p < n - 2 ? 3 : 5, array: [], lists: [view(p, { [nodes[p].id]: "active", [nodes[p + 1].id]: "compare" })], vars: {}, message: `Copy ${vals[p]} back into this node.` });
      p++;
    }
    const kept = nodes.slice(0, n - 1).map((x, i) => ({ ...x, val: vals[i] }));
    t.step({ title: "Answer", line: 6, array: [], lists: [row(kept, {}, Object.fromEntries(kept.slice(at).map((x) => [x.id, "settled" as Tone])))], vars: { answer: JSON.stringify(kept.map((x) => x.val)) }, done: "found", message: `[${kept.map((x) => x.val).join(", ")}]. Every later node was touched: O(n).` });
  },
};

const copyNext: Approach<Input> = {
  id: "copy",
  name: "Become the next node",
  code: `function deleteNode(node)
    node.val ← node.next.val
    node.next ← node.next.next
`,
  run({ values, at }, t) {
    const nodes = mk(values);
    const tgt = nodes[at], nx = nodes[at + 1];
    t.step({ title: "Start", line: 1, array: [], lists: [row(nodes, { node: tgt.id }, { [tgt.id]: "miss" })], vars: {},
      message: `The ${tgt.val} can't be unlinked: that needs the node before it. But this node can take over the next node's value, and then the next node can be unlinked.` });
    t.op();
    const copied = nodes.map((x, i) => (i === at ? { ...x, val: nx.val } : x));
    t.step({ ask: { q: `You hold the ${tgt.val} node, not the one before it. First move?`, options: ["Walk back to the node before it", `Copy ${nx.val} into this node`], answer: 1 }, title: `Copy ${nx.val}`, line: 2, array: [], lists: [row(copied, { node: tgt.id }, { [tgt.id]: "active", [nx.id]: "compare" })], vars: {}, message: `Copy ${nx.val} into this node. Now ${nx.val} appears twice, and the second copy can go.` });
    t.op();
    const r = { ...row(copied, { node: tgt.id }, { [tgt.id]: "active", [nx.id]: "miss" }), skips: [{ from: tgt.id, to: (nodes[at + 2] ?? NONE).id }] };
    r.arrows = r.arrows.map((x, i) => (i === at ? null : x));
    t.step({ title: `Unlink ${nx.val}`, line: 3, array: [], lists: [r], vars: {}, message: `Point this node past the next one, to ${nodes[at + 2]?.val ?? "none"}.` });
    const kept = copied.filter((_, i) => i !== at + 1);
    t.step({ title: "Answer", line: 3, array: [], lists: [row(kept, {}, { [tgt.id]: "found" })], vars: { answer: JSON.stringify(kept.map((x) => x.val)) }, done: "found", message: `[${kept.map((x) => x.val).join(", ")}]. Two assignments: O(1).` });
  },
};

export const approaches = { shift, copy: copyNext };

export const growth = measureGrowth(
  [{ approach: shift, slot: 1 }, { approach: copyNext, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i), at: 0 }),
  [8, 16, 32, 64],
);
