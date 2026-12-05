import { type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** A two-wheel lock, so every combination fits on a 10 × 10 board. deadends: space-separated. */
export type Input = { target: string; deadends: string };

export const example: Input = { target: "37", deadends: "36 27 47 28 15 51" };

export const fields: InputField[] = [
  { key: "target", label: "target (2 digits)", kind: "text" },
  { key: "deadends", label: "dead ends", kind: "raw" },
];

const two = /^\d\d$/;
export const parseDead = (s: string) => s.split(/[\s,]+/).filter(Boolean);

export function prepare(raw: Input): Prepared<Input> {
  if (!two.test(raw.target)) return { error: "The animation uses a two-wheel lock: give the target as 2 digits, like 37." };
  const dead = parseDead(raw.deadends);
  if (dead.some((d) => !two.test(d))) return { error: "Dead ends are 2-digit combinations, like 36." };
  if (dead.length > 30) return { error: "Use at most 30 dead ends." };
  if (dead.includes(raw.target)) return { error: "The target can't be a dead end." };
  return { input: raw };
}

/** The four neighbours: each wheel one step up or down, wrapping 9 ↔ 0. */
const turns = (s: string) => [0, 1].flatMap((i) => [1, 9].map((d) => { const a = [...s]; a[i] = String((Number(a[i]) + d) % 10); return a.join(""); }));
const cell = (s: string) => `${s[0]},${s[1]}`;

/** The board: row = first wheel, column = second wheel. Each cell shows its number of turns once reached. */
function board(dist: Map<string, number | string>, dead: Set<string>, tones: Record<string, Tone>) {
  const rows = Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => { const s = `${r}${c}`; return dead.has(s) ? "✕" : dist.has(s) ? dist.get(s)! : ""; }));
  const base: Record<string, Tone> = {};
  for (const d of dead) base[cell(d)] = "discard";
  return { rows, tones: { ...base, ...tones }, labels: true, dense: true };
}

const bfs: Approach<Input> = {
  id: "bfs",
  name: "Breadth-first from 00, one ring of turns at a time",
  code: `function openLock(deadends, target)
    dead ← set of deadends
    start ← every wheel at 0
    if start in dead
        return -1
    seen ← set of [start]
    level ← [start]; turns ← 0
    while level not empty
        if target in level
            return turns
        next ← empty list
        for each s in level
            for each wheel i, direction ±1
                x ← s with wheel i turned one step
                if x not in dead and x not in seen
                    seen.add(x); next.push(x)
        level ← next; turns += 1
    return -1
`,
  run(input, t) {
    const dead = new Set(parseDead(input.deadends));
    const target = input.target;
    const dist = new Map<string, number>();
    const tones = (level: string[], extra: Record<string, Tone> = {}) => ({ ...Object.fromEntries([...dist.keys()].map((s) => [cell(s), "settled" as Tone])), ...Object.fromEntries(level.map((s) => [cell(s), "active" as Tone])), [cell(target)]: "side-a" as Tone, ...extra });
    if (dead.has("00")) {
      t.step({ title: "Start is a dead end", line: 5, array: [], board: board(dist, dead, { "0,0": "miss" }), vars: { answer: -1 }, done: "notfound",
        message: "The lock starts at 00, which is a dead end: it jams before the first turn. Return -1." });
      return;
    }
    dist.set("00", 0);
    let level = ["00"];
    let turnsSoFar = 0;
    t.step({ title: "Rings of turns", line: 7, array: [], board: board(dist, dead, tones(level)), vars: { turns: 0, seen: 1 },
      message: `Rows are the first wheel, columns the second; ✕ marks a dead end. One turn moves to a neighbouring cell (wrapping round from 9 to 0). The fewest turns is a shortest path, so search breadth-first: the ring of cells reached after 1 turn, then 2, and so on.` });
    while (level.length) {
      t.op();
      if (level.includes(target)) {
        t.step({ title: `Found at ${turnsSoFar}`, line: 10, array: [], board: board(dist, dead, tones([], { [cell(target)]: "found" })), vars: { turns: turnsSoFar, seen: dist.size, answer: turnsSoFar }, done: "found",
          message: `${target} is in the ring at ${turnsSoFar} turns: return ${turnsSoFar}. The search visited ${dist.size} of the 100 combinations; with 4 wheels it can visit most of 10,000, each with 8 neighbours.` });
        return;
      }
      const next: string[] = [];
      for (const s of level) for (const x of turns(s)) {
        t.op();
        if (!dead.has(x) && !dist.has(x)) { dist.set(x, turnsSoFar + 1); next.push(x); }
      }
      const hit = next.includes(target);
      level = next;
      turnsSoFar++;
      t.step({ title: `Ring ${turnsSoFar}`, ask: { q: `${turnsSoFar - 1} turns done. Will the ring at ${turnsSoFar} turns contain ${target}?`, options: hit ? ["Yes", "No"] : ["No", "Yes"], answer: 0 },
        line: 17, array: [], board: board(dist, dead, tones(level)), vars: { turns: turnsSoFar, seen: dist.size },
        message: level.length ? `Turn every wheel of every combination in the last ring one step: ${level.length} new combination${level.length === 1 ? "" : "s"} at ${turnsSoFar} turns${hit ? `, including ${target}` : ""}. Dead ends and anything seen before are skipped.` : "No new combinations: everything reachable has been seen." });
    }
    t.step({ title: "Walled off", line: 18, array: [], board: board(dist, dead, tones([], { [cell(target)]: "miss" })), vars: { answer: -1 }, done: "notfound",
      message: `Every reachable combination was visited and ${target} wasn't among them: the dead ends wall it off. Return -1.` });
  },
};

