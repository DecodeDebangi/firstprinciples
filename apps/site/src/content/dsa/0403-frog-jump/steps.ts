import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { stones: number[] };
export const example: Input = { stones: [0, 1, 2, 3, 5, 6, 9] };
export const fields: InputField[] = [{ key: "stones", label: "stone positions (from 0, increasing)", kind: "numbers" }];

/** Calls the plain recursion makes (it stops at the first way across). */
export function callsFor(stones: number[]) {
  const at = new Map(stones.map((p, i) => [p, i]));
  let c = 0;
  if (stones[1] !== 1) return 0;
  const f = (i: number, k: number): boolean => {
    c++;
    if (i === stones.length - 1) return true;
    for (const d of [k - 1, k, k + 1]) { const j = d > 0 ? at.get(stones[i] + d) : undefined; if (j !== undefined && f(j, d)) return true; }
    return false;
  };
  f(1, 1);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.stones;
  if (s.length < 2 || s.length > 9) return { error: "Use 2 to 9 stones." };
  if (s[0] !== 0) return { error: "The first stone is at position 0." };
  if (!s.every((x, i) => Number.isInteger(x) && (i === 0 || x > s[i - 1]))) return { error: "Positions must be whole numbers, increasing." };
  if (s[s.length - 1] > 40) return { error: "Keep the positions up to 40." };
  const k = callsFor(s);
  if (k > 45) return { error: `The plain recursion would make ${k} calls, too many to draw. Try fewer stones.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const order = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const list = (xs: number[]) => (xs.length ? xs.join(", ") : "none");

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Try every jump",
  code: `function canCross(stones)
    if stones[1] ≠ 1
        return false  // the first jump must be 1
    return jump(1, 1)
function jump(i, k)  // on stones[i], last jump k
    if i = length(stones) - 1
        return true  // on the last stone
    for each d in k - 1, k, k + 1
        if d > 0 and stones[i] + d is a stone
            if jump(index of stones[i] + d, d)
                return true
    return false
`,
  run({ stones }, t) {
    const n = stones.length, at = new Map(stones.map((p, i) => [p, i]));
    const arr = { array: stones, labels: stones.map((_, i) => `${i}`) };
    if (stones[1] !== 1) {
      t.step({ title: "Answer false", line: 3, ...arr, tones: { 1: "miss" }, vars: { answer: "false" }, done: "notfound",
        message: `The first jump is always 1 unit, but the second stone is at ${stones[1]}. The frog can't even start: false.` });
      return;
    }
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0, ok = false;
    const go = (parent: string | null, i: number, k: number): boolean => {
      calls++;
      const id = tree.add(parent, `${stones[i]}:${k}`);
      label.set(id, `jump(stone ${stones[i]}, k ${k})`);
      const key = `${i},${k}`, again = seen.has(key);
      seen.add(key);
      if (i === n - 1) {
        tree.log({ id, kind: "solution", line: 7, title: `Across at ${stones[i]}`, note: "✓", vars: { stone: stones[i], k }, key: true,
          message: `Stone ${stones[i]} is the last one: the frog is across. true goes back up every call on the way.` });
        return true;
      }
      const lands = [k - 1, k, k + 1].filter((d) => d > 0 && at.has(stones[i] + d));
      const misses = [k - 1, k, k + 1].filter((d) => d > 0 && !at.has(stones[i] + d));
      let ask: Ask = {};
      if (asked < 2 && !again && k > 1) { asked++; ask = { ask: { q: `The frog is on ${stones[i]} after a jump of ${k}. Which jump lengths may it try next?`, ...order(`${k - 1}, ${k}, ${k + 1}`, `${k}, ${k + 1}, ${k + 2}`, asked) } }; }
      tree.log({ id, kind: again ? "prune" : "call", line: 9, title: `on ${stones[i]}, jumped ${k}`, ...ask, vars: { stone: stones[i], k },
        message: `${again ? `Stone ${stones[i]} after a jump of ${k} again, worked out from scratch. ` : ""}On stone ${stones[i]}, last jump ${k}: next jumps ${[k - 1, k, k + 1].filter((d) => d > 0).join(", ")}. ${lands.length ? `Lands on ${lands.map((d) => stones[i] + d).join(", ")}` : "None lands on a stone"}${misses.length ? `; ${misses.map((d) => stones[i] + d).join(", ")} ${misses.length > 1 ? "are" : "is"} water` : ""}.` });
      for (const d of [k - 1, k, k + 1]) {
        t.op();
        if (d <= 0) continue;
        const j = at.get(stones[i] + d);
        if (j !== undefined && go(id, j, d)) return true;
      }
      tree.log({ id, kind: "prune", line: 12, title: `Dead end ${stones[i]}:${k}`, note: "✗", vars: { stone: stones[i], k, returns: "false" },
        message: `Every jump from stone ${stones[i]} (last jump ${k}) failed: return false, and the call before tries its next jump.` });
      return false;
    };
    ok = go(null, 1, 1);
    tree.replay(t, {
      intro: { line: 4, title: "Start", vars: { stones: n },
        message: `The frog is on stone 0 and must jump 1 to reach stone 1. After a jump of k it may jump k − 1, k or k + 1, forwards only, and must land on a stone. Each node is a call, labelled position:last jump.` },
      finish: () => ({ line: 4, title: `Answer ${ok}`, vars: { answer: String(ok), calls }, done: ok ? "found" : "notfound",
        message: ok ? `true, after ${calls} calls. The red calls reached a stone with the same last jump as before and worked it all out again.` : `false: every sequence of jumps ends in water, after ${calls} calls.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const sets: Approach<Input> = {
  id: "sets",
  name: "Jump sizes that reach each stone",
  code: `function canCross(stones)
    jumps ← map: each stone → empty set
    jumps[0].add(0)  // standing at the start
    for each s in stones  // left to right
        for each k in jumps[s]
            for each d in k - 1, k, k + 1
                if d > 0 and s + d is a stone
                    jumps[s + d].add(d)
    return jumps[last stone] is not empty
`,
  run({ stones }, t) {
    const n = stones.length, at = new Map(stones.map((p, i) => [p, i]));
    const J: Set<number>[] = stones.map(() => new Set<number>());
    J[0].add(0);
    const labels = stones.map((_, i) => `${i}`);
    const view = (cur: number, hl: Record<number, Tone> = {}) => {
      const tones: Record<number, Tone> = {};
      J.forEach((s, i) => { if (s.size && i !== cur) tones[i] = "settled"; });
      if (cur >= 0) tones[cur] = "active";
      return { array: stones, labels, tones: { ...tones, ...hl }, map: { title: "jumps[stone]: last jumps that reach it", entries: stones.map((p, i) => [String(p), J[i].size ? `{${[...J[i]].sort((a, b) => a - b).join(", ")}}` : "—"] as [string, string]), highlight: cur >= 0 ? String(stones[cur]) : undefined } };
    };
    if (t.record) t.step({ title: "Start", line: 3, ...view(-1), vars: { stones: n },
      message: `For every stone keep the set of jump lengths that can land on it. The frog stands on 0 as if it had just jumped 0, so its next jump is 1. Go through the stones left to right: every way of reaching a stone is known before the frog leaves it.` });
    let asked = 0;
    for (let i = 0; i < n; i++) {
      const s = stones[i], ks = [...J[i]].sort((a, b) => a - b), added: string[] = [], hl: Record<number, Tone> = {};
      let ask: Ask = {};
      for (const k of ks) for (const d of [k - 1, k, k + 1]) {
        t.op();
        if (d <= 0) continue;
        const j = at.get(s + d);
        if (j === undefined) continue;
        if (!ask.ask && asked < 3 && t.record && !J[j].has(d)) { asked++; ask = { ask: { q: `From stone ${s}, a jump of ${d} lands on ${s + d}. What gets added to jumps[${s + d}]?`, ...order(String(d), String(s + d === d ? d + 1 : s + d), asked) } }; }
        J[j].add(d); hl[j] = "found";
        if (!added.includes(`${d} to ${s + d}`)) added.push(`${d} to ${s + d}`);
      }
      if (!t.record) continue;
      t.step({ ...ask, title: ks.length ? `From ${s}` : `${s}: unreachable`, line: ks.length ? (added.length ? 8 : 7) : 5, ...view(i, hl), vars: { stone: s, "jumps in": ks.length ? ks.join(", ") : "none" },
        message: ks.length ? `Stone ${s} is reached by jumps of ${ks.join(", ")}. ${added.length ? `Landing jumps: ${added.join("; ")}.` : "No next jump lands on a stone."}` : `No jump reaches stone ${s}, so nothing starts from it.` });
    }
    const ok = J[n - 1].size > 0;
    t.step({ title: `Answer ${ok}`, line: 9, ...view(-1, { [n - 1]: ok ? "found" : "miss" }), vars: { answer: String(ok) }, done: ok ? "found" : "notfound",
      message: ok ? `jumps[${stones[n - 1]}] = {${list([...J[n - 1]].sort((a, b) => a - b))}}: the last stone can be reached. true. A stone has at most n jump sizes and each tries 3 next jumps: O(n²).` : `Nothing reaches the last stone, ${stones[n - 1]}: false.` });
  },
};

export const approaches = { recurse, sets };

/** Stones at 0, 1, …, n − 2 and one far away: the recursion tries every way across the row before giving up. */
export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: sets, slot: 3 }],
  (n) => ({ stones: [...Array.from({ length: n - 1 }, (_, i) => i), 10 * n] }),
  [4, 6, 8, 10, 12, 14],
);
