import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { days: number[]; costs: number[] };

export const example: Input = { days: [1, 2, 4, 6, 7, 10], costs: [2, 7, 15] };

export const fields: InputField[] = [
  { key: "days", label: "travel days (increasing)", kind: "numbers" },
  { key: "costs", label: "costs: 1-day, 7-day, 30-day", kind: "numbers" },
];

const LENS = [1, 7, 30];
const PASS = ["1-day", "7-day", "30-day"];

/** First index after i whose day a pass of length len bought on days[i] doesn't cover. */
const after = (days: number[], i: number, len: number) => { let j = i; while (j < days.length && days[j] < days[i] + len) j++; return j; };

/** Calls the plain recursion makes. */
export function callsFor(days: number[]) {
  const memo = new Map<number, number>();
  const c = (i: number): number => { if (i === days.length) return 1; if (memo.has(i)) return memo.get(i)!; let s = 1; for (const L of LENS) s += c(after(days, i, L)); memo.set(i, s); return s; };
  return c(0);
}

export function prepare(raw: Input): Prepared<Input> {
  const { days, costs } = raw;
  if (!days.length || days.length > 8) return { error: "Use 1 to 8 travel days." };
  if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 14)) return { error: "Travel days are whole numbers from 1 to 14, so the table fits." };
  if (days.some((d, i) => i > 0 && d <= days[i - 1])) return { error: "List the travel days in increasing order, without repeats." };
  if (costs.length !== 3 || costs.some((c) => !Number.isInteger(c) || c < 1 || c > 99)) return { error: "Give three costs (1-day, 7-day, 30-day), each from 1 to 99." };
  const k = callsFor(days);
  if (k > 40) return { error: `The plain recursion would make ${k} calls, too many to draw. Use fewer travel days.` };
  return { input: { days: [...days], costs: [...costs] } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const uniq = (o: string[], right: string) => { const u = o.filter((x, k, arr) => arr.indexOf(x) === k); if (u.length < 2) u.push(String(Number(right) + 1)); return u; };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion: try each pass on the next travel day",
  code: `function mincostTickets(days, costs)
    n ← length(days), lengths ← [1, 7, 30]
    return cost(0)
function cost(i)  // cheapest from days[i] on
    if i = n
        return 0
    best ← ∞
    for k ← 0 to 2  // buy pass k on days[i]
        end ← days[i] + lengths[k]  // uncovered
        j ← i
        while j < n and days[j] < end
            j += 1  // days[j] is covered
        best ← min(best, costs[k] + cost(j))
    return best
`,
  run({ days, costs }, t) {
    const n = days.length, tree = new CallTree(), seen = new Set<number>(), label = new Map<string, string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, i: number): number => {
      const id = tree.add(parent, i === n ? "end" : `day ${days[i]}`);
      label.set(id, `cost(${i})`);
      if (i === n) { tree.log({ id, kind: "solution", line: 6, title: "All covered: 0", note: "0", vars: { i, returns: 0 }, message: "Every travel day is covered: nothing more to pay. Return 0." }); return 0; }
      const again = seen.has(i);
      seen.add(i);
      if (again) repeats++;
      const js = LENS.map((L) => after(days, i, L));
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `From day ${days[i]}`, vars: { i, day: days[i] },
        message: `${again ? `Day ${days[i]} again, priced from scratch a second time. ` : ""}Day ${days[i]} needs a pass. ${PASS.map((p, k) => `A ${p} pass covers ${js[k] - i} travel day${js[k] - i === 1 ? "" : "s"}`).join("; ")}. Try all three.` });
      const parts = js.map((j, k) => ({ k, j, r: go(id, j) }));
      const opts = parts.map((p) => costs[p.k] + p.r);
      const best = Math.min(...opts);
      let ask: Ask = {};
      if (asked < 2 && new Set(opts).size > 1) {
        asked++;
        const o = uniq([`${best}`, ...opts.map(String)], `${best}`).slice(0, 3);
        const op = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `From day ${days[i]}: ${parts.map((p) => `${PASS[p.k]} ${costs[p.k]} + ${p.r}`).join(", ")}. What's the cheapest?`, options: op, answer: op.indexOf(`${best}`) } };
      }
      const pick = opts.indexOf(best);
      tree.log({ id, kind: "call", line: 13, title: `Day ${days[i]}: ${best}`, note: String(best), ...ask, vars: { i, returns: best },
        message: `${parts.map((p) => `${PASS[p.k]}: ${costs[p.k]} + ${p.r} = ${opts[p.k]}`).join("; ")}. Cheapest: ${best}, with the ${PASS[pick]} pass.` });
      return best;
    };
    const ans = go(null, 0);
    tree.replay(t, {
      intro: { line: 3, title: "Start", vars: { days: days.join(", "), costs: costs.join(", ") },
        message: `The first travel day not yet covered needs a pass: 1-day, 7-day or 30-day. Each choice covers some of the next travel days; price the rest the same way. Each node is the first uncovered travel day; the number under it is the cheapest way to cover everything from there.` },
      finish: () => ({ line: 3, title: `Answer ${ans}`, vars: { answer: ans }, done: "found",
        message: `${ans} covers every travel day. But ${tree.nodes.length} calls answered only ${seen.size + 1} different questions (one per starting travel day)${repeats ? `; ${repeats} were repeats (red)` : ""}. With three choices each time, the calls grow exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table for every calendar day",
  code: `function mincostTickets(days, costs)
    last ← days[length(days) - 1]
    travel ← set of days
    dp ← array of last + 1, all 0  // up to day d
    for d ← 1 to last
        if d not in travel
            dp[d] ← dp[d - 1]  // no ticket needed
        else
            a ← dp[d - 1] + costs[0]
            b ← dp[max(0, d - 7)] + costs[1]
            c ← dp[max(0, d - 30)] + costs[2]
            dp[d] ← min(a, b, c)
    return dp[last]
`,
  run({ days, costs }, t) {
    const last = days[days.length - 1], travel = new Set(days), dp = Array(last + 1).fill(0) as number[];
    const grid = (upTo: number, tones: Record<string, Tone>) => ({
      title: "table", rows: [dp.map((_, d) => (d === 0 ? "" : travel.has(d) ? "✈" : "·")), dp.map((v, d) => (d <= upTo ? v : "?"))],
      rowLabels: ["travel", "dp"], colLabels: dp.map((_, d) => d), tones, dense: last > 8,
    });
    t.step({ title: "dp[0] = 0", line: 4, array: [], grid: grid(0, { "1,0": "found" }), vars: {},
      message: `dp[d] is the cheapest way to cover every travel day up to day d. Before day 1 nothing is needed: dp[0] = 0. On a travel day, the pass covering it was bought for 1, 7 or 30 days ending today, so look back 1, 7 or 30 days.` });
    let asked = 0;
    for (let d = 1; d <= last; d++) {
      t.op();
      if (!travel.has(d)) {
        dp[d] = dp[d - 1];
        t.step({ title: `Day ${d}: home`, line: 7, array: [], grid: grid(d, { [`1,${d - 1}`]: "compare", [`1,${d}`]: "settled" }), vars: { d, [`dp[${d}]`]: dp[d] },
          message: `Day ${d} isn't a travel day, so it costs nothing extra: dp[${d}] = dp[${d - 1}] = ${dp[d]}.` });
        continue;
      }
      const from = LENS.map((L) => Math.max(0, d - L));
      const opts = from.map((f, k) => dp[f] + costs[k]);
      const best = Math.min(...opts), pick = opts.indexOf(best);
      let ask: Ask = {};
      if (asked < 2 && d >= 4 && new Set(opts).size > 1) {
        asked++;
        const o = uniq([`${best}`, ...opts.map(String)], `${best}`).slice(0, 3);
        const op = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `Day ${d}: 1-day gives dp[${from[0]}] + ${costs[0]} = ${opts[0]}, 7-day gives dp[${from[1]}] + ${costs[1]} = ${opts[1]}, 30-day gives dp[${from[2]}] + ${costs[2]} = ${opts[2]}. What's dp[${d}]?`, options: op, answer: op.indexOf(`${best}`) } };
      }
      dp[d] = best;
      const tones: Record<string, Tone> = { [`0,${d}`]: "active", [`1,${d}`]: "found" };
      for (const f of new Set(from)) tones[`1,${f}`] = "compare";
      t.step({ ...ask, title: `Day ${d}: ${best}`, line: 12, array: [], grid: grid(d, tones), vars: { d, [`dp[${d}]`]: best },
        message: `Travel on day ${d}. 1-day: dp[${from[0]}] + ${costs[0]} = ${opts[0]}. 7-day (days ${Math.max(1, d - 6)}–${d}): dp[${from[1]}] + ${costs[1]} = ${opts[1]}. 30-day: dp[${from[2]}] + ${costs[2]} = ${opts[2]}. Cheapest: ${best}, the ${PASS[pick]} pass.` });
    }
    t.step({ title: `Answer ${dp[last]}`, line: 13, array: [], grid: grid(last, { [`1,${last}`]: "found" }), vars: { answer: dp[last] }, done: "found",
      message: `dp[${last}] = ${dp[last]}. Three choices per calendar day: O(last day) time and space, at most 365 for a year.` });
  },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ days: Array.from({ length: n }, (_, i) => i * 2 + 1), costs: [2, 7, 15] }),
  [2, 4, 6, 8, 10],
);
