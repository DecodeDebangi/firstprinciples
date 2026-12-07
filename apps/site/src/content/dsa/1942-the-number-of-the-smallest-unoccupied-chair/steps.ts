import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

/** times flat: arrive0, leave0, arrive1, leave1, ... One pair per friend. */
export type Input = { times: number[]; target: number };
export const example: Input = { times: [3, 8, 1, 5, 4, 6, 6, 9, 2, 4], target: 3 };
export const fields: InputField[] = [
  { key: "times", label: "times (arrive, leave pairs)", kind: "numbers", max: 16 },
  { key: "target", label: "target friend", kind: "number" },
];

type F = { a: number; l: number; i: number };
const friendsOf = (v: number[]): F[] => Array.from({ length: v.length / 2 }, (_, i) => ({ a: v[2 * i], l: v[2 * i + 1], i }));

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.times;
  if (!v.length || v.length % 2) return { error: "Give the times as arrive, leave pairs." };
  if (v.length > 16) return { error: "Use at most 8 friends." };
  const fs = friendsOf(v);
  if (fs.some((f) => !Number.isInteger(f.a) || !Number.isInteger(f.l) || f.a < 1 || f.l > 30 || f.a >= f.l)) return { error: "Each friend needs 1 ≤ arrive < leave ≤ 30." };
  if (new Set(fs.map((f) => f.a)).size !== fs.length) return { error: "No two friends may arrive at the same time." };
  if (!Number.isInteger(raw.target) || raw.target < 0 || raw.target >= fs.length) return { error: `target must be a friend number from 0 to ${fs.length - 1}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const seatView = (seat: (number | null)[]) => seat.map((c) => (c === null ? "–" : `chair ${c}`));
const friendLabels = (n: number) => Array.from({ length: n }, (_, i) => `friend ${i}`);

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan the chairs",
  code: `function smallestChair(times, targetFriend)
    freeAt ← empty list  // when each chair frees
    for each friend f in order of arrival
        c ← first chair with freeAt[c] ≤ arrive(f)
        if there is none
            c ← length(freeAt), add a new chair
        freeAt[c] ← leave(f)
        if f = targetFriend
            return c
`,
  run({ times, target }, t) {
    const fs = friendsOf(times), order = [...fs].sort((x, y) => x.a - y.a);
    const freeAt: number[] = [];
    t.step({ title: "Start", line: 2, array: [], vars: { target }, message: `Go through the friends by arrival time. For each, scan the chairs from 0 for one that is already free.` });
    for (const f of order) {
      let c = 0;
      while (c < freeAt.length && (t.op(), freeAt[c] > f.a)) c++;
      const isNew = c === freeAt.length;
      if (isNew) freeAt.push(f.l); else freeAt[c] = f.l;
      const tones: Record<number, Tone> = { [c]: "found" };
      for (let x = 0; x < c; x++) tones[x] = "discard";
      t.step({ title: `Friend ${f.i}`, line: isNew ? 6 : 7, array: [...freeAt], labels: freeAt.map((_, x) => `chair ${x}`), tones, badge: { at: c, text: `${f.a} → ${f.l}` }, vars: { time: f.a, friend: f.i },
        message: `Friend ${f.i} arrives at ${f.a}. ${c ? `Chairs 0–${c - 1} are taken until later. ` : ""}${isNew ? `No chair is free, so add chair ${c}` : `Chair ${c} freed at or before ${f.a}, so take it`}; it frees at ${f.l}.` });
      if (f.i === target) {
        t.step({ title: "Answer", line: 9, array: [...freeAt], labels: freeAt.map((_, x) => `chair ${x}`), tones: { [c]: "found" }, vars: { answer: c }, done: "found", message: `Friend ${target} sits on chair ${c}. Each arrival scanned up to every chair: O(n²).` });
        return;
      }
    }
  },
};

const heaps: Approach<Input> = {
  id: "heaps",
  name: "Two min-heaps",
  code: `function smallestChair(times, targetFriend)
    free ← min-heap of chairs 0 to n - 1
    taken ← empty min-heap of (leave, chair)
    for each friend f in order of arrival
        while taken not empty and
                taken.top().leave ≤ arrive(f)
            free.push(taken.popMin().chair)
        c ← free.popMin()
        taken.push((leave(f), c))
        if f = targetFriend
            return c
`,
  run({ times, target }, t) {
    const fs = friendsOf(times), n = fs.length, order = [...fs].sort((x, y) => x.a - y.a);
    type C = { id: string; val: number };
    type O = { id: string; val: number; c: number };
    const free = new Heap<C>((x, y) => x.val < y.val, () => t.op());
    const taken = new Heap<O>((x, y) => x.val < y.val || (x.val === y.val && x.c < y.c), () => t.op());
    free.heapify(Array.from({ length: n }, (_, c) => ({ id: `c${c}`, val: c })));
    const seat: (number | null)[] = Array(n).fill(null);
    const view = (ft: Record<string, Tone> = {}, tt: Record<string, Tone> = {}): TreeData[] => [
      { ...heapTree(free.items), tones: ft, label: "free chairs (min-heap)" },
      { ...heapTree(taken.items), tones: tt, notes: Object.fromEntries(taken.items.map((x) => [x.id, `chair ${x.c}`])), label: "taken: min-heap of leave time" },
    ];
    t.step({ title: "Start", line: 2, array: seatView(seat), labels: friendLabels(n), trees: view(), vars: { target }, message: `All ${n} chairs start free, smallest on top. Taken chairs go in a second heap ordered by when they free up.` });
    let asked = 0;
    for (const f of order) {
      const back: string[] = [];
      while (taken.size && (t.op(), taken.peek()!.val <= f.a)) { const o = taken.pop()!; free.push({ id: `c${o.c}`, val: o.c }); back.push(`chair ${o.c} (left at ${o.val})`); }
      if (back.length) t.step({ title: `Free at ${f.a}`, line: 7, array: seatView(seat), labels: friendLabels(n), trees: view(Object.fromEntries(free.items.filter((x) => back.some((b) => b.startsWith(`chair ${x.val} `))).map((x) => [x.id, "compare" as Tone]))), vars: { time: f.a },
        message: `Before friend ${f.i} arrives at ${f.a}, everyone who left by then gives their chair back: ${back.join(", ")}.` });
      const c = free.peek()!.val;
      let ask: Ask = {};
      if (asked < 3 && free.size > 1) { asked++; const other = Math.min(...free.items.filter((x) => x.val !== c).map((x) => x.val)); const opts = [`chair ${c}`, `chair ${other}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Friend ${f.i} arrives at ${f.a}. Which chair do they take?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      free.pop();
      taken.push({ id: `f${f.i}`, val: f.l, c });
      seat[f.i] = c;
      t.step({ ...ask, title: `Friend ${f.i}`, line: 9, array: seatView(seat), labels: friendLabels(n), tones: { [f.i]: "found" }, trees: view({}, { [`f${f.i}`]: "found" }), vars: { time: f.a, chair: c },
        message: `Friend ${f.i} takes the smallest free chair, ${c}, until ${f.l}.` });
      if (f.i === target) {
        t.step({ title: "Answer", line: 11, array: seatView(seat), labels: friendLabels(n), tones: { [f.i]: "found" }, trees: view(), vars: { answer: c }, done: "found", message: `Friend ${target} sits on chair ${c}. Each friend is pushed and popped a constant number of times: O(n log n).` });
        return;
      }
    }
  },
};

export const approaches = { scan, heaps };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heaps, slot: 2 }],
  (n) => ({ times: Array.from({ length: n }, (_, i) => [i + 1, 10 * n]).flat(), target: n - 1 }),
  [8, 16, 32, 64],
);
