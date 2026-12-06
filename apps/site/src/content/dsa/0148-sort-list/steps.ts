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
export const example: Input = { values: [5, 2, 8, 1, 4] };
export const fields: InputField[] = [{ key: "values", label: "list values", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.values.length) return { error: "Give the list at least one node." };
  if (raw.values.length > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  return { input: raw };
}

const tone = (xs: LN[], tn: Tone) => Object.fromEntries(xs.map((x) => [x.id, tn]));

const viaArray: Approach<Input> = {
  id: "array",
  name: "Copy, sort, write back",
  code: `function sortList(head)
    vals ← the list's values
    sort vals
    curr ← head
    for each v in vals
        curr.val ← v, curr ← curr.next
    return head
`,
  run({ values }, t) {
    const nodes = mk(values), n = values.length;
    t.op(n);
    t.step({ title: "Copy", line: 2, array: [...values], lists: [row(nodes)], vars: {}, message: `Copy the ${n} values into an array, where any sort can be used.` });
    const vals = [...values].sort((a, b) => a - b);
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    t.step({ title: "Sort", line: 3, array: vals, lists: [row(nodes)], vars: {}, message: `Sort the array: [${vals.join(", ")}].` });
    t.op(n);
    const out = nodes.map((x, i) => ({ ...x, val: vals[i] }));
    t.step({ title: "Answer", line: 7, array: vals, lists: [row(out, { head: out[0].id }, tone(out, "settled"))], vars: { answer: JSON.stringify(vals) }, done: "found", message: `Write the values back in order. O(n log n) time, but O(n) extra space for the array.` });
  },
};

const merge: Approach<Input> = {
  id: "merge",
  name: "Merge sort the list",
  code: `function sortList(head)
    if head = none or head.next = none
        return head
    mid ← middle node (slow and fast)
    right ← mid.next, mid.next ← none
    left ← sortList(head)
    right ← sortList(right)
    return merge(left, right)  // dummy + tail
`,
  run({ values }, t) {
    const nodes = mk(values), stack: string[] = [];
    let asked = 0;
    const show = (xs: LN[]) => xs.map((x) => x.val).join(" ");
    t.step({ title: "Start", line: 1, array: [], lists: [row(nodes)], vars: {}, message: "Cut the list in half at its middle, sort each half the same way, then merge the two sorted halves by relinking nodes. No array needed." });
    const go = (xs: LN[]): LN[] => {
      stack.push(`sortList(${show(xs)})`);
      if (xs.length <= 1) {
        t.step({ title: `[${show(xs)}] alone`, line: 3, array: [], lists: [row(xs, {}, tone(xs, "settled"))], stack: [...stack], vars: {}, message: `One node is already sorted: return it.` });
        stack.pop();
        return xs;
      }
      const m = Math.ceil(xs.length / 2) - 1;
      t.op(m + 1);
      const L = xs.slice(0, m + 1), R = xs.slice(m + 1);
      t.step({ title: `Split ${show(xs)}`, line: 5, array: [], lists: [row(L, {}, tone(L, "side-a"), "left half"), row(R, {}, tone(R, "side-b"), "right half")], stack: [...stack], vars: {}, message: `The middle is ${xs[m].val}. Cut after it: [${show(L)}] and [${show(R)}]. Sort the left half first.` });
      const a = go(L), b = go(R);
      const out: LN[] = [];
      let i = 0, j = 0;
      while (i < a.length && j < b.length) { t.op(); if ((a[i].val as number) <= (b[j].val as number)) out.push(a[i++]); else out.push(b[j++]); }
      out.push(...a.slice(i), ...b.slice(j));
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = [`${a[0].val}`, `${b[0].val}`]; const first = (a[0].val as number) <= (b[0].val as number) ? 0 : 1; const order = asked % 2 ? opts : [...opts].reverse(); if (opts[0] !== opts[1]) ask = { ask: { q: `Merging [${show(a)}] and [${show(b)}]. Which node comes first?`, options: order, answer: order.indexOf(opts[first]) } }; }
      t.step({ ...ask, title: `Merge ${show(out)}`, line: 8, array: [], lists: [row(a, {}, tone(a, "side-a"), "sorted left"), row(b, {}, tone(b, "side-b"), "sorted right"), row(out, {}, tone(out, "found"), "merged")], stack: [...stack], vars: {}, key: true,
        message: `Repeatedly link the smaller front node: [${show(out)}].` });
      stack.pop();
      return out;
    };
    const res = go(nodes);
    const vals = res.map((x) => x.val as number);
    t.step({ title: "Answer", line: 8, array: [], lists: [row(res, { head: res[0].id }, tone(res, "settled"))], vars: { answer: JSON.stringify(vals) }, done: "found", message: `[${vals.join(", ")}]. log n levels, O(n) merging per level: O(n log n), with only the O(log n) call stack as extra space.` });
  },
};

export const approaches = { array: viaArray, merge };

export const growth = measureGrowth(
  [{ approach: viaArray, slot: 1 }, { approach: merge, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => (i * 7) % n) }),
  [8, 16, 32, 64],
);
