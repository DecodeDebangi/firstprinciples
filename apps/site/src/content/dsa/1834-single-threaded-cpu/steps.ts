import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { tasks: string };
export const example: Input = { tasks: "2 3, 1 4, 5 2, 3 1, 6 2" };
export const fields: InputField[] = [{ key: "tasks", label: "tasks (arrives, takes)", kind: "raw" }];
export const parseT = (s: string) => s.split(/[,;\n]+/).map((x) => x.trim().split(/\s+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isInteger)) as [number, number][];
export function prepare(raw: Input): Prepared<Input> {
  const t = parseT(raw.tasks), parts = raw.tasks.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  if (!t.length || t.length !== parts.length || t.length > 8) return { error: 'Give 1 to 8 tasks like "2 3": when it arrives, then how long it takes.' };
  if (t.some(([e, p]) => e < 1 || e > 50 || p < 1 || p > 20)) return { error: "Use arrival times from 1 to 50 and lengths from 1 to 20." };
  return { input: raw };
}
const labels = (t: [number, number][]) => t.map(([e, p], i) => `${i}: ${e}/${p}`);
const list = (a: number[]) => `[${a.join(", ")}]`;

const scan: Approach<Input> = {
  id: "scan", name: "Each time, scan for the shortest waiting task",
  code: `function getOrder(tasks)
    out ← []
    while length(out) < n
        ready ← unfinished tasks that have arrived
        if ready is empty
            time ← the next arrival time
        else
            j ← the ready task that takes least time
                (smallest index on a tie)
            time ← time + its processing time
            out.push(j)
    return out
`,
  run({ tasks }, t) {
    const T = parseT(tasks), n = T.length, out: number[] = [], done = new Set<number>();
    let time = 0;
    if (t.record) t.step({ line: 2, array: labels(T), vars: { time }, message: "The CPU runs one task at a time to the end. Whenever it's free, it picks, among the tasks that have arrived, the one that takes least time (smallest index on a tie); if none has arrived, it waits. The direct way scans every task each time." });
    while (out.length < n) {
      let j = -1;
      for (let k = 0; k < n; k++) { t.op(); if (!done.has(k) && T[k][0] <= time && (j < 0 || T[k][1] < T[j][1] || (T[k][1] === T[j][1] && k < j))) j = k; }
      if (j < 0) { time = Math.min(...T.filter((_, k) => !done.has(k)).map((x) => x[0])); if (t.record) t.step({ line: 6, array: labels(T), vars: { time }, message: `Nothing has arrived: the CPU waits until time ${time}.` }); continue; }
      time += T[j][1]; out.push(j); done.add(j);
      if (t.record) t.step({ line: 11, array: labels(T), tones: { ...Object.fromEntries([...done].map((k) => [k, "settled" as Tone])), [j]: "found" }, vars: { time, out: list(out) }, message: `Scan all ${n} tasks: the shortest that has arrived is task ${j} (takes ${T[j][1]}). Run it; the time is now ${time}.` });
    }
    if (t.record) t.step({ line: 12, array: labels(T), vars: { out: list(out) }, done: "found", message: `Order: ${list(out)}. Every choice scanned all n tasks: O(n²).` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Sort by arrival, keep the waiting tasks in a heap",
  code: `function getOrder(tasks)
    order ← task indices sorted by arrival time
    heap ← empty min-heap  // (time it takes, index)
    time, i, out ← 0, 0, []
    while length(out) < n
        if heap empty and order[i] arrives later
            time ← arrival of order[i]  // idle
        while i < n and arrival of order[i] ≤ time
            push (its processing time, order[i])
            i ← i + 1
        (p, j) ← pop heap
        time ← time + p
        out.push(j)
    return out
`,
  run({ tasks }, t) {
    const T = parseT(tasks), n = T.length, order = T.map((_, k) => k).sort((a, b) => { t.op(); return T[a][0] - T[b][0] || a - b; });
    type I = { id: string; val: string; p: number; j: number };
    const H = new Heap<I>((a, b) => a.p < b.p || (a.p === b.p && a.j < b.j), () => t.op());
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    const out: number[] = []; let time = 0, i = 0, asked = 0;
    if (t.record) t.step({ line: 3, array: labels(T), trees: view(), vars: { time }, message: "Sort the tasks by arrival. Then a pointer adds tasks to a min-heap as they arrive, ordered by how long they take, then by index. Whenever the CPU is free, the task to run is the heap's top." });
    while (out.length < n) {
      if (!H.size && time < T[order[i]][0]) time = T[order[i]][0];
      const added: number[] = [];
      while (i < n && T[order[i]][0] <= time) { const j = order[i]; H.push({ id: `t${j}`, val: `t${j}: ${T[j][1]}`, p: T[j][1], j }); added.push(j); i++; }
      const top = H.peek()!;
      const ask = t.record && asked < 2 && H.size > 1 ? (asked++, { ask: { q: `At time ${time} the waiting tasks take ${H.items.map((x) => `t${x.j}: ${x.p}`).join(", ")}. Which runs next?`, options: [...new Set([`t${top.j}`, ...H.items.map((x) => `t${x.j}`)])].slice(0, 3), answer: 0 } }) : {};
      const x = H.pop()!; time += x.p; out.push(x.j);
      if (t.record) t.step({ title: `Run task ${x.j}`, ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 13, array: labels(T), tones: { ...Object.fromEntries(out.map((k) => [k, "settled" as Tone])), [x.j]: "found" }, trees: view(), vars: { time, out: list(out) },
        message: `${added.length ? `Task${added.length === 1 ? "" : "s"} ${added.join(", ")} arrived and join${added.length === 1 ? "s" : ""} the heap. ` : ""}Run the top, task ${x.j} (takes ${x.p}); the time is now ${time}.` });
    }
    if (t.record) t.step({ line: 14, array: labels(T), trees: view(), vars: { out: list(out) }, done: "found", message: `Order: ${list(out)}. Sorting, then each task pushed and popped once: O(n log n).` });
  },
};

export const approaches = { scan, heap };
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ tasks: Array.from({ length: n }, (_, k) => `${1 + ((k * 7) % n)} ${1 + ((k * 3) % 5)}`).join(", ") }),
  [8, 16, 32, 64, 128, 256],
);
