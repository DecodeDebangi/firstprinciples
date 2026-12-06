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
export const example: Input = { values: [5, 2, 6, 3, 9, 1, 7, 0] };
export const fields: InputField[] = [{ key: "values", label: "list values", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.values.length) return { error: "Give the list at least one node." };
  if (raw.values.length > 10) return { error: "Keep the list to at most 10 nodes so it fits." };
  return { input: raw };
}

/** Group boundaries: sizes 1, 2, 3, … with the last one cut short. */
function groups(n: number) {
  const out: [number, number][] = [];
  for (let s = 0, g = 1; s < n; s += g, g++) out.push([s, Math.min(n, s + g)]);
  return out;
}

const viaArray: Approach<Input> = {
  id: "array",
  name: "Reverse even groups in an array",
  code: `function reverseEvenLengthGroups(head)
    vals ← the list's values
    start ← 0, size ← 1
    while start < n
        len ← min(size, n - start)
        if len is even
            reverse vals[start..start + len - 1]
        start += len, size += 1
    write vals back into the nodes
    return head
`,
  run({ values }, t) {
    const vals = [...values], n = vals.length;
    t.op(n);
    t.step({ title: "Copy", line: 2, array: [...vals], vars: {}, message: "Copy the values. Groups have sizes 1, 2, 3, … (the last may be cut short); reverse each group whose actual length is even." });
    for (const [s, e] of groups(n)) {
      const len = e - s, even = len % 2 === 0;
      t.op(even ? len : 1);
      if (even) vals.splice(s, len, ...vals.slice(s, e).reverse());
      t.step({ title: `Group of ${len}`, line: even ? 7 : 6, array: [...vals], range: [s, e - 1], tones: Object.fromEntries(Array.from({ length: len }, (_, j) => [s + j, (even ? "found" : "compare") as Tone])), vars: { start: s, len }, message: even ? `Length ${len} is even: reverse it to [${vals.slice(s, e).join(", ")}].` : `Length ${len} is odd: leave it.` });
    }
    t.op(n);
    t.step({ title: "Answer", line: 10, array: [...vals], vars: { answer: JSON.stringify(vals) }, done: "found", message: `[${vals.join(", ")}]. O(n) time, O(n) extra space for the copy.` });
  },
};

const inPlace: Approach<Input> = {
  id: "relink",
  name: "Relink even groups in place",
  code: `function reverseEvenLengthGroups(head)
    prev ← head, size ← 2  // group 1 never flips
    while prev.next ≠ none
        len ← nodes after prev, up to size
        if len is even
            reverse those len nodes
            reconnect: prev → new first,
                new last → the node after
            prev ← the group's new last node
        else
            prev ← walk len nodes forward
        size += 1
    return head
`,
  run({ values }, t) {
    let order = mk(values);
    const n = order.length, gs = groups(n);
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], lists: [row(order, { prev: order[0].id }, { [order[0].id]: "settled" })], vars: {}, message: "The first group is one node and never flips, so start with prev on the head. For each later group, count its real length (the last one may be short) and reverse it only if that length is even." });
    for (const [s, e] of gs.slice(1)) {
      const len = e - s, even = len % 2 === 0, size = s === 0 ? 1 : gs.findIndex(([a]) => a === s) + 1;
      t.op(len);
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = ["Reverse it", "Leave it"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Group ${size} should hold ${size} nodes; ${len} remain${len === 1 ? "s" : ""} for it. What happens?`, options: o2, answer: o2.indexOf(opts[even ? 0 : 1]) } }; }
      if (even) { t.op(len); order = [...order.slice(0, s), ...order.slice(s, e).reverse(), ...order.slice(e)]; }
      const tones: Record<string, Tone> = {};
      order.forEach((x, i) => { if (i < s) tones[x.id] = "settled"; else if (i < e) tones[x.id] = even ? "found" : "compare"; });
      t.step({ ...ask, title: `Group ${size}: ${len}`, line: even ? 9 : 11, array: [], lists: [row(order, { prev: order[e - 1].id }, tones)], vars: { size, len },
        message: even ? `${len} nodes: even, so reverse them and reconnect: [${order.slice(s, e).map((x) => x.val).join(", ")}].${len < size ? ` (Short last group, but its length is what counts.)` : ""}` : `${len} node${len === 1 ? "" : "s"}: odd, so walk past ${len === 1 ? "it" : "them"} unchanged.${len < size ? " (A short last group.)" : ""}` });
    }
    const vals = order.map((x) => x.val as number);
    t.step({ title: "Answer", line: 13, array: [], lists: [row(order, { head: order[0].id }, Object.fromEntries(order.map((x) => [x.id, "settled" as Tone])))], vars: { answer: JSON.stringify(vals) }, done: "found", message: `[${vals.join(", ")}]. Every node is counted and relinked a constant number of times: O(n) time, O(1) space.` });
  },
};

export const approaches = { array: viaArray, relink: inPlace };

export const growth = measureGrowth(
  [{ approach: viaArray, slot: 1 }, { approach: inPlace, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64],
);
