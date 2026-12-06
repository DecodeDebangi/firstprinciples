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

export type Input = { values: number[]; k: number };
export const example: Input = { values: [3, 8, 1, 6, 4, 9], k: 2 };
export const fields: InputField[] = [
  { key: "values", label: "list values", kind: "numbers" },
  { key: "k", label: "k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.values.length;
  if (!n) return { error: "Give the list at least one node." };
  if (n > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > n) return { error: `k must be between 1 and ${n}.` };
  return { input: raw };
}

const withVals = (nodes: LN[], vals: number[]): LN[] => nodes.map((x, i) => ({ ...x, val: vals[i] }));

function swapStep(t: Parameters<Approach<Input>["run"]>[1], nodes: LN[], vals: number[], a: number, b: number, line: number, endLine: number, cost: string) {
  t.step({ title: "Found both", line, array: [], lists: [row(withVals(nodes, vals), { first: nodes[a].id, second: nodes[b].id }, { [nodes[a].id]: "active", [nodes[b].id]: "active" })], vars: { first: vals[a], second: vals[b] }, message: `first is ${vals[a]}, second is ${vals[b]}. Swap their values.` });
  const out = [...vals];
  [out[a], out[b]] = [out[b], out[a]];
  t.step({ title: "Answer", line: endLine, array: [], lists: [row(withVals(nodes, out), {}, { [nodes[a].id]: "found", [nodes[b].id]: "found" })], vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. ${cost}` });
}

const twoPass: Approach<Input> = {
  id: "count",
  name: "Count, then walk to both",
  code: `function swapNodes(head, k)
    n ← length of the list  // one walk
    first ← the k-th node from the head
    second ← the (n - k + 1)-th node from the head
    swap first.val and second.val
    return head
`,
  run({ values, k }, t) {
    const nodes = mk(values), n = nodes.length;
    for (let i = 0; i < n; i++) t.op();
    t.step({ title: "Count", line: 2, array: [], lists: [row(nodes, {}, Object.fromEntries(nodes.map((x) => [x.id, "visited" as Tone])))], vars: { n }, message: `${n} nodes. The ${k}th from the end is the ${n - k + 1}th from the head.` });
    t.op(k); t.op(n - k + 1);
    swapStep(t, nodes, values, k - 1, n - k, 4, 6, "A full walk to count, then up to two more: about 2n steps.");
  },
};

const lag: Approach<Input> = {
  id: "lag",
  name: "One walk with a lagging pointer",
  code: `function swapNodes(head, k)
    fast ← head
    repeat k - 1 times
        fast ← fast.next
    first ← fast, second ← head
    while fast.next ≠ none
        fast ← fast.next, second ← second.next
    swap first.val and second.val
    return head
`,
  run({ values, k }, t) {
    const nodes = mk(values), n = nodes.length;
    let f = 0, s = 0, asked = 0;
    for (let i = 0; i < k - 1; i++) { t.op(); f++; }
    t.step({ title: `First: ${values[f]}`, line: 5, array: [], lists: [row(nodes, { first: nodes[f].id, fast: nodes[f].id, second: nodes[0].id }, { [nodes[f].id]: "active" })], vars: { gap: k - 1 }, message: `After ${k - 1} steps, fast is on the ${k}th node, ${values[f]}: that's first. Start second at the head, ${k - 1} behind fast.` });
    while (f < n - 1) {
      t.op();
      f++; s++;
      let ask: Ask = {};
      const last = f === n - 1;
      if (asked < 2) { asked++; const opts = ["Yes: fast is on the last node", "No: keep going"], order = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `fast moves to ${values[f]}, second to ${values[s]}. Is second the ${k}th from the end now?`, options: order, answer: order.indexOf(opts[last ? 0 : 1]) } }; }
      t.step({ ...ask, title: `Move to ${values[f]}`, line: 7, array: [], lists: [row(nodes, { first: nodes[k - 1].id, fast: nodes[f].id, second: nodes[s].id }, { [nodes[k - 1].id]: "settled", [nodes[s].id]: "compare" })], vars: { gap: k - 1 },
        message: last ? `fast is on the last node, and second stays ${k - 1} behind: second is the ${k}th from the end, ${values[s]}.` : `Both move one: fast to ${values[f]}, second to ${values[s]}.` });
    }
    if (n === 1 || k === n) t.step({ title: "Already there", line: 6, array: [], lists: [row(nodes, { first: nodes[k - 1].id, second: nodes[s].id })], vars: {}, message: `fast is already on the last node, so second stays at the head.` });
    swapStep(t, nodes, values, k - 1, s, 8, 9, "One walk: n steps, O(1) space.");
  },
};

export const approaches = { count: twoPass, lag };

export const growth = measureGrowth(
  [{ approach: twoPass, slot: 1 }, { approach: lag, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i), k: 2 }),
  [8, 16, 32, 64],
);
