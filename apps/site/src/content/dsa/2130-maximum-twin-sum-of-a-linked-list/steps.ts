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
export const example: Input = { values: [2, 7, 4, 1, 5, 3] };
export const fields: InputField[] = [{ key: "values", label: "list values (even count)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.values.length;
  if (n < 2 || n % 2) return { error: "Give an even number of nodes, at least 2." };
  if (n > 8) return { error: "Keep the list to at most 8 nodes so it fits." };
  return { input: raw };
}

const copy: Approach<Input> = {
  id: "array",
  name: "Copy into an array",
  code: `function pairSum(head)
    vals ← the list's values, in order
    best ← 0
    for i ← 0 to n / 2 - 1
        best ← max(best, vals[i] + vals[n - 1 - i])
    return best
`,
  run({ values }, t) {
    const n = values.length;
    let best = 0, bi = 0;
    for (let i = 0; i < n; i++) t.op();
    t.step({ title: "Copy", line: 2, array: [...values], vars: {}, message: `A list can't be read from the back, but an array can. Copy the ${n} values, then pair index i with index ${n - 1} - i.` });
    for (let i = 0; i < n / 2; i++) {
      t.op();
      const j = n - 1 - i, sum = values[i] + values[j];
      if (sum > best) { best = sum; bi = i; }
      t.step({ title: `Twins ${i}, ${j}`, line: 5, array: [...values], tones: { [i]: "compare", [j]: "compare" }, pointers: { i, j }, badge: { at: j, text: `${values[i]} + ${values[j]} = ${sum}` }, vars: { sum, best },
        message: `${values[i]} + ${values[j]} = ${sum}${sum === best && bi === i ? ": the best so far" : `; best stays ${best}`}.` });
    }
    t.step({ title: "Answer", line: 6, array: [...values], tones: { [bi]: "found", [n - 1 - bi]: "found" }, vars: { answer: best }, done: "found", message: `${best}. O(n) time, but O(n) extra space for the copy.` });
  },
};

const reverse: Approach<Input> = {
  id: "reverse",
  name: "Reverse the second half",
  code: `function pairSum(head)
    slow ← head, fast ← head
    while fast ≠ none  // slow ends at the middle
        slow ← slow.next, fast ← fast.next.next
    prev ← none
    while slow ≠ none  // reverse the second half
        next ← slow.next, slow.next ← prev
        prev ← slow, slow ← next
    best ← 0, a ← head, b ← prev
    while b ≠ none
        best ← max(best, a.val + b.val)
        a ← a.next, b ← b.next
    return best
`,
  run({ values }, t) {
    const nodes = mk(values), n = nodes.length, h = n / 2;
    const first = nodes.slice(0, h), second = nodes.slice(h);
    let asked = 0, best = 0, bi = 0;
    t.op(h);
    t.step({ title: "Find middle", line: 4, array: [], lists: [row(nodes, { slow: second[0].id }, Object.fromEntries(second.map((x) => [x.id, "side-b" as Tone])))], vars: {}, message: `Slow and fast pointers stop slow at ${second[0].val}, the start of the second half. Its twins run backwards, so reverse that half in place.` });
    const rev: LN[] = [];
    for (let k = 0; k < h; k++) {
      t.op();
      rev.unshift(second[k]);
      t.step({ title: `Reverse ${second[k].val}`, line: 8, array: [], lists: [row(first, { head: first[0].id }, {}, "first half"), row(rev, { prev: rev[0].id }, { [rev[0].id]: "active" }, "reversed"), ...(k + 1 < h ? [row(second.slice(k + 1), { slow: second[k + 1].id }, {}, "still to reverse")] : [])], vars: {},
        message: `Point ${second[k].val}.next back at ${k ? rev[1].val : "none"}. The reversed part now starts at ${second[k].val}.` });
    }
    for (let i = 0; i < h; i++) {
      t.op();
      const a = first[i], b = rev[i], sum = (a.val as number) + (b.val as number);
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = [sum, sum + 1, sum - 1].map(String), order = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Twins ${a.val} and ${b.val}: what is their sum?`, options: order, answer: order.indexOf(String(sum)) } }; }
      if (sum > best) { best = sum; bi = i; }
      t.step({ ...ask, title: `Pair ${a.val} + ${b.val}`, line: 11, array: [], lists: [row(first, { a: a.id }, { [a.id]: "compare" }, "first half"), row(rev, { b: b.id }, { [b.id]: "compare" }, "reversed")], vars: { sum, best },
        message: `Walk both halves together: ${a.val} + ${b.val} = ${sum}${bi === i && sum === best ? ", the best so far" : `; best stays ${best}`}.` });
    }
    t.step({ title: "Answer", line: 13, array: [], lists: [row(first, {}, { [first[bi].id]: "found" }, "first half"), row(rev, {}, { [rev[bi].id]: "found" }, "reversed")], vars: { answer: best }, done: "found", message: `${best}. Three O(n) walks and only a few pointers: O(1) extra space.` });
  },
};

export const approaches = { array: copy, reverse };

export const growth = measureGrowth(
  [{ approach: copy, slot: 1 }, { approach: reverse, slot: 2 }],
  (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64],
);
