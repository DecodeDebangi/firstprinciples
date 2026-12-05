import { measureGrowth, type Approach, type Tone } from "@firstprinciples/ui";
import { fields, pairs, prepare, setup, type Input } from "../0207-course-schedule/steps";

export { fields, prepare };
export type { Input };

export const example: Input = { n: 6, prereqs: [1, 0, 3, 0, 3, 1, 2, 4, 5, 3, 5, 2] };

const show = (order: number[]) => `[${order.join(", ")}]`;

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for a ready course, again and again",
  code: `function findOrder(n, prereqs)
    needs ← n empty lists
    for each (a, b) in prereqs
        needs[a].push(b)  // a needs b first
    order ← empty list
    taken ← n falses
    while order.length < n
        found ← false
        for i in 0 to n - 1
            if taken[i]
                continue
            if all of needs[i] are taken
                order.push(i); taken[i] ← true
                found ← true; break
        if not found
            return []  // the rest wait on a cycle
    return order
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const needs: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of pairs(input.prereqs)) needs[a].push(b);
    const taken = Array(n).fill(false);
    const order: number[] = [];
    const notes = () => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, taken[i] ? `#${order.indexOf(i) + 1}` : `needs ${needs[i].filter((b) => !taken[b]).length}`]));
    const tones = (extra: Record<number, Tone> = {}) => ({ ...Object.fromEntries(order.map((k) => [k, "settled" as Tone])), ...extra });
    t.step({ title: "The rule", line: 6, array: [], graphs: G.draw(tones(), notes()), vars: { order: show(order) },
      message: `An arrow b → a means "take b before a". Each round, scan the courses from 0 and take the first one whose prerequisites are all taken. Under each node: how many of its prerequisites are still not taken.` });
    while (order.length < n) {
      let pick = -1;
      const blocked: number[] = [];
      for (let i = 0; i < n; i++) {
        t.op();
        if (taken[i]) continue;
        let ok = true;
        for (const b of needs[i]) { t.op(); if (!taken[b]) { ok = false; break; } }
        if (ok) { pick = i; break; }
        blocked.push(i);
      }
      if (pick < 0) {
        t.step({ title: "Stuck: a cycle", line: 16, array: [], graphs: G.draw(tones(Object.fromEntries(blocked.map((b) => [b, "miss" as Tone]))), notes()), vars: { order: "[]" }, done: "notfound",
          message: `A whole scan found nothing ready: courses ${blocked.join(", ")} each wait on another of them. That's a cycle, so no order exists. Return an empty list.` });
        return;
      }
      const ask = blocked.length ? undefined : { q: `Course ${pick} is the first not yet taken. Can it be taken now?`, options: [needs[pick].length ? `Yes: ${needs[pick].join(", ")} are all taken` : "Yes: it needs nothing", "No: it must wait"], answer: 0 };
      taken[pick] = true;
      order.push(pick);
      t.step({ ...(ask ? { ask } : {}), title: `Round ${order.length}: take ${pick}`, line: 13, array: [], graphs: G.draw(tones({ ...Object.fromEntries(blocked.map((b) => [b, "compare" as Tone])), [pick]: "found" }), notes(), {}, pick), vars: { order: show(order) },
        message: `${blocked.length ? `Scan: ${blocked.map((b) => `${b} still waits on ${needs[b].filter((x) => !taken[x] || x === pick).join(" and ")}`).join("; ")}. ` : ""}Course ${pick} has everything it needs: take it (#${order.length}).${blocked.length ? " Every round rescans from 0, rechecking those same courses." : ""}` });
    }
    t.step({ title: "Done", line: 17, array: [], graphs: G.draw(tones(), notes()), vars: { order: show(order) }, done: "found",
      message: `All ${n} taken. Return ${show(order)}. But each round rescanned the courses and their prerequisites: up to V rounds of O(V + E), so O(V × (V + E)).` });
  },
};

