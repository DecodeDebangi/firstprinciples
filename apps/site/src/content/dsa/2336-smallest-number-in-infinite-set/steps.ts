import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { ops: string };
export const example: Input = { ops: "pop, pop, pop, add 2, add 1, pop, add 5, pop, pop" };
export const fields: InputField[] = [{ key: "ops", label: "operations (pop / add x)", kind: "raw" }];
type Op = { kind: "pop" } | { kind: "add"; x: number };
export const parseOps = (s: string): Op[] | string => {
  const out: Op[] = [];
  for (const part of s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)) {
    const [w, a, extra] = part.split(/\s+/);
    if (w === "pop" && a === undefined) out.push({ kind: "pop" });
    else if (w === "add" && /^\d+$/.test(a ?? "") && extra === undefined && Number(a) >= 1 && Number(a) <= 12) out.push({ kind: "add", x: Number(a) });
    else return `"${part}" should be "pop" or "add x" with x from 1 to 12.`;
  }
  return out.length ? out : 'Write operations like "pop, add 2", separated by commas.';
};
export function prepare(raw: Input): Prepared<Input> {
  const o = parseOps(raw.ops); if (typeof o === "string") return { error: o };
  if (o.length > 10) return { error: "Use at most 10 operations." };
  if (o.filter((x) => x.kind === "pop").length > 10) return { error: "Use at most 10 pops." };
  return { input: raw };
}
const strip = (removed: Set<number>, extra: Record<string, Tone> = {}) => ({ title: "1 2 3 … (faded: taken out)", rows: [Array.from({ length: 12 }, (_, k) => k + 1)], tones: { ...Object.fromEntries([...removed].filter((x) => x <= 12).map((x) => [`0,${x - 1}`, "discard" as Tone])), ...extra } });
const results = (r: number[]) => ({ title: "popSmallest() returned", entries: r.map((x, k) => [String(k + 1), String(x)] as [string, string]) });

const scanUp: Approach<Input> = {
  id: "scan", name: "Remember what's taken; count up from 1",
  code: `class SmallestInfiniteSet
    removed ← empty set
    function popSmallest()
        x ← 1
        while x is in removed
            x ← x + 1
        add x to removed
        return x
    function addBack(x)
        remove x from removed
`,
  run({ ops }, t) {
    const removed = new Set<number>(), out: number[] = [];
    if (t.record) t.step({ line: 2, array: [], grid: strip(removed), vars: {}, message: "The set starts with every positive whole number. Remember the numbers taken out; to find the smallest still in, count up from 1 past the taken ones." });
    for (const o of parseOps(ops) as Op[]) {
      if (o.kind === "pop") {
        let x = 1; t.op(); while (removed.has(x)) { t.op(); x++; } removed.add(x); out.push(x);
        if (t.record) t.step({ title: `pop: ${x}`, line: 8, array: [], grid: strip(removed, { [`0,${x - 1}`]: "found" }), map: results(out), vars: { op: "pop", returned: x }, message: `pop: count up from 1 past ${x - 1} taken number${x - 1 === 1 ? "" : "s"}; ${x} is the smallest still in. Take it out.` });
      } else {
        t.op(); const had = removed.delete(o.x);
        if (t.record) t.step({ line: 10, array: [], grid: strip(removed, had ? { [`0,${o.x - 1}`]: "found" } : {}), map: results(out), vars: { op: `add ${o.x}` }, message: had ? `add ${o.x}: put it back.` : `add ${o.x}: it was never taken out, so nothing changes.` });
      }
    }
    if (t.record) t.step({ line: 8, array: [], grid: strip(removed), map: results(out), vars: {}, done: "found", message: `Returned ${out.join(", ")}. A pop counts past every taken number: O(numbers taken) each.` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "A counter for the untouched part, a heap for returns",
  code: `class SmallestInfiniteSet
    next ← 1  // every number ≥ next is still in
    heap ← empty min-heap  // added back, below next
    inHeap ← empty set
    function popSmallest()
        if heap not empty
            x ← pop heap; remove x from inHeap
            return x
        next ← next + 1
        return next − 1
    function addBack(x)
        if x < next and x not in inHeap
            push x onto heap; add x to inHeap
`,
  run({ ops }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val < b.val, () => t.op()), inHeap = new Set<number>(), out: number[] = [];
    let next = 1, asked = 0;
    const removed = () => new Set(Array.from({ length: Math.min(next - 1, 12) }, (_, k) => k + 1).filter((x) => !inHeap.has(x)));
    const view = (): TreeData[] => [{ ...heapTree(H.items) }];
    if (t.record) t.step({ line: 2, array: [], grid: strip(removed()), trees: view(), vars: { next }, message: "Everything from next upward has never been touched, so one counter describes it. Numbers below next that come back go into a min-heap. The smallest in the set is the heap's top if there is one (it's below next), otherwise next." });
    for (const o of parseOps(ops) as Op[]) {
      if (o.kind === "pop") {
        let x: number;
        const fromHeap = H.size > 0;
        const ask = t.record && asked < 1 && fromHeap ? (asked++, { ask: { q: `The heap holds ${H.items.map((i) => i.val).join(", ")}, and next is ${next}. What does pop return?`, options: [...new Set([String(H.peek()!.val), String(next), String(Math.max(...H.items.map((i) => i.val)))])], answer: 0 } }) : {};
        if (fromHeap) { x = H.pop()!.val; inHeap.delete(x); } else { t.op(); x = next++; }
        out.push(x);
        if (t.record) t.step({ title: `pop: ${x}`, ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: fromHeap ? 8 : 10, array: [], grid: strip(removed(), { [`0,${x - 1}`]: "found" }), trees: view(), map: results(out), vars: { op: "pop", returned: x, next },
          message: fromHeap ? `pop: the heap has a number that came back, ${x}, smaller than next: return it.` : `pop: the heap is empty, so return next, ${x}, and move next on to ${next}.` });
      } else {
        t.op(); const push = o.x < next && !inHeap.has(o.x);
        if (push) { H.push({ id: `h${o.x}`, val: o.x }); inHeap.add(o.x); }
        if (t.record) t.step({ title: `add ${o.x}`, line: 13, array: [], grid: strip(removed(), push ? { [`0,${o.x - 1}`]: "found" } : {}), trees: view(), map: results(out), vars: { op: `add ${o.x}`, next },
          message: push ? `add ${o.x}: it's below next and not in the heap, so it goes into the heap.` : o.x >= next ? `add ${o.x}: it's ≥ next, so it was never taken out. Nothing to do.` : `add ${o.x}: it's already back in the heap. Nothing to do.` });
      }
    }
    if (t.record) t.step({ line: 10, array: [], grid: strip(removed()), trees: view(), map: results(out), vars: { next }, done: "found", message: `Returned ${out.join(", ")}. Every operation is O(log m) for m numbers added back, however many have been taken.` });
  },
};

export const approaches = { scan: scanUp, heap };
export const growth = measureGrowth(
  [{ approach: scanUp, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ ops: [...Array(n).fill("pop"), "add 1", "pop", "pop"].join(", ") }),
  [8, 16, 32, 64, 128, 256],
);
