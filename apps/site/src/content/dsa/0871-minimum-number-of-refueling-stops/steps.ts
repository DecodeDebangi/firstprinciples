import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { target: number; startFuel: number; stations: string };
export const example: Input = { target: 50, startFuel: 15, stations: "10 10, 20 25, 35 5, 40 10" };
export const fields: InputField[] = [{ key: "target", label: "target", kind: "number" }, { key: "startFuel", label: "start fuel", kind: "number" }, { key: "stations", label: "stations (position fuel)", kind: "raw" }];
export const parseS = (s: string) => s.split(/[,;\n]+/).map((x) => x.trim().split(/\s+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isInteger)) as [number, number][];
export function prepare(raw: Input): Prepared<Input> {
  const st = parseS(raw.stations), parts = raw.stations.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  if (!Number.isInteger(raw.target) || raw.target < 1 || raw.target > 999) return { error: "Use a target from 1 to 999." };
  if (!Number.isInteger(raw.startFuel) || raw.startFuel < 1 || raw.startFuel > 999) return { error: "Use start fuel from 1 to 999." };
  if (st.length !== parts.length || st.length > 8) return { error: 'Give up to 8 stations like "10 60": a position, a space, its fuel.' };
  if (st.some(([p, f], i) => p <= 0 || p >= raw.target || f < 1 || (i && st[i - 1][0] >= p))) return { error: "Stations must be in increasing order, between 0 and the target, with fuel of at least 1." };
  return { input: raw };
}
const labels = (st: [number, number][]) => st.map(([p, f]) => `${p}:${f}`);

const dp: Approach<Input> = {
  id: "dp", name: "A table: the furthest reach with t stops",
  code: `function minRefuelStops(target, startFuel, stations)
    // far[t]: furthest reach with t stops
    far ← list of n + 1 zeros
    far[0] ← startFuel
    for i from 0 to n − 1
        (pos, fuel) ← stations[i]
        for t from i down to 0
            if far[t] ≥ pos  // can stop here
                far[t + 1] ← max(far[t + 1],
                                 far[t] + fuel)
    return least t with far[t] ≥ target, or −1
`,
  run({ target, startFuel, stations }, t) {
    const st = parseS(stations), n = st.length, far = Array(n + 1).fill(0); far[0] = startFuel;
    const g = () => ({ title: "far[t]: furthest reach with t stops", rows: [far], colLabels: far.map((_, k) => k) });
    if (t.record) t.step({ line: 4, array: labels(st), grid: g(), vars: { target }, message: "far[t] is the furthest you can get using exactly t stops. Go through the stations in order; each one can be the next stop for any plan that reaches it." });
    st.forEach(([pos, fuel], i) => {
      for (let k = i; k >= 0; k--) { t.op(); if (far[k] >= pos) far[k + 1] = Math.max(far[k + 1], far[k] + fuel); }
      if (t.record) t.step({ line: 9, array: labels(st), tones: { [i]: "active" }, grid: g(), vars: { station: `${pos}:${fuel}` }, message: `Station at ${pos} with ${fuel}: every plan that reaches ${pos} may stop here, reaching ${fuel} further.` });
    });
    const ans = far.findIndex((x) => x >= target);
    if (t.record) t.step({ line: 11, array: labels(st), grid: g(), vars: { answer: ans }, done: ans >= 0 ? "found" : "notfound", message: ans >= 0 ? `far[${ans}] reaches ${target}: ${ans} stop${ans === 1 ? "" : "s"}. Every station updates every stop count: O(n²).` : `No number of stops reaches ${target}: −1.` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Drive, and refuel in hindsight from the biggest station passed",
  code: `function minRefuelStops(target, startFuel, stations)
    heap ← empty max-heap  // stations passed
    reach, stops, i ← startFuel, 0, 0
    while reach < target
        while i < n and stations[i].pos ≤ reach
            push stations[i].fuel onto heap
            i ← i + 1
        if heap is empty
            return −1
        reach ← reach + pop heap  // biggest passed
        stops ← stops + 1
    return stops
`,
  run({ target, startFuel, stations }, t) {
    const st = parseS(stations);
    type I = { id: string; val: number };
    const H = new Heap<I>((p, q) => p.val > q.val, () => t.op());
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    let reach = startFuel, stops = 0, i = 0, asked = 0; const used: number[] = [];
    const tones = () => Object.fromEntries(st.flatMap((_, k): [number, Tone][] => (used.includes(k) ? [[k, "found"]] : k < i ? [[k, "settled"]] : [])));
    if (t.record) t.step({ line: 3, array: labels(st), trees: view(), vars: { reach, stops }, message: `Drive as far as the fuel allows, without stopping. Every station passed goes into a max-heap. Only when the fuel runs out, decide that you did stop at one of them, and pick the biggest: it pushes the reach furthest.` });
    while (reach < target) {
      const added: number[] = [];
      while (i < st.length && st[i][0] <= reach) { t.op(); H.push({ id: `s${i}`, val: st[i][1] }); added.push(i); i++; }
      if (!H.size) { if (t.record) t.step({ line: 9, array: labels(st), tones: tones(), trees: view(), vars: { reach, answer: -1 }, done: "notfound", message: `Out of fuel at ${reach} with no station passed to fall back on: the target can't be reached. −1.` }); return; }
      const top = H.peek()!;
      const ask = t.record && asked < 2 ? (asked++, { ask: { q: `Out of fuel at ${reach}. Passed stations still unused hold ${H.items.map((x) => x.val).join(", ")}. Which one should have been a stop?`, options: [...new Set([String(top.val), String(Math.min(...H.items.map((x) => x.val))), String(st[i - 1]?.[1] ?? top.val)])], answer: 0 } }) : {};
      const x = H.pop()!; used.push(Number(x.id.slice(1))); reach += x.val; stops++;
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 10, array: labels(st), tones: tones(), trees: view(), vars: { reach, stops },
        message: `${added.length ? `Passing ${added.map((k) => `the station at ${st[k][0]}`).join(" and ")}, add ${added.length === 1 ? "it" : "them"} to the heap. ` : ""}The fuel runs out at ${reach - x.val}: count a stop at the biggest station passed, ${x.val}, so the reach becomes ${reach}.` });
    }
    if (t.record) t.step({ line: 12, array: labels(st), tones: tones(), trees: view(), vars: { reach, answer: stops }, done: "found", message: `Reached ${target} with ${stops} stop${stops === 1 ? "" : "s"}. Each station is pushed and popped at most once: O(n log n).` });
  },
};

export const approaches = { dp, heap };
export const growth = measureGrowth(
  [{ approach: dp, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ target: 10 * n + 10, startFuel: 10, stations: Array.from({ length: n }, (_, k) => `${10 * k + 5} ${10 + (k % 3) * 5}`).join(", ") }),
  [8, 16, 32, 64, 128, 256],
);
