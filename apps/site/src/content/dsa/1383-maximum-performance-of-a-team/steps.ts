import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { speed: number[]; efficiency: number[]; k: number };
export const example: Input = { speed: [5, 2, 8, 1, 6], efficiency: [3, 7, 2, 9, 4], k: 2 };
export const fields: InputField[] = [
  { key: "speed", label: "speed", kind: "numbers" },
  { key: "efficiency", label: "efficiency", kind: "numbers" },
  { key: "k", label: "team size at most k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { speed, efficiency, k } = raw, n = speed.length;
  if (!n || n > 8) return { error: "Give 1 to 8 engineers so the heap fits." };
  if (efficiency.length !== n) return { error: "Give one efficiency per speed." };
  if ([...speed, ...efficiency].some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Use whole numbers from 1 to 99." };
  if (!Number.isInteger(k) || k < 1 || k > n) return { error: `k must be from 1 to ${n}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type E = { s: number; e: number; i: number };
const P = 1_000_000_007n;
const byEff = (speed: number[], eff: number[]): E[] => speed.map((s, i) => ({ s, e: eff[i], i })).sort((a, b) => b.e - a.e || a.i - b.i);
const labelsOf = (es: E[]) => es.map((x) => `eff ${x.e}`);

const resort: Approach<Input> = {
  id: "resort",
  name: "Fastest picks for each minimum",
  code: `function maxPerformance(n, speed, efficiency, k)
    sort engineers by efficiency, highest first
    best ← 0
    for p ← 0 to n - 1  // p: lowest efficiency
        others ← speeds of engineers 0 to p - 1
        sort others from fastest to slowest
        total ← speed of p + first k - 1 of others
        best ← max(best, total × efficiency of p)
    return best mod 1e9 + 7
`,
  run({ speed, efficiency, k }, t) {
    const es = byEff(speed, efficiency);
    t.step({ title: "Sort", line: 2, array: es.map((x) => x.s), labels: labelsOf(es), vars: { k }, message: `Speeds, sorted by efficiency from highest to lowest. A team's efficiency is its lowest one, so try each engineer as that lowest member.` });
    let best = 0;
    es.forEach((x, p) => {
      const others = es.slice(0, p).sort((a, b) => b.s - a.s);
      t.op(); for (let c = 1; c < others.length; c++) t.op();
      const pick = others.slice(0, k - 1);
      const total = x.s + pick.reduce((a, y) => a + y.s, 0), perf = total * x.e;
      const tones: Record<number, Tone> = { [p]: "found" };
      for (const y of pick) tones[es.indexOf(y)] = "settled";
      for (let q = p + 1; q < es.length; q++) tones[q] = "discard";
      const was = best; best = Math.max(best, perf);
      t.step({ title: `Lowest ${x.e}`, line: 8, array: es.map((y) => y.s), labels: labelsOf(es), tones, badge: { at: p, text: `${total} × ${x.e}` }, vars: { total, best },
        message: `With efficiency ${x.e} as the lowest, take speed ${x.s}${pick.length ? ` plus the fastest ${pick.length} of those before it (${pick.map((y) => y.s).join(", ")})` : ""}: ${total} × ${x.e} = ${perf}${perf > was ? `, a new best` : `, not better than ${was}`}.` });
    });
    const ans = Number(BigInt(best) % P);
    t.step({ title: "Answer", line: 9, array: es.map((y) => y.s), labels: labelsOf(es), vars: { answer: ans }, done: "found", message: `The best team performance is ${ans}. But each engineer re-sorted everyone before them: O(n² log n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Min-heap of the k fastest",
  code: `function maxPerformance(n, speed, efficiency, k)
    sort engineers by efficiency, highest first
    team ← empty min-heap of speeds, total ← 0
    best ← 0
    for each engineer (s, e) in that order
        team.push(s), total += s
        if size of team > k
            total -= team.popMin()  // the slowest
        best ← max(best, total × e)
    return best mod 1e9 + 7
`,
  run({ speed, efficiency, k }, t) {
    const es = byEff(speed, efficiency);
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.id < b.id), () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: `team: min-heap of speeds (at most ${k})` }];
    t.step({ title: "Sort", line: 2, array: es.map((x) => x.s), labels: labelsOf(es), trees: view(), vars: { k }, message: `Go from highest efficiency to lowest. Each new engineer is the lowest so far, so they set the team's efficiency; the heap keeps the ${k} fastest seen.` });
    let total = 0, best = 0, asked = 0;
    es.forEach((x, p) => {
      const id = `e${x.i}`;
      let ask: Ask = {};
      const after = [...H.items.map((y) => y.val), x.s].sort((a, b) => a - b);
      if (H.size === k && asked < 3) { asked++; const out = after[0], other = after.find((v) => v !== out); if (other !== undefined) { const opts = [`${out}`, `${other}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The team is full. Speed ${x.s} joins: which speed leaves?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
      H.push({ id, val: x.s }); total += x.s;
      let gone: I | null = null;
      if (H.size > k) { gone = H.pop()!; total -= gone.val; }
      const perf = total * x.e, was = best; best = Math.max(best, perf);
      const tones: Record<number, Tone> = { [p]: "found" };
      for (let q = 0; q < p; q++) tones[q] = H.items.some((y) => y.id === `e${es[q].i}`) ? "settled" : "discard";
      if (gone && gone.id === id) tones[p] = "discard";
      t.step({ ...ask, title: `Eff ${x.e}`, line: gone ? 8 : 9, array: es.map((y) => y.s), labels: labelsOf(es), tones, badge: { at: p, text: `${total} × ${x.e}` }, trees: view(H.items.some((y) => y.id === id) ? { [id]: "found" } : {}), vars: { total, best },
        message: `Add speed ${x.s}${gone ? `; the team is over ${k}, so drop the slowest, ${gone.val}` : ""}. Total speed ${total} × efficiency ${x.e} = ${perf}${perf > was ? ", a new best" : `, not better than ${was}`}.` });
    });
    const ans = Number(BigInt(best) % P);
    t.step({ title: "Answer", line: 10, array: es.map((y) => y.s), labels: labelsOf(es), trees: view(), vars: { answer: ans }, done: "found", message: `The best team performance is ${ans}. One sort, then one push and at most one pop per engineer: O(n log n).` });
  },
};

export const approaches = { resort, heap };

export const growth = measureGrowth(
  [{ approach: resort, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ speed: Array.from({ length: n }, (_, i) => (i * 7) % 13 + 1), efficiency: Array.from({ length: n }, (_, i) => n - i), k: Math.max(1, n >> 1) }),
  [8, 16, 32, 64],
);
