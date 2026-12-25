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
export const example: Input = { values: [3, 1, 4, 2] };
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

/** Approach 1, line by line: every check of the inner while, every move of prev, and both relinking lines. */
function walkRun(values: number[], t: Parameters<Approach<Input>["run"]>[1]) {
  const nodes = mk(values), sorted: LN[] = [];
  let asked = 0;
  const settled = () => Object.fromEntries(sorted.map((x) => [x.id, "settled" as Tone]));
  // The sorted row (dummy first), with extra pointers and tones, and the nodes still to insert.
  const draw = (ptr: Record<string, string | null>, tones: Record<string, Tone>, rest: LN[], restPtr: Record<string, string | null>) => [
    row([DUMMY, ...sorted], ptr, { ...settled(), ...tones }, "sorted"),
    ...(rest.length ? [row(rest, restPtr, { [rest[0].id]: restPtr.curr ? "active" : "visited" }, "still to insert")] : []),
  ];
  const name = (x: LN | undefined) => (x ? String(x.val) : "none");
  const the = (x: LN) => (x === DUMMY ? "the dummy" : String(x.val));
  t.step({ title: "Start", line: 2, array: [], lists: draw({ prev: "dummy" }, {}, nodes, { curr: nodes[0].id }), vars: { curr: nodes[0].val },
    message: "The sorted list starts as just a dummy node. curr takes the nodes off the front one at a time and links each into its place after the dummy." });
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i], v = nd.val as number, rest = nodes.slice(i + 1), nx = rest[0];
    const restPtr = { curr: nd.id, ...(nx ? { next: nx.id } : {}) };
    const at = [nd, ...rest];
    let pos = 0;
    while (pos < sorted.length && (sorted[pos].val as number) <= v) pos++;
    let ask: Ask = {};
    if (asked < 3 && sorted.length) {
      asked++;
      const opts = Array.from({ length: sorted.length + 1 }, (_, k) => (k === 0 ? "At the front" : `After ${sorted[k - 1].val}`));
      const pick = [pos, pos === 0 ? 1 : pos - 1].filter((x, k, a) => a.indexOf(x) === k).map((k) => opts[k]);
      const order = asked % 2 ? pick : [...pick].reverse();
      ask = { ask: { q: `Sorted so far: ${sorted.map((x) => x.val).join(", ")}. Where does ${v} go?`, options: order, answer: order.indexOf(opts[pos]) } };
    }
    const vars = (p: LN | typeof DUMMY) => ({ curr: v, next: name(nx), prev: p.val });
    t.step({ ...ask, title: `Take ${v}`, line: 5, array: [], lists: draw({ prev: "dummy" }, {}, at, restPtr), vars: vars(DUMMY),
      message: nx ? `curr is ${v}. First save next = ${nx.val}, so the rest of the list isn't lost when ${v} is relinked. Then prev starts again at the dummy.` : `curr is ${v}, the last node, so next = none. prev starts again at the dummy.` });
    // The inner while: prev moves while the node after it is ≤ curr.
    let p = 0; // prev sits on sorted[p - 1], or on the dummy when p = 0
    for (;;) {
      t.op();
      const prevNode = p === 0 ? DUMMY : sorted[p - 1], ahead = sorted[p];
      if (ahead && (ahead.val as number) <= v) {
        p++;
        t.step({ title: `${ahead.val} ≤ ${v}: move`, line: 8, array: [], lists: draw({ prev: ahead.id }, { [ahead.id]: "compare" }, at, restPtr), vars: vars(ahead),
          message: `prev.next is ${ahead.val}, and ${ahead.val} ≤ ${v}, so ${v} belongs somewhere after ${ahead.val}. prev moves on to ${ahead.val}.` });
        continue;
      }
      t.step({ title: ahead ? `${ahead.val} > ${v}: stop` : "End: stop", line: 6, array: [], lists: draw({ prev: prevNode.id }, ahead ? { [ahead.id]: "miss" } : {}, at, restPtr), vars: vars(prevNode),
        message: ahead
          ? `prev.next is ${ahead.val}, and ${ahead.val} > ${v}, so the loop stops. prev is on ${the(prevNode)}${prevNode === DUMMY ? ` (nothing sorted is ≤ ${v})` : `, the last node ≤ ${v}`}, and prev.next is ${ahead.val}, the first bigger one. ${v} goes between them.`
          : `prev.next is none: ${prevNode === DUMMY ? "the sorted list is empty" : `every sorted node is ≤ ${v}`}, so the loop stops with prev on ${the(prevNode)}. ${v} goes ${prevNode === DUMMY ? "right after the dummy" : "on the end"}.` });
      break;
    }
    const prevNode = p === 0 ? DUMMY : sorted[p - 1], ahead = sorted[p];
    // Line 9: curr points at prev.next, but prev still points past it (drawn as an arc).
    const mid = [DUMMY, ...sorted.slice(0, p), nd, ...sorted.slice(p), NONE];
    const pi = p; // index of prev in mid
    t.step({ title: `${v} points at ${name(ahead)}`, line: 9, array: [],
      lists: [
        { label: "sorted", nodes: mid, arrows: mid.slice(1).map((_, k) => (k === pi ? null : "right" as const)), skips: [{ from: prevNode.id, to: (ahead ?? NONE).id }],
          pointers: { prev: prevNode.id, curr: nd.id }, tones: { ...settled(), [nd.id]: "active" } },
        ...(rest.length ? [row(rest, { next: nx.id }, { [nx.id]: "visited" }, "still to insert")] : []),
      ],
      vars: vars(prevNode),
      message: `curr.next ← prev.next: ${v} now points at ${ahead ? `${ahead.val}, the node after prev` : "none, since prev is the last node"}. prev (${the(prevNode)}) still points past ${v}, so the sorted list is unbroken.` });
    sorted.splice(p, 0, nd);
    t.step({ title: `Link ${v} in`, line: 10, array: [], lists: draw({ prev: prevNode.id }, { [nd.id]: "found" }, rest, nx ? { next: nx.id } : {}), vars: { curr: name(nx), next: name(nx), prev: prevNode.val },
      message: `prev.next ← curr: ${the(prevNode)} now points at ${v}, so ${v} ${ahead ? `sits between ${the(prevNode)} and ${ahead.val}` : "is on the end"}. Then curr ← next ${nx ? `moves on to ${nx.val}` : "is none: every node is placed"}.` });
  }
  const vals = sorted.map((x) => x.val as number);
  t.step({ title: "Answer", line: 11, array: [], lists: [row(sorted, { head: sorted[0].id }, settled())], vars: { answer: JSON.stringify(vals) }, done: "found",
    message: `[${vals.join(", ")}]. Return dummy.next. Each insert can walk the whole sorted list: O(n²), but no extra memory.` });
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
  run({ values }, t) { walkRun(values, t); },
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
