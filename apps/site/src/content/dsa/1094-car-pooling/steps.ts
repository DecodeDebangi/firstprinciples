import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

/** Trips flat: people, from, to, ... Each trip carries its people from km `from` up to km `to` (they get off at `to`). */
export type Input = { trips: number[]; capacity: number };
export const example: Input = { trips: [2, 0, 3, 3, 1, 5, 2, 3, 6, 1, 5, 8], capacity: 5 };
export const fields: InputField[] = [
  { key: "trips", label: "trips (people, from, to)", kind: "numbers", max: 21 },
  { key: "capacity", label: "seats", kind: "number" },
];

type Trip = { p: number; a: number; b: number; i: number };
const tripsOf = (v: number[]): Trip[] => Array.from({ length: v.length / 3 }, (_, i) => ({ p: v[3 * i], a: v[3 * i + 1], b: v[3 * i + 2], i }));
const txt = (t: Trip) => `${t.p}: ${t.a}→${t.b}`;

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.trips;
  if (!v.length || v.length % 3) return { error: "Give the trips as people, from, to triples." };
  if (v.length > 21) return { error: "Use at most 7 trips." };
  if (tripsOf(v).some((t) => [t.p, t.a, t.b].some((x) => !Number.isInteger(x)) || t.p < 1 || t.p > 9 || t.a < 0 || t.b > 12 || t.a >= t.b)) return { error: "Each trip needs 1 to 9 people and 0 ≤ from < to ≤ 12." };
  if (!Number.isInteger(raw.capacity) || raw.capacity < 1 || raw.capacity > 30) return { error: "seats must be from 1 to 30." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const kmLabels = (n: number) => Array.from({ length: n }, (_, x) => `km ${x}`);

const count: Approach<Input> = {
  id: "count",
  name: "Count every kilometre",
  code: `function carPooling(trips, capacity)
    load ← array of (last stop + 1), all 0
    for each (people, from, to) in trips
        for x ← from to to - 1
            load[x] += people
    for each x in load
        if x > capacity
            return false
    return true
`,
  run({ trips: raw, capacity }, t) {
    const ts = tripsOf(raw), L = Math.max(...ts.map((x) => x.b));
    const load = Array(L).fill(0);
    t.step({ title: "Start", line: 2, array: [...load], labels: kmLabels(L), vars: { capacity }, message: `One counter per kilometre, 0 to ${L - 1}. Each trip adds its people to every kilometre it covers.` });
    for (const tr of ts) {
      const tones: Record<number, Tone> = {};
      for (let x = tr.a; x < tr.b; x++) { load[x] += tr.p; t.op(); tones[x] = "found"; }
      t.step({ title: `Trip ${tr.i + 1}`, line: 5, array: [...load], labels: kmLabels(L), tones, range: [tr.a, tr.b - 1], vars: { trip: txt(tr) }, message: `${tr.p} people ride from km ${tr.a} to km ${tr.b}: add ${tr.p} to km ${tr.a} through ${tr.b - 1} (${tr.b - tr.a} counters).` });
    }
    for (let x = 0; x < L; x++) {
      t.op();
      if (load[x] > capacity) {
        t.step({ title: "Too full", line: 8, array: [...load], labels: kmLabels(L), tones: { [x]: "miss" }, badge: { at: x, text: `${load[x]} > ${capacity}` }, vars: { answer: "false" }, done: "notfound", message: `At km ${x} there are ${load[x]} people for ${capacity} seats: false. This touched every kilometre of every trip.` });
        return;
      }
    }
    t.step({ title: "Fits", line: 9, array: [...load], labels: kmLabels(L), vars: { answer: "true" }, done: "found", message: `No kilometre has more than ${capacity} people: true. But each trip touched every kilometre it covers: O(n · L).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Sort by pick-up, min-heap of drop-offs",
  code: `function carPooling(trips, capacity)
    sort trips by from
    onboard ← empty min-heap of (to, people)
    riding ← 0
    for each (people, from, to) in trips
        while onboard not empty and
                onboard.top().to ≤ from
            riding -= onboard.popMin().people
        riding += people
        if riding > capacity
            return false
        onboard.push((to, people))
    return true
`,
  run({ trips: raw, capacity }, t) {
    const ts = tripsOf(raw).sort((x, y) => x.a - y.a || x.i - y.i);
    type I = { id: string; val: number; p: number };
    const H = new Heap<I>((x, y) => x.val < y.val, () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `${x.p} ppl`])), label: "on board: min-heap of drop-off km" }];
    const arr = ts.map(txt);
    let riding = 0, asked = 0;
    t.step({ title: "Sort", line: 2, array: arr, labels: ts.map((x) => `trip ${x.i + 1}`), trees: view(), vars: { riding, capacity }, message: `Sort the trips by pick-up km. The heap will hold who is on board, keyed by where they get off, so the next to leave is on top.` });
    for (let j = 0; j < ts.length; j++) {
      const tr = ts[j];
      const gone: string[] = [];
      while (H.size && (t.op(), H.peek()!.val <= tr.a)) { const x = H.pop()!; riding -= x.p; gone.push(`${x.p} at km ${x.val}`); }
      if (gone.length) t.step({ title: `Drop at ${tr.a}`, line: 8, array: arr, tones: { [j]: "compare" }, trees: view(), vars: { riding, capacity }, message: `Before km ${tr.a}, everyone whose drop-off is at or before it gets off: ${gone.join(", ")}. ${riding} still riding.` });
      const before = riding;
      riding += tr.p;
      let ask: Ask = {};
      if (j > 0 && asked < 3) { asked++; const ok = riding <= capacity, opts = ["Yes, they fit", "No, too many"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${before} riding, ${capacity} seats. Can ${tr.p} more get on?`, options: o2, answer: o2.indexOf(opts[ok ? 0 : 1]) } }; }
      if (riding > capacity) {
        t.step({ ...ask, title: "Too full", line: 11, array: arr, tones: { [j]: "miss" }, badge: { at: j, text: `${riding} > ${capacity}` }, trees: view(), vars: { riding, answer: "false" }, done: "notfound", message: `${before} + ${tr.p} = ${riding} people for ${capacity} seats at km ${tr.a}: false.` });
        return;
      }
      H.push({ id: `t${tr.i}`, val: tr.b, p: tr.p });
      t.step({ ...ask, title: `Pick up ${tr.p}`, line: 12, array: arr, tones: { [j]: "found" }, badge: { at: j, text: `${riding} ≤ ${capacity}` }, trees: view({ [`t${tr.i}`]: "found" }), vars: { riding, capacity }, message: `${before} + ${tr.p} = ${riding} ≤ ${capacity}: they fit. Push their drop-off, km ${tr.b}, onto the heap.` });
    }
    t.step({ title: "Fits", line: 13, array: arr, trees: view(), vars: { answer: "true" }, done: "found", message: `Every pick-up fit: true. A sort plus one push and pop per trip: O(n log n), whatever the distances.` });
  },
};

