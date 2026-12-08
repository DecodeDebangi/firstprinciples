import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { UnionFind, parseLinks, unionSteps } from "../../concepts/43-union-find/steps";

/** The string and the swappable position pairs as "0-3, 3-4". */
export type Input = { s: string; pairs: string };
export const example: Input = { s: "dbeca", pairs: "0-3, 3-4, 1-2" };
export const fields: InputField[] = [
  { key: "s", label: "string s", kind: "text" },
  { key: "pairs", label: "swappable pairs (0-3, …)", kind: "raw" },
];

export function prepare(raw: Input): Prepared<Input> {
  const s = String(raw.s ?? "").trim();
  if (!/^[a-z]{1,7}$/.test(s)) return { error: "Use 1 to 7 lowercase letters." };
  const l = parseLinks(raw.pairs);
  if (l.some(([a, b]) => a >= s.length || b >= s.length)) return { error: `Positions go from 0 to ${s.length - 1}.` };
  if (l.length > 8) return { error: "Use at most 8 pairs." };
  return { input: { s, pairs: l.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const explore: Approach<Input> = {
  id: "explore",
  name: "Every reachable string",
  code: `function smallestStringWithSwaps(s, pairs)
    seen ← {s}, queue ← [s], best ← s
    while queue not empty
        cur ← queue.popFront()
        best ← min(best, cur)
        for each pair (a, b) in pairs
            next ← cur with a and b swapped
            if next not in seen
                seen.add(next), queue.push(next)
    return best
`,
  run({ s, pairs }, t) {
    const P = parseLinks(pairs);
    const seen = new Set([s]);
    let layer = [s], best = s, round = 0;
    const panel = (rows: string[], hl?: string) => ({ title: round ? `strings first reached in round ${round}` : "the start", rows: rows.map((x) => [x]), tones: hl ? Object.fromEntries(rows.flatMap((x, i) => (x === hl ? [[`${i},0`, "found" as Tone]] : []))) : {} });
    t.step({ title: "Start", line: 2, array: s.split(""), grid: panel([s]), vars: { best, seen: 1 },
      message: `Each pair (a, b) lets you swap the letters at positions a and b, as often as you like. So try it: from "${s}", make every string one swap away, then every string one swap from those, and so on, until nothing new appears. Keep the smallest in dictionary order.` });
    while (layer.length) {
      const next: string[] = [];
      for (const cur of layer) {
        t.op();
        if (cur < best) best = cur;
        for (const [a, b] of P) {
          t.op();
          const c = cur.split(""); [c[a], c[b]] = [c[b], c[a]];
          const nx = c.join("");
          if (!seen.has(nx)) { seen.add(nx); next.push(nx); }
        }
      }
      if (!next.length) break;
      round++;
      const roundBest = next.reduce((x, y) => (y < x ? y : x));
      const improved = roundBest < best;
      if (roundBest < best) best = roundBest;
      layer = next;
      t.step({ title: `Round ${round}: ${next.length} new`, key: improved, line: 9, array: best.split(""), grid: panel(next, roundBest), vars: { best, seen: seen.size },
        message: `One more swap from the last round's strings gives ${next.length} string${next.length === 1 ? "" : "s"} not seen before. ${improved ? `The smallest, "${roundBest}", beats the best so far.` : `None beats "${best}".`} ${seen.size} strings seen in all.` });
    }
    t.step({ title: "Answer", line: 10, array: best.split(""), vars: { seen: seen.size, answer: best }, done: "found",
      message: `No swap reaches a new string: all ${seen.size} reachable strings were seen, and the smallest is "${best}". A group of k swappable positions can produce up to k! arrangements, so this blows up fast.` });
  },
};

const groups: Approach<Input> = {
  id: "unionFind",
  name: "Union-find, then sort",
  code: `function smallestStringWithSwaps(s, pairs)
    for each pair (a, b) in pairs
        union(a, b)
    groups ← map: root → list of positions
    for i ← 0 to n - 1
        groups[find(i)].add(i)
    for each list of positions in groups
        letters ← their letters, sorted
        write letters back in order of position
    return s
`,
  run({ s, pairs }, t) {
    const P = parseLinks(pairs), n = s.length, out = s.split("");
    const U = new UnionFind(n, true, true, s.split("").map((ch, i) => `${i}${ch}`));
    t.step({ title: "Start", line: 2, array: s.split(""), trees: U.view(), vars: {},
      message: `Swaps chain together: with pairs 0-3 and 3-4, the letter at 0 can travel to 4 through 3. So the positions split into groups that can trade letters freely, in any order. Union-find builds the groups (each item is shown as position and letter).` });
    let asked = false;
    for (const [a, b] of P) { unionSteps(U, a, b, t, { find: 3, same: 3, link: 3 }, () => ({}), !asked && a !== b, ["a", "b"]); asked = true; }
    const byRoot = new Map<number, number[]>();
    for (let i = 0; i < n; i++) { t.op(); const r = U.findRoot(i); if (!byRoot.has(r)) byRoot.set(r, []); byRoot.get(r)!.push(i); }
    const tones: Record<number, Tone> = {};
    [...byRoot.values()].forEach((ps, g) => ps.forEach((i) => (tones[i] = g % 2 ? "side-b" : "side-a")));
    t.step({ title: `${byRoot.size} group${byRoot.size === 1 ? "" : "s"}`, line: 6, array: s.split(""), tones, trees: U.view(), vars: { groups: byRoot.size },
      message: `Grouped by root: ${[...byRoot.values()].map((ps) => `{${ps.join(", ")}}`).join(", ")}. Within a group any order is reachable, so the best is simply its letters sorted, smallest at the earliest position.` });
    let g = 0;
    for (const ps of byRoot.values()) {
      const letters = ps.map((i) => out[i]), sorted = [...letters].sort();
      t.op(Math.max(1, Math.ceil(ps.length * Math.log2(ps.length + 1))));
      const first = ps[0];
      const ask = g === 0 && new Set(letters).size > 1 ? { ask: { q: `Group {${ps.join(", ")}} holds ${letters.join(", ")}. Which letter goes at position ${first}?`, ...pick(sorted[0], letters[0] === sorted[0] ? sorted[sorted.length - 1] : letters[0], 1) } } : {};
      ps.forEach((i, k) => (out[i] = sorted[k]));
      g++;
      t.step({ ...ask, title: ps.length > 1 ? `Sort {${ps.join(", ")}}` : `Keep ${first}`, key: ps.length > 1, line: 9, array: [...out], tones: { ...tones, ...Object.fromEntries(ps.map((i) => [i, "found" as Tone])) }, vars: { letters: sorted.join("") },
        message: ps.length > 1 ? `Positions ${ps.join(", ")} hold ${letters.join(", ")}. Sorted: ${sorted.join(", ")}, written back in position order.` : `Position ${first} can't swap with anything: '${out[first]}' stays.` });
    }
    const ans = out.join("");
    t.step({ title: "Answer", line: 10, array: [...out], tones, vars: { answer: ans }, done: "found",
      message: `"${ans}". The unions are nearly O(1) each, and sorting the groups' letters costs O(n log n) in all: O(n log n + P) for P pairs.` });
  },
};

export const approaches = { explore, unionFind: groups };

/** A string of n distinct letters in reverse order, every neighbour swappable: n! reachable strings for the search. */
export const growth = measureGrowth(
  [{ approach: explore, slot: 1 }, { approach: groups, slot: 3 }],
  (n) => ({ s: "abcdefgh".slice(0, n).split("").reverse().join(""), pairs: Array.from({ length: n - 1 }, (_, i) => `${i}-${i + 1}`).join(", ") }),
  [2, 3, 4, 5, 6, 7],
);
