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
export const example: Input = { values: [6, 3, 8, 2, 9, 4, 7], k: 3 };
export const fields: InputField[] = [
  { key: "values", label: "list values", kind: "numbers" },
  { key: "k", label: "group size k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.values.length;
  if (!n) return { error: "Give the list at least one node." };
  if (n > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > n) return { error: `k must be between 1 and ${n}.` };
  return { input: raw };
}

const DUMMY: LN = { id: "dummy", val: "dummy", kind: "dummy" };
/** Tones: done groups settled, the current group in one tone, the rest plain. */
function groupTones(order: LN[], done: number, from: number, to: number, tn: Tone): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  order.forEach((x, i) => { if (i < done) out[x.id] = "settled"; else if (i >= from && i < to) out[x.id] = tn; });
  return out;
}

const viaArray: Approach<Input> = {
  id: "array",
  name: "Reverse groups of values in an array",
  code: `function reverseKGroup(head, k)
    vals ← the list's values
    for start ← 0 to n - k, step k
        reverse vals[start..start + k - 1]
    write vals back into the nodes in order
    return head
`,
  run({ values, k }, t) {
    const n = values.length, vals = [...values];
    t.op(n);
    t.step({ title: "Copy", line: 2, array: [...vals], vars: { k }, message: `Copy the values into an array. Reverse each full block of ${k}; a shorter block at the end stays as it is.` });
    for (let s = 0; s + k <= n; s += k) {
      t.op(k);
      const before = vals.slice(s, s + k).join(", ");
      vals.splice(s, k, ...vals.slice(s, s + k).reverse());
      t.step({ title: `Block ${s / k + 1}`, line: 4, array: [...vals], range: [s, s + k - 1], tones: Object.fromEntries(Array.from({ length: k }, (_, j) => [s + j, "found" as Tone])), vars: { start: s }, message: `[${before}] becomes [${vals.slice(s, s + k).join(", ")}].` });
    }
    t.op(n);
    t.step({ title: "Answer", line: 6, array: [...vals], vars: { answer: JSON.stringify(vals) }, done: "found", message: `Write back: [${vals.join(", ")}]. O(n) time but O(n) extra space, and it swaps values rather than nodes.` });
  },
};

const inPlace: Approach<Input> = {
  id: "relink",
  name: "Reverse each group in place",
  code: `function reverseKGroup(head, k)
    dummy ← new node, dummy.next ← head
    groupPrev ← dummy
    while true
        kth ← k nodes after groupPrev
        if kth = none
            return dummy.next  // short group stays
        groupNext ← kth.next
        reverse the nodes from groupPrev.next to kth
        first ← groupPrev.next  // group's new end
        groupPrev.next ← kth, first.next ← groupNext
        groupPrev ← first
`,
  run({ values, k }, t) {
    let order = mk(values);
    const n = order.length;
    let gp = 0, asked = 0;
    const view = (tones: Record<string, Tone>, ptr: Record<string, string | null>) => row([DUMMY, ...order], ptr, tones);
    t.step({ title: "Start", line: 3, array: [], lists: [view({}, { groupPrev: "dummy" })], vars: { k }, message: `groupPrev sits just before the next group. Each round: check k nodes exist, reverse them, and hook the reversed group back between its neighbours.` });
    for (;;) {
      t.op(Math.min(k, n - gp));
      const full = gp + k <= n;
      let ask: Ask = {};
      if (asked < 2 && gp > 0) { asked++; const opts = ["Yes: reverse it", "No: leave the rest"], order2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${n - gp} node${n - gp === 1 ? "" : "s"} left after groupPrev. Is there a full group of ${k}?`, options: order2, answer: order2.indexOf(opts[full ? 0 : 1]) } }; }
      if (!full) {
        t.step({ ...ask, title: "Short group", line: 7, array: [], lists: [view(groupTones(order, gp, gp, n, "discard"), { groupPrev: gp ? order[gp - 1].id : "dummy" })], vars: { left: n - gp }, message: n - gp ? `Only ${n - gp} node${n - gp === 1 ? "" : "s"} left, fewer than ${k}: leave ${n - gp === 1 ? "it" : "them"} in order.` : "No nodes left." });
        break;
      }
      const grp = order.slice(gp, gp + k);
      t.step({ ...ask, title: `Group ${grp.map((x) => x.val).join(" ")}`, line: 8, array: [], lists: [view(groupTones(order, gp, gp, gp + k, "compare"), { groupPrev: gp ? order[gp - 1].id : "dummy", kth: grp[k - 1].id })], vars: { k }, message: `${k} nodes follow groupPrev: ${grp.map((x) => x.val).join(", ")}. kth is ${grp[k - 1].val}; remember its next, ${order[gp + k]?.val ?? "none"}.` });
      t.op(k);
      order = [...order.slice(0, gp), ...grp.reverse(), ...order.slice(gp + k)];
      t.step({ title: `Reversed`, line: 11, array: [], lists: [view(groupTones(order, gp, gp, gp + k, "found"), { groupPrev: gp ? order[gp - 1].id : "dummy", first: order[gp + k - 1].id })], vars: { k }, message: `Reverse the ${k} links inside the group and reconnect: ${gp ? order[gp - 1].val : "dummy"} → ${order[gp].val} … ${order[gp + k - 1].val} → ${order[gp + k]?.val ?? "none"}. The old first node, ${order[gp + k - 1].val}, is the new groupPrev.` });
      gp += k;
    }
    const vals = order.map((x) => x.val as number);
    t.step({ title: "Answer", line: 7, array: [], lists: [row(order, { head: order[0].id }, Object.fromEntries(order.map((x) => [x.id, "settled" as Tone])))], vars: { answer: JSON.stringify(vals) }, done: "found", message: `[${vals.join(", ")}]. Each node is counted and relinked a constant number of times: O(n) time, O(1) space.` });
  },
};

export const approaches = { array: viaArray, relink: inPlace };

export const growth = measureGrowth(
  [{ approach: viaArray, slot: 1 }, { approach: inPlace, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i), k: 3 }),
  [8, 16, 32, 64],
);