const diff: Approach<Input> = {
  id: "diff",
  name: "Difference array",
  code: `function carPooling(trips, capacity)
    change ← array of (last stop + 1), all 0
    for each (people, from, to) in trips
        change[from] += people  // they get on
        change[to] -= people    // they get off
    riding ← 0
    for each c in change
        riding += c
        if riding > capacity
            return false
    return true
`,
  run({ trips: raw, capacity }, t) {
    const ts = tripsOf(raw), L = Math.max(...ts.map((x) => x.b)) + 1;
    const ch = Array(L).fill(0);
    t.step({ title: "Start", line: 2, array: [...ch], labels: kmLabels(L), vars: { capacity }, message: `Instead of filling every kilometre, record only the changes: +people where a trip starts, −people where it ends.` });
    for (const tr of ts) {
      ch[tr.a] += tr.p; ch[tr.b] -= tr.p; t.op();
      t.step({ title: `Trip ${tr.i + 1}`, line: 5, array: [...ch], labels: kmLabels(L), tones: { [tr.a]: "found", [tr.b]: "compare" }, vars: { trip: txt(tr) }, message: `${tr.p} get on at km ${tr.a} (+${tr.p}) and off at km ${tr.b} (−${tr.p}). Two writes, however long the trip.` });
    }
    let riding = 0, asked = 0;
    for (let x = 0; x < L; x++) {
      const before = riding;
      riding += ch[x]; t.op();
      if (!ch[x]) continue;
      let ask: Ask = {};
      if (asked < 2 && x > 0) { asked++; const opts = [`${riding}`, `${before}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${before} riding, and the change at km ${x} is ${ch[x] > 0 ? "+" : ""}${ch[x]}. How many ride on from km ${x}?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      if (riding > capacity) {
        t.step({ ...ask, title: `Km ${x}: full`, line: 10, array: [...ch], labels: kmLabels(L), tones: { [x]: "miss" }, badge: { at: x, text: `${riding} > ${capacity}` }, range: [0, x], vars: { riding, answer: "false" }, done: "notfound", message: `Running total ${before} ${ch[x] < 0 ? "−" : "+"} ${Math.abs(ch[x])} = ${riding} > ${capacity} seats: false.` });
        return;
      }
      t.step({ ...ask, title: `Km ${x}`, line: 8, array: [...ch], labels: kmLabels(L), tones: { [x]: "found" }, badge: { at: x, text: `${riding}` }, range: [0, x], vars: { riding, capacity }, message: `Running total: ${before} ${ch[x] < 0 ? "−" : "+"} ${Math.abs(ch[x])} = ${riding} riding from km ${x}${riding <= capacity ? `, within ${capacity}` : ""}.` });
    }
    t.step({ title: "Fits", line: 11, array: [...ch], labels: kmLabels(L), vars: { answer: "true" }, done: "found", message: `The running total never passed ${capacity}: true. Two writes per trip and one pass over the stops: O(n + L).` });
  },
};

export const approaches = { count, heap, diff };

export const growth = measureGrowth(
  [{ approach: count, slot: 1 }, { approach: heap, slot: 2 }, { approach: diff, slot: 3 }],
  (n) => ({ trips: Array.from({ length: n }, (_, i) => [1, i % 4, n + (i % 4)]).flat(), capacity: 1000 }),
  [8, 16, 32, 64],
);
