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
export const example: Input = { values: [1, 1, 2, 3, 3, 3, 5] };
export const fields: InputField[] = [{ key: "values", label: "list values (sorted)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.values.length > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  if (raw.values.some((x, i) => i > 0 && raw.values[i - 1] > x)) return { error: "The list must be sorted, smallest first." };
  return { input: raw };
}

const rebuild: Approach<Input> = {
  id: "rebuild",
  name: "Collect distinct values, build a new list",
  code: `function deleteDuplicates(head)
    seen ← empty set, order ← []
    for each node in the list
        if node.val not in seen
            seen.add(node.val), order.push(node.val)
    dummy ← new node, tail ← dummy
    for each v in order
        tail.next ← new node(v), tail ← tail.next
    return dummy.next
`,
  run({ values }, t) {
    const nodes = mk(values), seen = new Set<number>(), order: number[] = [];
    t.step({ title: "Start", line: 2, array: [], lists: [row(nodes)], vars: {}, message: "Walk the list and remember each value the first time it shows up. Then build a fresh list from those values." });
    nodes.forEach((nd, i) => {
      t.op();
      const fresh = !seen.has(values[i]);
      if (fresh) { seen.add(values[i]); order.push(values[i]); }
      t.step({ title: `Visit ${values[i]}`, line: fresh ? 5 : 4, array: [], lists: [row(nodes, { node: nd.id }, { [nd.id]: fresh ? "active" : "discard" })], map: { title: "seen", entries: order.map((v) => [String(v), "kept"] as [string, string]), highlight: String(values[i]) }, vars: { order: JSON.stringify(order) },
        message: fresh ? `${values[i]} is new: keep it.` : `${values[i]} was already seen: skip it.` });
    });
    const built = order.map((v, i) => ({ id: `b${i}`, val: v }));
    t.op(order.length);
    t.step({ title: "Build", line: 9, array: [], lists: [row(built, { head: built[0]?.id ?? null }, Object.fromEntries(built.map((b) => [b.id, "settled" as Tone])), "new list")], vars: { answer: JSON.stringify(order) }, done: "found",
      message: `[${order.join(", ")}]. O(n) time, but O(n) extra space for the set and the copy.` });
  },
};

const skip: Approach<Input> = {
  id: "skip",
  name: "Skip equal neighbours in place",
  code: `function deleteDuplicates(head)
    curr ← head
    while curr ≠ none and curr.next ≠ none
        if curr.next.val = curr.val
            curr.next ← curr.next.next  // unlink
        else
            curr ← curr.next
    return head
`,
  run({ values }, t) {
    let nodes = mk(values);
    let c = 0, asked = 0;
    const removed: LN[] = [];
    t.step({ title: "Start", line: 2, array: [], lists: [row(nodes, { curr: nodes[0]?.id ?? null })], vars: {}, message: "The list is sorted, so copies sit side by side. Compare each node with the next: if they match, unlink the next one and stay put." });
    while (c < nodes.length - 1) {
      t.op();
      const a = nodes[c], b = nodes[c + 1];
      const same = a.val === b.val;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `curr is ${a.val}, next is ${b.val}. What happens?`, options: ["Unlink next, stay at curr", "Move curr forward"], answer: same ? 0 : 1 } }; }
      if (same) {
        const r = { ...row(nodes, { curr: a.id }, { [a.id]: "active", [b.id]: "miss" }), skips: [{ from: a.id, to: (nodes[c + 2] ?? NONE).id }] };
        r.arrows = r.arrows.map((x, i) => (i === c ? null : x));
        t.step({ ...ask, title: `Unlink ${b.val}`, line: 5, array: [], lists: [r], vars: { curr: String(a.val) }, message: `Next is another ${b.val}: point curr.next past it, to ${nodes[c + 2] ? nodes[c + 2].val : "none"}. Stay at curr in case more copies follow.` });
        removed.push(b);
        nodes = nodes.filter((x) => x !== b);
      } else {
        t.step({ ...ask, title: `Move past ${a.val}`, line: 7, array: [], lists: [row(nodes, { curr: b.id }, { [a.id]: "settled", [b.id]: "active" })], vars: { curr: String(b.val) }, message: `${b.val} differs from ${a.val}: ${a.val} is final. Move curr to ${b.val}.` });
        c++;
      }
    }
    const vals = nodes.map((x) => x.val as number);
    t.step({ title: "Answer", line: 8, array: [], lists: [row(nodes, { head: nodes[0]?.id ?? null }, Object.fromEntries(nodes.map((x) => [x.id, "settled" as Tone]))), ...(removed.length ? [{ label: "unlinked", nodes: removed, arrows: removed.slice(1).map(() => null), tones: Object.fromEntries(removed.map((x) => [x.id, "discard" as Tone])), compact: true }] : [])], vars: { answer: JSON.stringify(vals) }, done: "found",
      message: `[${vals.join(", ")}]. One pass, no extra space: O(n) time, O(1) space.` });
  },
};

export const approaches = { rebuild, skip };

export const growth = measureGrowth(
  [{ approach: rebuild, slot: 1 }, { approach: skip, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => Math.floor(i / 2)) }),
  [8, 16, 32, 64],
);