const both: Approach<Input> = {
  id: "both",
  name: "Breadth-first from both ends at once",
  code: `function openLock(deadends, target)
    dead ← set of deadends
    start ← every wheel at 0
    if start = target
        return 0
    if start in dead or target in dead
        return -1
    front ← set of [start]; back ← set of [target]
    seen ← set of [start, target]
    turns ← 0
    while front and back are not empty
        if size(front) > size(back)
            swap front and back  // grow the smaller
        next ← empty set
        for each s in front
            for each wheel i, direction ±1
                x ← s with wheel i turned one step
                if x in back
                    return turns + 1  // they meet
                if x not in dead and x not in seen
                    seen.add(x); next.add(x)
        front ← next; turns += 1
    return -1
`,
  run(input, t) {
    const dead = new Set(parseDead(input.deadends));
    const target = input.target;
    const side = new Map<string, "a" | "b">();
    const dist = new Map<string, number | string>();
    const tones = (extra: Record<string, Tone> = {}) => ({ ...Object.fromEntries([...side].map(([s, w]) => [cell(s), (w === "a" ? "side-a" : "side-b") as Tone])), ...extra });
    if (target === "00") {
      t.step({ title: "Already open", line: 5, array: [], board: board(dist, dead, { "0,0": "found" }), vars: { answer: 0 }, done: "found", message: "The lock already shows the target: 0 turns." });
      return;
    }
    if (dead.has("00") || dead.has(target)) {
      t.step({ title: "A dead end", line: 7, array: [], board: board(dist, dead, { [cell(dead.has("00") ? "00" : target)]: "miss" }), vars: { answer: -1 }, done: "notfound",
        message: `${dead.has("00") ? "The start, 00," : `The target, ${target},`} is a dead end, so it can never be stood on. Return -1.` });
      return;
    }
    let front = new Set(["00"]), back = new Set([target]);
    let fs: "a" | "b" = "a";
    side.set("00", "a"); side.set(target, "b");
    const steps = { a: 0, b: 0 };
    dist.set("00", "0"); dist.set(target, "0");
    let turnsSoFar = 0;
    t.step({ title: "From both ends", line: 10, array: [], board: board(dist, dead, tones()), vars: { turns: 0, seen: 2 },
      message: `Search from both ends at once: one side from 00, the other from ${target}, backwards (a turn can be undone, so it's the same moves). Each round, grow whichever side has fewer cells by one ring. When a new cell is already on the other side, the two searches have met.` });
    while (front.size && back.size) {
      t.op();
      if (front.size > back.size) { [front, back] = [back, front]; fs = fs === "a" ? "b" : "a"; }
      const next = new Set<string>();
      const from = fs === "a" ? "00" : target;
      steps[fs]++;
      for (const s of front) for (const x of turns(s)) {
        t.op();
        if (back.has(x)) {
          turnsSoFar++;
          t.step({ title: "They meet", ask: { q: `Growing the ${from} side, the combination ${s} turns into ${x}, which the other side already reached. How many turns in all?`, options: [String(turnsSoFar), String(turnsSoFar + 1)], answer: 0 },
            line: 19, array: [], board: board(dist, dead, tones({ [cell(s)]: "found", [cell(x)]: "found" })), vars: { turns: turnsSoFar, seen: side.size, answer: turnsSoFar }, done: "found",
            message: `${s} → ${x} joins the two searches: ${steps.a} ring${steps.a === 1 ? "" : "s"} from 00 and ${steps.b} from ${target}. Return ${turnsSoFar}. Only ${side.size} combinations were visited.` });
          return;
        }
        if (!dead.has(x) && !side.has(x)) { side.set(x, fs); dist.set(x, String(steps[fs])); next.add(x); }
      }
      front = next;
      turnsSoFar++;
      t.step({ title: `Grow the ${from} side`, line: 22, array: [], board: board(dist, dead, tones(Object.fromEntries([...next].map((x) => [cell(x), "active" as Tone])))), vars: { turns: turnsSoFar, seen: side.size },
        message: next.size ? `The ${from} side was smaller, so grow it by one ring: ${next.size} new (lit). ${turnsSoFar} turns are covered between the two sides.` : `The ${from} side can't grow: everything it can reach is walled off. The two never meet.` });
    }
    t.step({ title: "They never meet", line: 23, array: [], board: board(dist, dead, tones({ [cell(target)]: "miss" })), vars: { answer: -1 }, done: "notfound",
      message: `One side ran out of new combinations before meeting the other: ${target} can't be reached. Return -1.` });
  },
};

export const approaches = { bfs, both };
