import { Heap, heapTree, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "aaabbcd" };
export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!/^[a-z]{1,12}$/.test(raw.s)) return { error: "Use 1 to 12 letters a to z." };
  return { input: raw };
}
const countOf = (s: string) => { const c = new Map<string, number>(); for (const x of s) c.set(x, (c.get(x) ?? 0) + 1); return c; };

const heap: Approach<Input> = {
  id: "heap", name: "Always place the most frequent letter that differs",
  code: `function reorganizeString(s)
    heap ← max-heap of (count, letter)
    out ← ""
    while heap not empty
        (c, x) ← pop heap
        if out ends with x  // can't place it twice
            if heap is empty
                return ""
            (c2, y) ← pop heap
            out ← out + y
            if c2 > 1 then push (c2 − 1, y)
            push (c, x) back
        else
            out ← out + x
            if c > 1 then push (c − 1, x)
    return out
`,
  run({ s }, t) {
    const c = countOf(s); t.op(s.length);
    type I = { id: string; val: string; ch: string; left: number };
    const H = new Heap<I>((p, q) => p.left > q.left || (p.left === q.left && p.ch < q.ch), () => t.op());
    H.heapify([...c].map(([ch, k]) => ({ id: `l${ch}`, val: `${ch} ${k}`, ch, left: k })));
    const view = (): TreeData[] => [{ ...heapTree(H.items.map((x) => ({ ...x, val: `${x.ch} ${x.left}` }))) }];
    let out = "", asked = 0;
    if (t.record) t.step({ line: 2, array: [], trees: view(), vars: { out: '""' }, message: "Build the answer one letter at a time. Take the letter with the most copies left, since it's the hardest to space out, unless it's the same as the last letter written; then take the next most frequent instead." });
    while (H.size) {
      const x = H.pop()!;
      if (out.endsWith(x.ch)) {
        if (!H.size) { if (t.record) t.step({ line: 8, array: [...out], trees: view(), vars: { out: `"${out}"`, stuck: x.ch }, done: "notfound", message: `Only "${x.ch}" is left, and the last letter is also "${x.ch}": no arrangement works. Return "".` }); return; }
        const y = H.pop()!; out += y.ch; t.op();
        const ask = t.record && asked < 1 ? (asked++, { ask: { q: `The most frequent letter left is "${x.ch}", but the answer so far ends with "${x.ch}". What goes next?`, options: [`"${y.ch}", the next most frequent`, `"${x.ch}" anyway`, "Stop: it's impossible"], answer: 0 } }) : {};
        if (--y.left > 0) H.push(y); H.push(x);
        if (t.record) t.step({ ...ask, line: 10, array: [...out], tones: { [out.length - 1]: "found" }, trees: view(), vars: { out: `"${out}"` }, message: `"${x.ch}" has the most left, but it was just written. Place "${y.ch}" instead, and put "${x.ch}" back.` });
      } else {
        out += x.ch; t.op();
        if (--x.left > 0) H.push(x);
        if (t.record) t.step({ line: 14, array: [...out], tones: { [out.length - 1]: "found" }, trees: view(), vars: { out: `"${out}"` }, message: `Place "${x.ch}", the letter with the most left.` });
      }
    }
    if (t.record) t.step({ line: 16, array: [...out], vars: { out: `"${out}"` }, done: "found", message: `"${out}": no two neighbours match. Each letter costs a heap step over at most 26 letters: O(n log 26).` });
  },
};

const evens: Approach<Input> = {
  id: "evens", name: "Fill every other position, most frequent first",
  code: `function reorganizeString(s)
    count ← how many of each letter
    if the largest count > ceil(length(s) / 2)
        return ""
    out ← list of length(s) blanks
    i ← 0
    for each letter x, most frequent first
        repeat count[x] times
            out[i] ← x
            i ← i + 2
            if i ≥ length(s)
                i ← 1  // now the odd positions
    return out joined
`,
  run({ s }, t) {
    const c = countOf(s), n = s.length; t.op(n);
    const order = [...c].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const top = order[0][1];
    if (top > Math.ceil(n / 2)) { if (t.record) t.step({ line: 4, array: [...s], vars: { most: `${order[0][0]} × ${top}`, limit: Math.ceil(n / 2) }, done: "notfound", message: `"${order[0][0]}" appears ${top} times, more than half the positions (${Math.ceil(n / 2)}): two copies must end up side by side. Return "".` }); return; }
    const out: string[] = Array(n).fill("·");
    let i = 0, asked = 0;
    if (t.record) t.step({ line: 5, array: out, vars: { most: `${order[0][0]} × ${top}` }, message: `"${order[0][0]}" appears ${top} times, at most half the positions, so it fits. Fill positions 0, 2, 4, … first, then 1, 3, 5, …, starting with the most frequent letter: copies of one letter always land two apart.` });
    for (const [x, k] of order) {
      const placed: number[] = [];
      for (let r = 0; r < k; r++) { t.op(); out[i] = x; placed.push(i); i += 2; if (i >= n) i = 1; }
      const ask = t.record && asked < 1 && placed.length > 1 ? (asked++, { ask: { q: `"${x}" goes at positions ${placed.join(", ")}. Can two of them be neighbours?`, options: ["No: they're always at least two apart", "Yes, at the end of the even positions"], answer: 0 } }) : {};
      if (t.record) t.step({ ...ask, line: 11, array: [...out], tones: Object.fromEntries(placed.map((p) => [p, "found" as Tone])), vars: { letter: x, positions: placed.join(", ") }, message: `Place the ${k} "${x}" at position${k === 1 ? "" : "s"} ${placed.join(", ")}.` });
    }
    if (t.record) t.step({ line: 13, array: out, vars: { out: `"${out.join("")}"` }, done: "found", message: `"${out.join("")}". One pass to count and one to place: O(n), no heap needed.` });
  },
};

export const approaches = { heap, evens };
