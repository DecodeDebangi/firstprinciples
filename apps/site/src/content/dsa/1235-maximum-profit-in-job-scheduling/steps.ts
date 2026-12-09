import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { timeline } from "../../concepts/49-greedy-in-practice/steps";

/** Jobs as "start-end $profit", e.g. "1-5 $90, 3-4 $80". */
export type Input = { jobs: string };
export const example: Input = { jobs: "1-5 $90, 3-4 $80, 4-6 $20, 4-8 $60, 7-9 $70" };
export const fields: InputField[] = [{ key: "jobs", label: "jobs (start-end $profit, …)", kind: "text" }];

type Job = [start: number, end: number, profit: number];
const parse = (s: string): Job[] => [...s.matchAll(/(\d+)\s*-\s*(\d+)\s*\$?\s*(\d+)/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
const show = (j: Job[]) => j.map(([s, e, p]) => `${s}-${e} $${p}`).join(", ");
const byStart = (a: Job, b: Job) => a[0] - b[0] || a[1] - b[1];
const byEnd = (a: Job, b: Job) => a[1] - b[1] || a[0] - b[0];
/** The first job (in start order) that begins at or after job i ends. */
const nextFit = (J: Job[], i: number) => { let j = i + 1; while (j < J.length && J[j][0] < J[i][1]) j++; return j; };

/** Calls the plain recursion makes. */
export function callsFor(J: Job[]) {
  J = [...J].sort(byStart);
  let c = 0;
  const f = (i: number): void => { c++; if (i >= J.length) return; f(i + 1); f(nextFit(J, i)); };
  f(0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const J = parse(raw.jobs);
  if (J.length < 1 || J.length > 6) return { error: "Use 1 to 6 jobs, like 1-5 $90, 3-4 $80." };
  if (J.some(([s, e]) => e <= s)) return { error: "Each job must end after it starts." };
  if (J.some(([, e]) => e > 20)) return { error: "Keep the times from 0 to 20 so the timeline fits." };
  if (J.some(([, , p]) => p < 1)) return { error: "Each profit must be at least 1." };
  const k = callsFor(J);
  if (k > 45) return { error: `The plain recursion would make ${k} calls, too many to draw. Use fewer jobs or more overlap.` };
  return { input: { jobs: show(J) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const order = (right: string, wrong: string, k: number) => { if (wrong === right) wrong = String(Number(right) + 10); const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const lineOf = (J: Job[], tones: Record<number, Tone>, title: string) =>
  timeline(J.map((j, k) => ({ iv: [j[0], j[1]] as [number, number], label: `${j[0]}–${j[1]} $${j[2]}`, tone: tones[k] })), title);

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Take or skip each job",
  code: `function jobScheduling(jobs)
    sort jobs by start time
    n ← length(jobs)
    return best(0)
function best(i)  // best profit from job i onward
    if i = n
        return 0
    skip ← best(i + 1)
    j ← i + 1  // first job that can follow job i
    while j < n and jobs[j].start < jobs[i].end
        j ← j + 1
    take ← jobs[i].profit + best(j)
    return max(skip, take)
`,
  run({ jobs }, t) {
    const J = parse(jobs).sort(byStart), n = J.length;
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let calls = 0, asked = 0;
    const grid = (i: number, extra: Record<number, Tone> = {}) => lineOf(J, { ...(i < n ? { [i]: "active" as Tone } : {}), ...extra }, "jobs, by start time");
    const go = (parent: string | null, i: number): number => {
      calls++;
      const id = tree.add(parent, i < n ? `${J[i][0]}–${J[i][1]}` : "end");
      label.set(id, `best(${i})`);
      const again = seen.has(i);
      seen.add(i);
      if (i >= n) {
        tree.log({ id, kind: "prune", line: 7, title: "No jobs left", note: "0", vars: { i, returns: 0 }, grid: grid(i), message: `best(${i}): no jobs left from here, so 0 profit.` });
        return 0;
      }
      const [s, e, p] = J[i];
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `best(${i})`, vars: { i, job: `${s}–${e} $${p}` }, grid: grid(i),
        message: `${again ? `best(${i}) again, worked out from scratch. ` : ""}Job ${s}–${e} ($${p}): first see what skipping it earns, then what taking it earns.` });
      const skip = go(id, i + 1);
      const j = nextFit(J, i);
      for (let x = i + 1; x <= Math.min(j, n - 1); x++) t.op();
      const take = p + go(id, j), v = Math.max(skip, take);
      let ask: Ask = {};
      if (asked < 2 && skip !== take) { asked++; ask = { ask: { q: `Skipping ${s}–${e} earns ${skip}; taking it earns ${p} + ${take - p} = ${take}. What does best(${i}) return?`, ...order(String(v), String(Math.min(skip, take)), asked) } }; }
      const fits = j < n ? `the first job that can follow it is ${J[j][0]}–${J[j][1]}` : "no later job can follow it";
      tree.log({ id, kind: "call", line: 13, title: `best(${i}) = ${v}`, note: String(v), ...ask, vars: { skip, take, returns: v }, grid: grid(i, j < n ? { [j]: "compare" } : {}),
        message: `Skip ${s}–${e}: ${skip}. Take it ($${p}); ${fits}: ${p} + ${take - p} = ${take}. ${take > skip ? "Taking" : take < skip ? "Skipping" : "Either"} wins: ${v}.` });
      return v;
    };
    const ans = go(null, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", vars: { jobs: n }, grid: grid(n),
        message: `Sort the jobs by start time. For each job, either skip it or take it and jump to the first job that starts once it ends (a job may start exactly when another ends). Each node is a call best(i), labelled with job i's times; the number under it is the best profit from job i onward.` },
      finish: (g) => ({ line: 4, title: `Answer ${ans}`, grid: g, vars: { answer: ans, calls }, done: "found",
        message: `The best schedule earns ${ans}, after ${calls} calls. best(i) depends only on i, yet the red calls work it out again: about 2ⁿ calls when the jobs barely overlap.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Sort by end, binary search",
  code: `function jobScheduling(jobs)
    sort jobs by end time
    n ← length(jobs)
    dp ← array of n + 1, all 0  // first i jobs
    for i ← 1 to n
        (start, end, profit) ← jobs[i - 1]
        // binary search over the end times:
        j ← count of jobs ending ≤ start
        dp[i] ← max(dp[i - 1], profit + dp[j])
    return dp[n]
`,
  run({ jobs }, t) {
    const J = parse(jobs).sort(byEnd), n = J.length, dp: number[] = Array(n + 1).fill(0);
    const ends = J.map((j) => j[1]);
    const view = (hl: Record<number, Tone>, mark: string, upto: number) => {
      const tones: Record<number, Tone> = {};
      for (let k = 0; k < upto; k++) tones[k] = "visited";
      return {
        array: [], hideStage: true,
        grid: lineOf(J, { ...tones, ...hl }, "jobs, by end time"),
        map: { title: "dp[i]: best profit from the first i jobs", entries: dp.slice(0, upto + 1).map((v, i) => [`dp[${i}]`, String(v)] as [string, string]), highlight: mark },
      };
    };
    if (t.record) t.step({ title: "Start", line: 4, ...view({}, "dp[0]", 0), vars: { n },
      message: `Sort the jobs by end time. dp[i] is the best profit using only the first i of them; dp[0] = 0. Job i is either left out (dp[i − 1]) or used, and then the rest must come from jobs that end by the time it starts.` });
    let asked = 0;
    for (let i = 1; i <= n; i++) {
      const [s, e, p] = J[i - 1];
      // Jobs 0..i-2 are sorted by end, and job i-1 itself ends after s, so the count lies in 0..i-1.
      let lo = 0, hi = i - 1;
      while (lo < hi) { t.op(); const mid = (lo + hi) >> 1; if (ends[mid] <= s) lo = mid + 1; else hi = mid; }
      const j = lo;
      t.op();
      const skip = dp[i - 1], take = p + dp[j];
      let ask: Ask = {};
      if (asked < 3 && t.record && skip !== take) { asked++; ask = { ask: { q: `Without ${s}–${e}: dp[${i - 1}] = ${skip}. With it: $${p} + dp[${j}] = ${take}. What is dp[${i}]?`, ...order(String(Math.max(skip, take)), String(Math.min(skip, take)), asked) } }; }
      dp[i] = Math.max(skip, take);
      if (!t.record) continue;
      const hl: Record<number, Tone> = {};
      for (let x = 0; x < j; x++) hl[x] = "compare";
      hl[i - 1] = take > skip ? "found" : "miss";
      t.step({ ...ask, title: `dp[${i}] = ${dp[i]}`, key: take > skip, line: 9, ...view(hl, `dp[${i}]`, i), vars: { i, j, skip, take },
        message: `Job ${s}–${e} ($${p}). ${j ? `Binary search: ${j === 1 ? "the first job ends" : `the first ${j} jobs end`} by ${s}, so using it gives $${p} + dp[${j}] = ${take}` : `No job ends by ${s}, so using it gives just $${p}`}; leaving it out keeps dp[${i - 1}] = ${skip}. ${take > skip ? "Use it" : take < skip ? "Leave it out" : "A tie"}: dp[${i}] = ${dp[i]}.` });
    }
    t.step({ title: `Answer ${dp[n]}`, line: 10, ...view({}, `dp[${n}]`, n), vars: { answer: dp[n] }, done: "found",
      message: `dp[${n}] = ${dp[n]}: the best schedule's profit. Sorting is O(n log n), and each job costs one binary search, O(log n): O(n log n) in all.` });
  },
};

export const approaches = { recurse, table };

/** Jobs that fit back to back (k to k + 1): both of the recursion's calls go on to the next job, about 2ⁿ calls. */
export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ jobs: show(Array.from({ length: n }, (_, k) => [k, k + 1, 10 + k] as Job)) }),
  [2, 4, 6, 8, 10, 12],
);
