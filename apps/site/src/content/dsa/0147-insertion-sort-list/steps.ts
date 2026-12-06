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
export const example: Input = { values: [4, 1, 6, 3, 7, 2] };
export const fields: InputField[] = [{ key: "values", label: "list values", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.values.length) return { error: "Give the list at least one node." };
  if (raw.values.length > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  return { input: raw };
}

const DUMMY: LN = { id: "dummy", val: "dummy", kind: "dummy" };

function sortRun(values: number[], t: Parameters<Approach<Input>["run"]>[1], tailCheck: boolean) {
  const nodes = mk(values), sorted: LN[] = [];
  let asked = 0;
  const lists = (rest: LN[], hl: Record<string, Tone>, ptr: Record<string, string | null>) => [
    row([DUMMY, ...sorted], ptr, hl, "sorted"),
    ...(rest.length ? [row(rest, { curr: rest[0].id }, { [rest[0].id]: "active" }, "still to insert")] : []),
  ];
  t.step({ title: "Start", line: 2, array: [], lists: lists(nodes, {}, { prev: "dummy" }), vars: {}, message: `Take nodes off the front one at a time and link each into a sorted list that starts after a dummy node.${tailCheck ? " If the node is at least the sorted list's last value, it goes straight on the end." : ""}` });
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i], v = nd.val as number, rest = nodes.slice(i + 1);
    const last = sorted[sorted.length - 1];
    let pos: number, scanned = 0, fast = false;
    if (tailCheck && last && (last.val as number) <= v) { t.op(); pos = sorted.length; fast = true; }
    else { pos = 0; while (pos < sorted.length && (sorted[pos].val as number) <= v) { t.op(); pos++; scanned++; } t.op(); }
    let ask: Ask = {};
    if (asked < 3 && sorted.length) {
      asked++;
      const opts = Array.from({ length: sorted.length + 1 }, (_, k) => (k === 0 ? "At the front" : `After ${sorted[k - 1].val}`));
      const pick = [pos, pos === 0 ? 1 : pos - 1].filter((x, k, a) => a.indexOf(x) === k).map((k) => opts[k]);
      const order = asked % 2 ? pick : [...pick].reverse();
      ask = { ask: { q: `Sorted so far: ${sorted.map((x) => x.val).join(", ")}. Where does ${v} go?`, options: order, answer: order.indexOf(opts[pos]) } };
    }
    const prevId = pos === 0 ? "dummy" : sorted[pos - 1].id;
    sorted.splice(pos, 0, nd);
    t.step({ ...ask, title: `Insert ${v}`, line: fast ? 7 : tailCheck ? 11 : 10, array: [], lists: lists(rest, Object.fromEntries(sorted.map((x) => [x.id, x === nd ? "found" : "settled" as Tone])), { prev: prevId }), vars: { compared: fast ? 1 : scanned + 1 },
      message: fast ? `${v} ≥ ${last.val}, the sorted tail: link it on the end with one comparison.` : `Walk from the dummy past ${scanned} smaller-or-equal value${scanned === 1 ? "" : "s"} and link ${v} ${pos === 0 ? "at the front" : `after ${sorted[pos - 1].val}`}.` });
  }
  const vals = sorted.map((x) => x.val as number);
  t.step({ title: "Answer", line: tailCheck ? 13 : 11, array: [], lists: [row(sorted, { head: sorted[0].id }, Object.fromEntries(sorted.map((x) => [x.id, "settled" as Tone])))], vars: { answer: JSON.stringify(vals) }, done: "found", message: `[${vals.join(", ")}]. Return dummy.next. Each insert can walk the whole sorted list: O(n²), but no extra memory.` });
}

const plain: Approach<Input> = {
  id: "insert",
  name: "Insert each node from the front",
  code: `function insertionSortList(head)
    dummy ← new node, curr ← head
    while curr ≠ none
        next ← curr.next
        prev ← dummy
        while prev.next ≠ none
                and prev.next.val ≤ curr.val
            prev ← prev.next
        curr.next ← prev.next
        prev.next ← curr, curr ← next
    return dummy.next
`,
  run({ values }, t) { sortRun(values, t, false); },
};

const tail: Approach<Input> = {
  id: "tail",
  name: "Check the sorted tail first",
  code: `function insertionSortList(head)
    dummy ← new node, tail ← dummy
    curr ← head
    while curr ≠ none
        next ← curr.next
        if tail = dummy or tail.val ≤ curr.val
            link curr after tail, tail ← curr
        else
            prev ← dummy
            walk prev to the last node ≤ curr.val
            link curr after prev
        curr ← next
    return dummy.next
`,
  run({ values }, t) { sortRun(values, t, true); },
};

export const approaches = { insert: plain, tail };

export const growth = measureGrowth(
  [{ approach: plain, slot: 1 }, { approach: tail, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64],
);
