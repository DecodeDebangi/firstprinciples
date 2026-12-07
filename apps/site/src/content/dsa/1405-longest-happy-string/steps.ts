import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { a: number; b: number; c: number };
export const example: Input = { a: 1, b: 7, c: 1 };
export const fields: InputField[] = [
  { key: "a", label: "a's", kind: "number" },
  { key: "b", label: "b's", kind: "number" },
  { key: "c", label: "c's", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const v = [raw.a, raw.b, raw.c];
  if (v.some((x) => !Number.isInteger(x) || x < 0 || x > 8)) return { error: "Each count must be a whole number from 0 to 8." };
  if (v.every((x) => x === 0)) return { error: "Give at least one letter." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const L = ["a", "b", "c"] as const;
const counts = (left: Record<string, number>) => ({ title: "letters left", entries: L.map((x) => [x, String(left[x])] as [string, string]) });
const endsTwice = (s: string[], x: string) => s.length >= 2 && s[s.length - 1] === x && s[s.length - 2] === x;

const scan: Approach<Input> = {
  id: "scan",
  name: "Check the three letters each time",
  code: `function longestDiverseString(a, b, c)
    left ← counts of a, b and c
    s ← empty string
    repeat
        for each letter x, most left first
            if left[x] > 0 and s doesn't end in x x
                append x to s, left[x] -= 1
                continue with the next repeat
        return s  // no letter can go next
`,
  run({ a, b, c }, t) {
    const left: Record<string, number> = { a, b, c };
    const s: string[] = [];
    t.step({ title: "Start", line: 2, array: [], map: counts(left), vars: { length: 0 }, message: `Add one letter at a time: the one with the most left, unless the string already ends with two of it.` });
    for (;;) {
      const order = [...L].sort((x, y) => left[y] - left[x] || x.localeCompare(y));
      let pick: string | null = null; const skipped: string[] = [];
      for (const x of order) { t.op(); if (left[x] > 0 && !endsTwice(s, x)) { pick = x; break; } if (left[x] > 0) skipped.push(x); }
      if (!pick) {
        const ans = s.join("");
        t.step({ title: "Answer", line: 9, array: [...s], map: counts(left), vars: { answer: ans }, done: "found", message: `${skipped.length ? `Only ${skipped[0]} is left, and the string ends with ${skipped[0]}${skipped[0]}` : "Every letter is used"}: stop. "${ans}" has ${ans.length} letters.` });
        return;
      }
      s.push(pick); left[pick]--;
      t.step({ title: `Add ${pick}`, line: 7, array: [...s], tones: { [s.length - 1]: "found" }, map: { ...counts(left), highlight: pick }, vars: { length: s.length },
        message: skipped.length ? `${skipped[0]} has the most left but s ends with ${skipped[0]}${skipped[0]}, so add ${pick}.` : `${pick} has the most left (${left[pick] + 1}): add it.` });
    }
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Max-heap of counts",
  code: `function longestDiverseString(a, b, c)
    heap ← max-heap of (count, letter), count > 0
    s ← empty string
    while heap not empty
        (n1, x) ← heap.popMax()
        if s ends in x x
            if heap is empty
                return s
            (n2, y) ← heap.popMax()
            append y, push (n2 - 1, y) if n2 > 1
            heap.push((n1, x))  // try x again later
        else
            append x, push (n1 - 1, x) if n1 > 1
    return s
`,
  run({ a, b, c }, t) {
    type I = { id: string; val: string; n: number; x: string };
    const mk = (x: string, n: number): I => ({ id: x, val: `${x} ×${n}`, n, x });
    const H = new Heap<I>((p, q) => p.n > q.n || (p.n === q.n && p.x < q.x), () => t.op());
    H.heapify(L.filter((x) => ({ a, b, c })[x] > 0).map((x) => mk(x, ({ a, b, c })[x])));
    const s: string[] = [];
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: "max-heap: letters by count left" }];
    t.step({ title: "Build heap", line: 2, array: [], trees: view(), vars: { length: 0 }, message: `Put each letter in a max-heap by how many are left. The top is the letter that most needs placing.` });
    let asked = 0;
    while (H.size) {
      const top = H.peek()!;
      const blocked = endsTwice(s, top.x);
      let ask: Ask = {};
      if (s.length >= 2 && asked < 3 && (blocked ? H.size > 1 : true)) {
        asked++;
        const second = H.items.length > 1 ? [...H.items].slice(1).sort((p, q) => q.n - p.n || p.x.localeCompare(q.x))[0].x : null;
        const right = blocked ? second! : top.x, wrong = blocked ? top.x : (second ?? L.find((x) => x !== top.x)!);
        const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse();
        ask = { ask: { q: `s ends "${s.slice(-2).join("")}" and the top is ${top.x} with ${top.n} left. Which letter goes next?`, options: o2, answer: o2.indexOf(right) } };
      }
      const p1 = H.pop()!;
      if (blocked) {
        if (!H.size) {
          const ans = s.join("");
          t.step({ title: "Answer", line: 8, array: [...s], trees: [{ ...heapTree([p1]), tones: { [p1.id]: "miss" }, label: "max-heap: letters by count left" }], vars: { answer: ans }, done: "found", message: `${p1.n} ${p1.x}'s are left, but s ends in ${p1.x}${p1.x} and there's nothing else to put between: stop. "${ans}" has ${ans.length} letters.` });
          return;
        }
        const p2 = H.pop()!;
        s.push(p2.x);
        if (p2.n > 1) H.push(mk(p2.x, p2.n - 1));
        H.push(p1);
        t.step({ ...ask, title: `Add ${p2.x}`, line: 10, array: [...s], tones: { [s.length - 1]: "found" }, trees: view({ [p2.x]: "found", [p1.x]: "compare" }), vars: { length: s.length },
          message: `${p1.x} is on top, but s already ends in ${p1.x}${p1.x}. Pop the next, ${p2.x}, add it, and push ${p1.x} back unchanged.` });
      } else {
        s.push(p1.x);
        if (p1.n > 1) H.push(mk(p1.x, p1.n - 1));
        t.step({ ...ask, title: `Add ${p1.x}`, line: 13, array: [...s], tones: { [s.length - 1]: "found" }, trees: view({ [p1.x]: "found" }), vars: { length: s.length },
          message: `${p1.x} has the most left (${p1.n}) and s doesn't end in ${p1.x}${p1.x}: add it${p1.n > 1 ? ` and push back ${p1.n - 1}` : `; that was the last ${p1.x}`}.` });
      }
    }
    const ans = s.join("");
    t.step({ title: "Answer", line: 14, array: [...s], trees: view(), vars: { answer: ans }, done: "found", message: `Every letter is placed: "${ans}", ${ans.length} letters.` });
  },
};

export const approaches = { scan, heap };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ a: n, b: n, c: n }),
  [8, 16, 32, 64],
);