const kahn: Approach<Input> = {
  id: "kahn",
  name: "Take what's ready, from a queue (Kahn's algorithm)",
  code: `// queue: join at back, leave from front
function findOrder(n, prereqs)
    after ← n empty lists
    indeg ← array of n, all 0  // prereqs left
    for each (a, b) in prereqs
        after[b].push(a); indeg[a] += 1
    ready ← queue of every i with indeg[i] = 0
    order ← empty list
    while ready not empty
        b ← ready.popFront()
        order.push(b)
        for each a in after[b]
            indeg[a] -= 1  // one prerequisite done
            if indeg[a] = 0
                ready.push(a)
    if order.length < n
        return []  // some courses never got ready
    return order
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const indeg = Array(n).fill(0);
    for (const [a] of pairs(input.prereqs)) { t.op(); indeg[a]++; }
    const ready: number[] = [];
    for (let i = 0; i < n; i++) { t.op(); if (indeg[i] === 0) ready.push(i); }
    const order: number[] = [];
    const used: Record<string, Tone> = {};
    const notes = () => Object.fromEntries(indeg.map((d, i) => [i, order.includes(i) ? `#${order.indexOf(i) + 1}` : `needs ${d}`]));
    const tones = (extra: Record<number, Tone> = {}) => {
      const out: Record<number, Tone> = {};
      for (const r of ready) out[r] = "side-b";
      for (const k of order) out[k] = "settled";
      return { ...out, ...extra };
    };
    const panel = () => ({ stack: [...ready].reverse().map((r) => `course ${r}`), stackTitle: "Ready, front first" });
    t.step({ title: "Count prerequisites", line: 7, array: [], graphs: G.draw(tones(), notes(), used), ...panel(), vars: { order: show(order) },
      message: `An arrow b → a means "take b before a". Count each course's prerequisites (its in-degree, under each node). Courses needing nothing, ${ready.length ? ready.join(", ") : "none"}, go in the ready queue.` });
    while (ready.length) {
      const ask = ready.length > 1 ? { q: `Ready: ${ready.join(", ")}. Which course is taken next?`, options: [`${ready[0]}, the front of the queue`, `${ready[ready.length - 1]}, the back of the queue`], answer: 0 } : undefined;
      const b = ready.shift()!;
      t.op();
      order.push(b);
      const unlocked: number[] = [];
      const fresh: Record<string, Tone> = {};
      for (const a of G.after[b]) {
        t.op();
        indeg[a]--;
        fresh[`${b}>${a}`] = "active";
        used[`${b}>${a}`] = "settled";
        if (indeg[a] === 0) { ready.push(a); unlocked.push(a); }
      }
      t.step({ ...(ask ? { ask } : {}), title: `Take ${b}`, line: G.after[b].length ? 13 : 11, array: [], graphs: G.draw(tones({ [b]: "found" }), notes(), { ...used, ...fresh }, b), ...panel(), vars: { order: show(order) },
        message: `Take course ${b}: it's #${order.length} in the order. ${G.after[b].length ? `It was a prerequisite of ${G.after[b].join(", ")}: one fewer each.` : "Nothing depends on it."}${unlocked.length ? ` Now ready: ${unlocked.join(", ")}.` : ""}` });
    }
    const ok = order.length === n;
    const stuck = Array.from({ length: n }, (_, i) => i).filter((i) => !order.includes(i));
    t.step({ title: ok ? "Done" : "Stuck: a cycle", line: ok ? 18 : 17, array: [], graphs: G.draw(tones(Object.fromEntries(stuck.map((s) => [s, "miss" as Tone]))), notes(), used), ...panel(), vars: { order: ok ? show(order) : "[]" }, done: ok ? "found" : "notfound",
      message: ok ? `The queue is empty and all ${n} courses are in: return ${show(order)}. Each course and each arrow was handled once: O(V + E).`
        : `The queue ran dry after ${order.length}: courses ${stuck.join(", ")} still wait on each other, a cycle. Return an empty list.` });
  },
};

