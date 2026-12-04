import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { tasks: string; n: number };
export const example: Input = { tasks: "AAAABBC", n: 2 };
export const fields: InputField[] = [{ key: "tasks", label: "tasks (letters)", kind: "text" }, { key: "n", label: "n (gap)", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  const s = raw.tasks.toUpperCase();
  if (!/^[A-Z]{1,12}$/.test(s)) return { error: "Use 1 to 12 task letters A to Z." };
  if (!Number.isInteger(raw.n) || raw.n < 0 || raw.n > 4) return { error: "Use a gap n from 0 to 4." };
  return { input: { tasks: s, n: raw.n } };
}
const countOf = (s: string) => { const c = new Map<string, number>(); for (const x of s) c.set(x, (c.get(x) ?? 0) + 1); return c; };

const simulate: Approach<Input> = {
  id: "simulate", name: "Run the clock: always the task with the most left",
  code: `function leastInterval(tasks, n)
    heap ← max-heap of how many of each task remain
    waiting ← empty queue  // (count, ready time)
    time ← 0
    while heap or waiting not empty
        time ← time + 1
        if heap not empty
            c ← pop heap − 1  // most remaining runs
            if c > 0
                waiting.add((c, time + n))
        if waiting's front is ready at time
            push the front's count back onto heap
    return time
`,
  run({ tasks, n }, t) {
    const c = countOf(tasks);
    type I = { id: string; val: string; ch: string; left: number };
    const H = new Heap<I>((p, q) => p.left > q.left || (p.left === q.left && p.ch < q.ch), () => t.op());
    H.heapify([...c].map(([ch, k]) => ({ id: `t${ch}`, val: `${ch} ${k}`, ch, left: k })));
    const waiting: { it: I; ready: number }[] = [], slots: string[] = [];
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items.map((x) => ({ ...x, val: `${x.ch} ${x.left}` }))), tones: tn }];
    const timeline = () => ({ title: "timeline", rows: [slots.length ? slots : [""]], colLabels: slots.map((_, k) => k + 1) });
    const q = () => waiting.map((w) => `${w.it.ch} ${w.it.left} (ready after ${w.ready})`);
    let time = 0, asked = 0;
    if (t.record) t.step({ line: 2, array: [], trees: view(), grid: timeline(), stack: [], stackTitle: "cooling down", vars: { n }, message: `Each time unit runs one task or sits idle, and the same task needs at least ${n} other units between runs. Greedy: at each tick, run the task with the most copies left, since it's the one that could force idles later.` });
    while (H.size || waiting.length) {
      time++; t.op();
      let ran = "idle";
      if (H.size) {
        const top = H.peek()!;
        const ask = t.record && asked < 1 && H.size > 1 ? (asked++, { ask: { q: `Time ${time}: tasks ready to run have ${H.items.map((x) => `${x.ch} ${x.left}`).join(", ")} left. Which runs?`, options: [...new Set([top.ch, ...H.items.map((x) => x.ch)])].slice(0, 3), answer: 0 } }) : {};
        const x = H.pop()!; x.left--; ran = x.ch;
        if (x.left > 0) waiting.push({ it: x, ready: time + n });
        slots.push(ran);
        if (waiting.length && waiting[0].ready === time) H.push(waiting.shift()!.it);
        if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 8, array: [], trees: view(), grid: timeline(), stack: q(), stackTitle: "cooling down", vars: { time, ran },
          message: `Time ${time}: run ${ran}${x.left ? `; ${x.left} left, cooling down until after time ${time + n}` : ", its last copy"}.` });
      } else {
        slots.push("idle");
        if (waiting.length && waiting[0].ready === time) H.push(waiting.shift()!.it);
        if (t.record) t.step({ line: 6, array: [], trees: view(), grid: timeline(), stack: q(), stackTitle: "cooling down", vars: { time, ran: "idle" }, message: `Time ${time}: every remaining task is cooling down, so this unit is idle.` });
      }
    }
    if (t.record) t.step({ line: 13, array: [], trees: view(), grid: timeline(), stack: [], stackTitle: "cooling down", vars: { answer: time }, done: "found", message: `${time} time units. The clock ticks once per unit, idle or not, so this costs O(answer · log 26).` });
  },
};

const formula: Approach<Input> = {
  id: "formula", name: "Count the frames around the most frequent task",
  code: `function leastInterval(tasks, n)
    count ← how many of each task
    top ← the largest count
    ties ← how many tasks have that count
    frames ← (top − 1) × (n + 1) + ties
    return max(frames, length(tasks))
`,
  run({ tasks, n }, t) {
    const c = countOf(tasks); t.op(tasks.length);
    const top = Math.max(...c.values()), ties = [...c.values()].filter((x) => x === top).length;
    const lead = [...c].filter(([, k]) => k === top).map(([ch]) => ch);
    const frames = (top - 1) * (n + 1) + ties, ans = Math.max(frames, tasks.length);
    const rows: string[][] = Array.from({ length: top - 1 }, () => Array(n + 1).fill("·"));
    rows.forEach((r) => lead.forEach((ch, k) => { if (k < r.length) r[k] = ch; }));
    rows.push(lead.map((ch) => ch));
    if (t.record) t.step({ line: 4, array: [], grid: { title: "frames", rows }, map: { title: "count", entries: [...c].map(([k, v]) => [k, String(v)] as [string, string]) }, vars: { top, ties },
      message: `The most frequent task, ${lead.join(", ")}, appears ${top} times. Its copies need ${n} units between them, so they mark out ${top - 1} frames of ${n + 1} units, plus a last row for the task${ties > 1 ? "s" : ""} tied for most.` });
    if (t.record) t.step({ ask: { q: `${top - 1} frames of ${n + 1}, plus ${ties} at the end. If there are more tasks than ${frames} slots, what's the answer?`, options: ["The number of tasks: no idles needed", String(frames), String(frames + 1)].filter((x, i, a) => a.indexOf(x) === i), answer: 0 }, line: 6, array: [], grid: { title: "frames", rows }, vars: { frames, tasks: tasks.length, answer: ans }, done: "found",
      message: `(${top} − 1) × (${n} + 1) + ${ties} = ${frames}. The other tasks fill the dots; if they overflow, there are no idles at all and the answer is just the number of tasks, ${tasks.length}. Answer: ${ans}. Counting is O(n).` });
  },
};

export const approaches = { simulate, formula };
export const growth = measureGrowth(
  [{ approach: simulate, slot: 1 }, { approach: formula, slot: 3 }],
  (k) => ({ tasks: Array.from({ length: k }, (_, j) => "ABCD"[j % 4] ).join("") + "A".repeat(k), n: 3 }),
  [8, 16, 32, 64, 128, 256],
);
