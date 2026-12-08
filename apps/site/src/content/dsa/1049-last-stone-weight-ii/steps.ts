import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { stones: number[] };
export const example: Input = { stones: [4, 7, 2, 6] };
export const fields: InputField[] = [{ key: "stones", label: "stone weights", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.stones;
  if (s.length < 1 || s.length > 4) return { error: "Use 1 to 4 stones: 5 already makes the plain recursion 63 calls." };
  if (s.some((x) => !Number.isInteger(x) || x < 1 || x > 12)) return { error: "Use whole weights from 1 to 12." };
  return { input: { stones: [...s] } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const panel = (stones: number[], i: number) => ({ title: "stones", rows: [stones], colLabels: stones.map((_, k) => k), tones: i < stones.length ? { [`0,${i}`]: "active" as Tone } : {} });
const signed = (d: number) => (d > 0 ? `+${d}` : String(d));

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: each stone into pile A or pile B",
  code: `function lastStoneWeightII(stones)
    return best(0, 0)
function best(i, diff)  // diff: pile A − pile B
    if i = length(stones)
        return |diff|
    a ← best(i + 1, diff + stones[i])  // into A
    b ← best(i + 1, diff - stones[i])  // into B
    return min(a, b)
`,
  run({ stones }, t) {
    const n = stones.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number, d: number): number => {
      const id = tree.add(parent, i === 0 ? "start" : signed(d));
      label.set(id, `best(${i}, ${d})`);
      if (i === n) {
        tree.log({ id, kind: "solution", line: 5, title: `Left: ${Math.abs(d)}`, note: String(Math.abs(d)), grid: panel(stones, n), vars: { i, diff: d, returns: Math.abs(d) },
          message: `Every stone has a pile. The piles differ by ${Math.abs(d)}, so smashing them down leaves a stone of ${Math.abs(d)}${d === 0 ? ", or nothing" : ""}.` });
        return Math.abs(d);
      }
      const key = `${i},${d}`, again = seen.has(key);
      seen.add(key);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `Stone ${stones[i]}`, grid: panel(stones, i), vars: { i, diff: d },
        message: `${again ? `best(${i}, ${d}) again: the same stones left and the same difference, worked out from scratch. ` : ""}Stone ${stones[i]} goes into pile A (difference ${signed(d + stones[i])}) or pile B (difference ${signed(d - stones[i])}). Try both.` });
      const a = go(id, i + 1, d + stones[i]);
      const b = go(id, i + 1, d - stones[i]);
      const v = Math.min(a, b);
      let ask: Ask = {};
      if (asked < 2 && a !== b) {
        asked++;
        const o = [`${v}`, `${Math.max(a, b)}`];
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Stone ${stones[i]} into A leaves at best ${a}; into B, ${b}. What does best(${i}, ${d}) return?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      tree.log({ id, kind: "call", line: 8, title: `best(${i}, ${d}) = ${v}`, note: String(v), ...ask, grid: panel(stones, i), vars: { i, diff: d, returns: v },
        message: `Pile A gives ${a}, pile B gives ${b}. Keep the smaller: ${v}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: panel(stones, 0), vars: { total: sum(stones) },
        message: `Smashing two stones leaves their difference, so in the end every stone has been added or taken away: it's as if the stones were split into two piles, and what's left is the difference between them. Try every split. Each node shows pile A − pile B so far.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans }, done: "found",
        message: `The best split leaves ${ans}. That took ${tree.nodes.length} calls: every stone doubles the number of splits, so it's O(2ⁿ)${repeats ? `, and ${repeats} call${repeats === 1 ? " was" : "s were"} a repeat (red)` : ""}.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const sums: Approach<Input> = {
  id: "sums",
  name: "Find the pile closest to half the total",
  code: `function lastStoneWeightII(stones)
    total ← sum of stones
    half ← floor(total / 2)
    can ← array of half + 1, all false
    can[0] ← true  // an empty pile
    for each x in stones
        for s ← half down to x  // each stone once
            if can[s - x]
                can[s] ← true
    best ← largest s with can[s]
    return total - 2 · best
`,
  run({ stones }, t) {
    const n = stones.length, total = sum(stones), half = Math.floor(total / 2);
    const can = Array(half + 1).fill(false) as boolean[]; can[0] = true;
    const cells = () => can.map((v) => (v ? "✓" : "·"));
    const labels = can.map((_, s) => `${s}`);
    const rest = (): Record<number, Tone> => Object.fromEntries(can.flatMap((v, s) => (v ? [[s, "settled" as Tone]] : [])));
    let asked = 0;
    t.step({ title: "Only 0", line: 5, array: cells(), labels, tones: rest(), grid: panel(stones, n), vars: { total, half },
      message: `The stones split into two piles and what's left is their difference: total − 2 × (the smaller pile). So make the smaller pile as close to half of ${total}, which is ${half}, as possible. can[s] says whether some stones weigh exactly s. With none chosen, only 0.` });
    stones.forEach((x, i) => {
      const before = [...can];
      t.step({ title: `Add ${x}`, line: 6, array: cells(), labels, tones: rest(), grid: panel(stones, i), vars: { x },
        message: `Stone ${x}: every weight s reachable so far also gives s + ${x}. Go from ${half} down to ${x}, so each can[s − ${x}] read is from before this stone, and it's used at most once.` });
      for (let s = half; s >= x; s--) {
        t.op();
        if (!can[s - x] || can[s]) continue;
        can[s] = true;
        let ask: Ask = {};
        if (asked < 2) { asked++; const right = `Yes: ${s - x} + ${x}`, wrong = "No"; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Before stone ${x}, weight ${s - x} was reachable and ${s} wasn't. Is ${s} reachable now?`, options: o, answer: o.indexOf(right) } }; }
        t.step({ ...ask, title: `${s} = ${s - x} + ${x}`, line: 9, array: cells(), labels, tones: { ...rest(), [s]: "found", [s - x]: "compare" }, pointers: { s }, grid: panel(stones, i), vars: { x, s },
          message: `can[${s - x}] is true, so a pile of ${s - x} plus stone ${x} weighs ${s}.` });
      }
      if (can.every((v, s) => v === before[s])) t.step({ title: `${x}: nothing new`, line: 7, array: cells(), labels, tones: rest(), grid: panel(stones, i), vars: { x }, message: `Stone ${x} adds no new weight up to ${half}.` });
    });
    let best = half; while (!can[best]) best--;
    const ans = total - 2 * best;
    t.step({ title: `Best pile ${best}`, key: true, line: 10, array: cells(), labels, tones: { ...rest(), [best]: "found" }, pointers: { best }, grid: panel(stones, n), vars: { best },
      message: `The heaviest pile up to ${half} weighs ${best}${best === half ? ", exactly half (rounded down)" : ""}. The other pile weighs ${total} − ${best} = ${total - best}.` });
    t.step({ title: `Answer ${ans}`, line: 11, array: cells(), labels, tones: { ...rest(), [best]: "found" }, grid: panel(stones, n), vars: { answer: ans }, done: "found",
      message: `${total - best} − ${best} = ${ans} is left. n stones × ${half + 1} weights: O(n · total) time, O(total) space.` });
  },
};

export const approaches = { recurse, sums };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: sums, slot: 3 }],
  (n) => ({ stones: Array.from({ length: n }, (_, i) => 2 + (i % 3)) }),
  [2, 4, 6, 8, 10],
);
