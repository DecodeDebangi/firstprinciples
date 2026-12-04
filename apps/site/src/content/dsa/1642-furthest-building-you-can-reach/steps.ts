import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { heights: number[]; bricks: number; ladders: number };
export const example: Input = { heights: [3, 8, 6, 11, 12, 20, 18, 21], bricks: 7, ladders: 2 };
export const fields: InputField[] = [{ key: "heights", label: "heights", kind: "numbers" }, { key: "bricks", label: "bricks", kind: "number" }, { key: "ladders", label: "ladders", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (raw.heights.length < 2 || raw.heights.length > 12) return { error: "Give 2 to 12 heights." };
  if (raw.heights.some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Use heights from 1 to 99." };
  if (!Number.isInteger(raw.bricks) || raw.bricks < 0 || raw.bricks > 999) return { error: "Use 0 to 999 bricks." };
  if (!Number.isInteger(raw.ladders) || raw.ladders < 0 || raw.ladders > 10) return { error: "Use 0 to 10 ladders." };
  return { input: raw };
}

/** Can buildings 0..mid all be reached? Ladders on the biggest climbs, bricks on the rest. */
const canReach = (h: number[], bricks: number, ladders: number, mid: number, t: { op: (n?: number) => void }) => {
  const climbs: number[] = []; for (let i = 0; i < mid; i++) { t.op(); if (h[i + 1] > h[i]) climbs.push(h[i + 1] - h[i]); }
  climbs.sort((a, b) => { t.op(); return a - b; });
  let need = 0; for (let k = 0; k < climbs.length - ladders; k++) need += climbs[k];
  return { ok: need <= bricks, climbs, need };
};

const binary: Approach<Input> = {
  id: "binary", name: "Binary search the answer, sorting climbs each time",
  code: `function furthestBuilding(heights, bricks, ladders)
    lo, hi ← 0, length(heights) − 1
    while lo < hi
        mid ← floor((lo + hi + 1) / 2)
        climbs ← the climbs before mid, sorted
        rest ← sum of all but the biggest ladders
        if rest ≤ bricks
            lo ← mid
        else
            hi ← mid − 1
    return lo
`,
  run({ heights: h, bricks, ladders }, t) {
    let lo = 0, hi = h.length - 1;
    if (t.record) t.step({ line: 2, array: h, vars: { lo, hi }, message: "If you could look ahead, ladders belong on the biggest climbs and bricks on the rest. So guess how far you get (binary search), and check each guess by sorting the climbs up to it." });
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2), r = canReach(h, bricks, ladders, mid, t);
      if (t.record) t.step({ line: r.ok ? 8 : 10, array: h, range: [0, mid], pointers: { lo, hi, mid }, vars: { mid, climbs: r.climbs.join(", ") || "none", "bricks needed": r.need },
        message: `Can building ${mid} be reached? Its climbs, sorted: ${r.climbs.join(", ") || "none"}. Ladders take the biggest ${Math.min(ladders, r.climbs.length)}; the rest need ${r.need} bricks${r.ok ? `, and there are ${bricks}: yes` : `, more than ${bricks}: no`}.` });
      if (r.ok) lo = mid; else hi = mid - 1;
    }
    if (t.record) t.step({ line: 11, array: h, pointers: { lo }, vars: { answer: lo }, done: "found", message: `Building ${lo}. Each guess sorts up to n climbs: O(n log² n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap", name: "Ladders on the biggest climbs so far, in a heap",
  code: `function furthestBuilding(heights, bricks, ladders)
    heap ← empty min-heap  // climbs given ladders
    for i from 0 to length(heights) − 2
        d ← heights[i + 1] − heights[i]
        if d > 0
            push d onto heap  // a ladder, for now
            if size(heap) > ladders
                bricks ← bricks − pop heap
                if bricks < 0
                    return i
    return length(heights) − 1
`,
  run({ heights: h, bricks: b0, ladders }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((p, q) => p.val < q.val, () => t.op());
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    let bricks = b0, asked = 0;
    if (t.record) t.step({ line: 2, array: h, trees: view(), vars: { bricks, ladders }, message: `Walk forward giving every climb a ladder, for now. The heap holds the climbs that have ladders. When there are more climbs than ladders, take the ladder back from the smallest of them and pay for that one in bricks instead.` });
    for (let i = 0; i + 1 < h.length; i++) {
      t.op();
      const d = h[i + 1] - h[i];
      if (d <= 0) { if (t.record) t.step({ line: 5, array: h, pointers: { i }, tones: { [i]: "settled", [i + 1]: "found" }, trees: view(), vars: { step: `${h[i]} → ${h[i + 1]}`, bricks }, message: `${h[i]} → ${h[i + 1]} is not a climb: walk on for free.` }); continue; }
      const it = { id: `c${i}`, val: d }; H.push(it);
      if (H.size <= ladders) { if (t.record) t.step({ line: 6, array: h, pointers: { i }, tones: { [i]: "settled", [i + 1]: "found" }, trees: view({ [it.id]: "found" }), vars: { climb: d, bricks, "ladders used": H.size }, message: `Climb of ${d}: use a ladder (${H.size} of ${ladders} in use).` }); continue; }
      const small = H.peek()!;
      const ask = t.record && asked < 2 ? (asked++, { ask: { q: `A climb of ${d} needs a ladder, but all ${ladders} are in use on climbs ${H.items.filter((x) => x.id !== it.id).map((x) => x.val).join(", ")}. Which climb should be paid for in bricks?`, options: [...new Set([String(small.val), String(d), String(Math.max(...H.items.map((x) => x.val)))])], answer: 0 } }) : {};
      const x = H.pop()!; bricks -= x.val;
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: bricks < 0 ? 10 : 8, array: h, pointers: { i }, tones: { [i]: "settled", [i + 1]: bricks < 0 ? "miss" : "found" }, trees: view(), vars: { climb: d, "paid in bricks": x.val, bricks },
        message: bricks < 0 ? `Climb of ${d}: one climb too many for the ladders, and the smallest, ${x.val}, costs more bricks than are left. Stuck at building ${i}.` : `Climb of ${d}: more climbs than ladders. The smallest climb with a ladder is ${x.val}${x.id === it.id ? " (this one)" : ""}: pay for it with ${x.val} brick${x.val === 1 ? "" : "s"} instead (${bricks} left) and move its ladder.` });
      if (bricks < 0) { if (t.record) t.step({ line: 10, array: h, pointers: { i }, vars: { answer: i }, done: "found", message: `Building ${i} is the furthest. One pass, each climb pushed and popped at most once: O(n log L), with L ladders.` }); return; }
    }
    if (t.record) t.step({ line: 11, array: h, trees: view(), vars: { answer: h.length - 1, bricks }, done: "found", message: `The last building, ${h.length - 1}, is reachable. One pass, with a heap of at most L + 1 climbs: O(n log L).` });
  },
};

export const approaches = { binary, heap };
export const growth = measureGrowth(
  [{ approach: binary, slot: 1 }, { approach: heap, slot: 3 }],
  (n) => ({ heights: Array.from({ length: n }, (_, k) => 1 + ((k * 37) % 50) + k), bricks: n * 4, ladders: 3 }),
  [8, 16, 32, 64, 128, 256],
);
