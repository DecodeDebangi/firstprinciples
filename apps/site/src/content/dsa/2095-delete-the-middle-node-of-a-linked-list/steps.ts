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
export const example: Input = { values: [5, 3, 9, 1, 6, 2, 8] };
export const fields: InputField[] = [{ key: "values", label: "list values", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.values.length) return { error: "Give the list at least one node." };
  if (raw.values.length > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  return { input: raw };
}

/** Draw prev's next arcing past the middle, then the final list. */
function finish(t: Parameters<Approach<Input>["run"]>[1], nodes: LN[], p: number, line: number, endLine: number, cost: string) {
  const m = p + 1;
  const r = { ...row(nodes, { prev: nodes[p].id }, { [nodes[p].id]: "active", [nodes[m].id]: "miss" }), skips: [{ from: nodes[p].id, to: (nodes[m + 1] ?? NONE).id }] };
  r.arrows = r.arrows.map((x, i) => (i === p ? null : x));
  t.step({ title: `Unlink ${nodes[m].val}`, line, array: [], lists: [r], vars: { middle: String(nodes[m].val) }, message: `prev.next is the middle, ${nodes[m].val}. Point prev.next past it, to ${nodes[m + 1]?.val ?? "none"}.` });
  const kept = nodes.filter((_, i) => i !== m);
  t.step({ title: "Answer", line: endLine, array: [], lists: [row(kept, { head: kept[0].id }, Object.fromEntries(kept.map((x) => [x.id, "settled" as Tone])))], vars: { answer: JSON.stringify(kept.map((x) => x.val)) }, done: "found", message: `[${kept.map((x) => x.val).join(", ")}]. ${cost}` });
}

const count: Approach<Input> = {
  id: "count",
  name: "Count, then stop before the middle",
  code: `function deleteMiddle(head)
    if head.next = none
        return none
    n ← length of the list  // one walk
    prev ← head
    repeat floor(n / 2) - 1 times
        prev ← prev.next
    prev.next ← prev.next.next
    return head
`,
  run({ values }, t) {
    const nodes = mk(values), n = nodes.length;
    if (n === 1) { t.step({ title: "One node", line: 3, array: [], lists: [row(nodes, {}, { [nodes[0].id]: "miss" })], vars: { answer: "[]" }, done: "found", message: "The only node is the middle: the list becomes empty." }); return; }
    for (let i = 0; i < n; i++) t.op();
    t.step({ title: "Count", line: 4, array: [], lists: [row(nodes, {}, Object.fromEntries(nodes.map((x) => [x.id, "visited" as Tone])))], vars: { n }, message: `${n} nodes, so the middle is index ${Math.floor(n / 2)}. To unlink it, stop one node earlier, at index ${Math.floor(n / 2) - 1}.` });
    let p = 0;
    t.step({ title: "Start", line: 5, array: [], lists: [row(nodes, { prev: nodes[0].id }, { [nodes[0].id]: "active" })], vars: { n }, message: `prev starts at the head and takes ${Math.floor(n / 2) - 1} step${Math.floor(n / 2) - 1 === 1 ? "" : "s"}.` });
    for (let k = 0; k < Math.floor(n / 2) - 1; k++) {
      t.op(); p++;
      t.step({ title: `Step ${k + 1}`, line: 7, array: [], lists: [row(nodes, { prev: nodes[p].id }, { [nodes[p].id]: "active" })], vars: { n, steps: k + 1 }, message: `prev moves to ${nodes[p].val}.` });
    }
    finish(t, nodes, p, 8, 9, "Two walks: about 1.5n steps.");
  },
};

const fastSlow: Approach<Input> = {
  id: "fast",
  name: "Slow and fast, one node behind",
  code: `function deleteMiddle(head)
    if head.next = none
        return none
    slow ← head, fast ← head.next.next
    while fast ≠ none and fast.next ≠ none
        slow ← slow.next
        fast ← fast.next.next
    slow.next ← slow.next.next
    return head
`,
  run({ values }, t) {
    const nodes = mk(values), n = nodes.length;
    if (n === 1) { t.step({ title: "One node", line: 3, array: [], lists: [row(nodes, {}, { [nodes[0].id]: "miss" })], vars: { answer: "[]" }, done: "found", message: "The only node is the middle: the list becomes empty." }); return; }
    let s = 0, f = 2, asked = 0;
    const id = (i: number) => (i < n ? nodes[i].id : NONE.id);
    t.step({ title: "Start", line: 4, array: [], lists: [row(nodes, { slow: id(0), fast: id(2) })], vars: {}, message: "Give fast a two-node head start. Then when fast reaches the end, slow stops just before the middle, which is where the unlink happens." });
    while (f < n && f + 1 < n) {
      t.op();
      const willStop = !(f + 2 < n && f + 3 < n);
      let ask: Ask = {};
      if (asked < 2) { asked++; const opts = ["Yes: stop after this round", "No: keep going"], order = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `fast is at ${nodes[f].val}. After moving it two more, does the loop stop?`, options: order, answer: order.indexOf(opts[willStop ? 0 : 1]) } }; }
      s++; f += 2;
      t.step({ ...ask, title: `Round ${s}`, line: 7, array: [], lists: [row(nodes, { slow: id(s), fast: id(f) }, { [nodes[s].id]: "active", ...(f < n ? { [nodes[f].id]: "compare" } : {}) })], vars: { slow: String(nodes[s].val), fast: f < n ? String(nodes[f].val) : "none" },
        message: `slow moves to ${nodes[s].val}, fast to ${f < n ? nodes[f].val : "none"}${willStop ? ": fast can't take two more steps, so stop" : ""}.` });
    }
    finish(t, nodes, s, 8, 9, "One walk, O(1) space.");
  },
};

export const approaches = { count, fast: fastSlow };

export const growth = measureGrowth(
  [{ approach: count, slot: 1 }, { approach: fastSlow, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64],
);