const dfs: Approach<Input> = {
  id: "dfs",
  name: "Depth-first, finish order reversed",
  code: `function findOrder(n, prereqs)
    after ← n empty lists
    for each (a, b) in prereqs
        after[b].push(a)  // b comes before a
    state ← n zeros  // 0 new, 1 open, 2 done
    finished ← empty list
    function visit(b)  // false on a cycle
        if state[b] = 1
            return false  // looped back
        if state[b] = 2
            return true  // already finished
        state[b] ← 1
        for each a in after[b]
            if not visit(a)
                return false
        state[b] ← 2
        finished.push(b)  // all after b are in
        return true
    for i in 0 to n - 1
        if not visit(i)
            return []
    return finished reversed
`,
  run(input, t) {
    const { n } = input;
    const G = setup(input);
    const state = Array(n).fill(0);
    const path: number[] = [];
    const finished: number[] = [];
    const edgeT: Record<string, Tone> = {};
    const tones = (extra: Record<number, Tone> = {}) => {
      const out: Record<number, Tone> = {};
      state.forEach((s, i) => { if (s === 1) out[i] = "side-a"; else if (s === 2) out[i] = "settled"; });
      return { ...out, ...extra };
    };
    const notes = () => Object.fromEntries(state.map((s, i) => [i, s === 0 ? "" : s === 1 ? "open" : `done ${finished.indexOf(i) + 1}`]).filter(([, v]) => v));
    const panel = () => ({ stack: path.map((p) => `visit(${p})`) });
    const vars = () => ({ finished: show(finished) });
    t.step({ title: "Depth-first", line: 6, array: [], graphs: G.draw(tones(), notes()), ...panel(), vars: vars(),
      message: `Walk forward along the arrows depth-first. A course finishes only after every course that comes after it has finished, so the finish order is a valid order backwards.` });
    const go = (b: number, from?: number): boolean => {
      t.op();
      if (state[b] === 1) {
        if (from !== undefined) edgeT[`${from}>${b}`] = "miss";
        t.step({ title: `${b} is open: a cycle`, ask: { q: `From ${from}, the arrow leads to ${b}, which is still open. What does that mean?`, options: ["A cycle: no order exists", "Already finished: skip it"], answer: 0 },
          line: 9, array: [], graphs: G.draw(tones({ [b]: "miss" }), notes(), edgeT, b), ...panel(), vars: vars(),
          message: `${b} is still open, on the current path (${[...path, b].join(" → ")}): the arrows loop back. A cycle.` });
        return false;
      }
      if (state[b] === 2) {
        if (from !== undefined) {
          edgeT[`${from}>${b}`] = "visited";
          t.step({ title: `${b} already done`, ask: { q: `From ${from}, the arrow leads to ${b}, which has finished. What does that mean?`, options: ["Already finished: skip it", "A cycle: no order exists"], answer: 0 },
            line: 11, array: [], graphs: G.draw(tones({ [b]: "compare" }), notes(), edgeT, b), ...panel(), vars: vars(),
            message: `${b} has already finished, so it's already in the list. Nothing to do.` });
        }
        return true;
      }
      state[b] = 1;
      path.push(b);
      if (from !== undefined) edgeT[`${from}>${b}`] = "active";
      t.step({ title: `Visit ${b}`, line: 12, array: [], graphs: G.draw(tones({ [b]: "active" }), notes(), edgeT, b), ...panel(), vars: vars(),
        message: `visit(${b}): mark it open.${G.after[b].length ? ` Courses after it: ${G.after[b].join(", ")}. Visit each before ${b} can finish.` : " Nothing comes after it."}` });
      for (const a of G.after[b]) { t.op(); if (!go(a, b)) return false; }
      state[b] = 2;
      path.pop();
      finished.push(b);
      if (from !== undefined) edgeT[`${from}>${b}`] = "settled";
      t.step({ title: `${b} finishes`, line: 17, array: [], graphs: G.draw(tones({ [b]: "found" }), notes(), edgeT, b), ...panel(), vars: vars(),
        message: `Everything after ${b} has finished, so ${b} finishes: it goes on the end of the finished list.` });
      return true;
    };
    for (let i = 0; i < n; i++) {
      t.op();
      if (!go(i)) {
        t.step({ title: "Stuck: a cycle", line: 21, array: [], graphs: G.draw(tones(), notes(), edgeT), ...panel(), vars: { ...vars(), order: "[]" }, done: "notfound",
          message: "A cycle was found: no order exists. Return an empty list." });
        return;
      }
    }
    const order = [...finished].reverse();
    t.step({ title: "Reverse the list", line: 22, array: [], graphs: G.draw(tones(), notes(), edgeT), ...panel(), vars: { ...vars(), order: show(order) }, done: "found",
      message: `Finished order ${show(finished)}, reversed: ${show(order)}. Every arrow points from earlier to later in it. Each course and arrow was handled once: O(V + E).` });
  },
};

export const approaches = { scan, kahn, dfs };

/** A chain where each course needs the next one, so the scan finds the only ready course last. */
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: kahn, slot: 2 }, { approach: dfs, slot: 3 }],
  (n) => ({ n, prereqs: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]).flat() }),
  [4, 8, 16, 32, 64],
);
