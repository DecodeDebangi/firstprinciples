import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Tickets as "JFK-ATL, ATL-DFW". */
export type Input = { tickets: string };
export const example: Input = { tickets: "JFK-ATL, ATL-DFW, JFK-MIA, MIA-ORD, ORD-JFK" };
export const fields: InputField[] = [{ key: "tickets", label: "tickets (FROM-TO, …)", kind: "raw" }];

type Ticket = [string, string];
const parse = (s: string): Ticket[] => [...s.toUpperCase().matchAll(/([A-Z]{3})\s*-\s*([A-Z]{3})/g)].map((m) => [m[1], m[2]]);

/** Whether the tickets can all be used in one trip from JFK (checked by trying every order). */
function usable(T: Ticket[]): boolean {
  const used = T.map(() => false);
  const go = (a: string, k: number): boolean => {
    if (k === T.length) return true;
    for (let i = 0; i < T.length; i++) if (!used[i] && T[i][0] === a) { used[i] = true; if (go(T[i][1], k + 1)) return true; used[i] = false; }
    return false;
  };
  return go("JFK", 0);
}

export function prepare(raw: Input): Prepared<Input> {
  const T = parse(raw.tickets);
  if (!T.length) return { error: 'Type tickets as three-letter airports, like "JFK-ATL, ATL-DFW".' };
  if (T.length > 8) return { error: "Use at most 8 tickets." };
  if (T.some(([a, b]) => a === b)) return { error: "A ticket goes between two different airports." };
  if (new Set(T.flat()).size > 7) return { error: "Use at most 7 different airports so the map fits." };
  if (!usable(T)) return { error: "There must be a way to start at JFK and use every ticket exactly once." };
  return { input: { tickets: T.map(([a, b]) => `${a}-${b}`).join(", ") } };
}

/** The tickets sorted by destination, so "smallest first" is just the list order. */
function setup(tickets: string) {
  const T = parse(tickets).map(([a, b], i) => ({ a, b, i })).sort((x, y) => (x.a + x.b < y.a + y.b ? -1 : x.a + x.b > y.a + y.b ? 1 : x.i - y.i));
  const ports = [...new Set(["JFK", ...T.flatMap((x) => [x.a, x.b]).sort()])];
  const draw = (used: boolean[], tones: Record<string, Tone> = {}, now?: number, bad?: number): GraphData[] => [{
    nodes: ports.map((p) => ({ id: p, label: p })),
    edges: T.map((x) => ({ a: x.a, b: x.b })),
    directed: true,
    tones,
    edgeTones: Object.fromEntries(T.flatMap((x, i) => (i === now ? [[`${x.a}>${x.b}`, "found" as Tone]] : i === bad ? [[`${x.a}>${x.b}`, "miss" as Tone]] : used[i] ? [[`${x.a}>${x.b}`, "settled" as Tone]] : []))),
  }];
  return { T, draw };
}
const routeGrid = (title: string, r: string[]) => ({ title, rows: [r.length ? r : ["—"]] });
const pick = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const backtrack: Approach<Input> = {
  id: "backtrack",
  name: "Backtracking",
  code: `function findItinerary(tickets)
    sort each airport's destinations
    route ← ["JFK"]
    fly("JFK")
    return route

function fly(a)
    if every ticket is used then return true
    for each unused ticket a → b, smallest b first
        mark it used, route.add(b)
        if fly(b) then return true
        unmark it, remove b from route  // undo
    return false
`,
  run({ tickets }, t) {
    const { T, draw } = setup(tickets), used = T.map(() => false), route = ["JFK"], stack: string[] = [];
    let asked = 0, done = false;
    t.step({ title: "Start", line: 3, array: [], graphs: draw(used, { JFK: "active" }), grid: routeGrid("route", route), vars: { tickets: T.length },
      message: `Every ticket must be used exactly once, starting at JFK, and among the possible routes the one that reads smallest (alphabetically, airport by airport) wins. So at each airport try the smallest destination first, and if the trip gets stuck with tickets left, undo and try the next.` });
    const fly = (a: string): boolean => {
      stack.push(`fly(${a})`);
      if (used.every(Boolean)) { done = true; return true; }
      const opts = T.map((x, i) => i).filter((i) => !used[i] && T[i].a === a);
      if (!opts.length) {
        t.op();
        t.step({ title: `Stuck at ${a}`, line: 13, array: [], graphs: draw(used, { [a]: "miss" }), grid: routeGrid("route", route), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { left: used.filter((u) => !u).length },
          message: `No unused ticket leaves ${a}, but ${used.filter((u) => !u).length} ticket${used.filter((u) => !u).length === 1 ? " is" : "s are"} still unused. This route is a dead end: return false.` });
        stack.pop();
        return false;
      }
      for (const i of opts) {
        t.op();
        const ask = asked < 1 && T[opts[0]].b !== T[opts[opts.length - 1]].b ?(asked++, { ask: { q: `At ${a}, unused tickets go to ${opts.map((j) => T[j].b).join(" and ")}. Which is tried first?`, ...pick(T[opts[0]].b, T[opts[opts.length - 1]].b, 1) } }) : {};
        used[i] = true; route.push(T[i].b);
        t.step({ ...ask, title: `${a} → ${T[i].b}`, line: 10, array: [], graphs: draw(used, { [T[i].b]: "active" }, i), grid: routeGrid("route", route), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { at: a, left: used.filter((u) => !u).length },
          message: `${opts.length > 1 && i === opts[0] ? `From ${a} the destinations are ${opts.map((j) => T[j].b).join(", ")}; ${T[i].b} is the smallest. ` : ""}Use the ticket ${a} → ${T[i].b}.` });
        if (fly(T[i].b)) return true;
        used[i] = false; route.pop();
        t.step({ title: `Undo ${a} → ${T[i].b}`, line: 12, array: [], graphs: draw(used, { [a]: "compare" }, undefined, i), grid: routeGrid("route", route), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { at: a, left: used.filter((u) => !u).length },
          message: `Going to ${T[i].b} led nowhere: hand the ticket back and take ${T[i].b} off the route. Back at ${a}, try its next destination.` });
      }
      stack.pop();
      return false;
    };
    fly("JFK");
    t.step({ title: "Answer", line: 5, array: [], graphs: draw(used), grid: routeGrid("route", route), vars: { answer: JSON.stringify(route) }, done: done ? "found" : "notfound",
      message: `Every ticket is used: ${route.join(" → ")}. Trying the smallest first means the first complete route found is the smallest, but each dead end costs a stretch of undoing: exponential in the worst case.` });
  },
};

const hierholzer: Approach<Input> = {
  id: "hierholzer",
  name: "Hierholzer's",
  code: `function findItinerary(tickets)
    sort each airport's destinations
    route ← empty list
    visit("JFK")
    return route reversed

function visit(a)
    while a has unused tickets
        b ← its smallest unused destination
        mark that ticket used
        visit(b)
    route.add(a)  // nothing left: a is final
`,
  run({ tickets }, t) {
    const { T, draw } = setup(tickets), used = T.map(() => false), route: string[] = [], stack: string[] = [];
    let asked = 0;
    t.step({ title: "Start", line: 4, array: [], graphs: draw(used, { JFK: "active" }), grid: routeGrid("route (built backwards)", route), vars: {},
      message: `Fly greedily, smallest destination first, without ever undoing. When an airport has no tickets left, it must come after everything still to be flown from earlier airports, so write it down then. That writes the route back to front; reverse it at the end.` });
    const visit = (a: string) => {
      stack.push(`visit(${a})`);
      t.op();
      for (;;) {
        const i = T.findIndex((x, j) => !used[j] && x.a === a);
        if (i < 0) break;
        t.op();
        used[i] = true;
        t.step({ title: `${a} → ${T[i].b}`, line: 11, array: [], graphs: draw(used, { [T[i].b]: "active" }, i), grid: routeGrid("route (built backwards)", route), stack: [...stack, `visit(${T[i].b})`].reverse(), stackTitle: "Calls, newest on top", vars: { at: a },
          message: `${a} still has unused tickets; the smallest goes to ${T[i].b}. Use it and visit ${T[i].b}.` });
        visit(T[i].b);
      }
      route.push(a);
      const ask = asked < 1 && route.length === 1 ? (asked++, { ask: { q: `${a} has no unused tickets left. What happens to it?`, ...pick("It's added to the route now", "The last ticket is undone", 1) } }) : {};
      stack.pop();
      t.step({ ...ask, title: `Add ${a}`, key: true, line: 12, array: [], graphs: draw(used, { [a]: "found" }), grid: routeGrid("route (built backwards)", route), stack: [...stack].reverse(), stackTitle: "Calls, newest on top", vars: { at: a },
        message: `${a} has no unused tickets left: add it to the route. ${stack.length ? `Everything still to fly from earlier airports will be added after it, so in the reversed route it comes after them.` : `That was JFK, the first call: the route is complete.`}` });
    };
    visit("JFK");
    const out = [...route].reverse();
    t.step({ title: "Answer", line: 5, array: [], graphs: draw(used), grid: routeGrid("route", out), vars: { answer: JSON.stringify(out) }, done: "found",
      message: `Reversed: ${out.join(" → ")}. Each ticket is used once and never undone; sorting the destinations costs O(E log E).` });
  },
};

export const approaches = { backtrack, hierholzer };

/** A long loop JFK → … → JFK plus a smaller side trip that greedy takes too early: backtracking has to undo a lot. */
export const growth = measureGrowth(
  [{ approach: backtrack, slot: 1 }, { approach: hierholzer, slot: 3 }],
  (n) => {
    const ports = Array.from({ length: n }, (_, i) => `Z${String.fromCharCode(65 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`);
    const loop = ["JFK", ...ports, "JFK"].slice(0, -1).map((p, i, arr) => `${p}-${arr[i + 1] ?? "JFK"}`);
    return { tickets: ["JFK-AAA", "AAA-ABB", ...loop].join(", ") };
  },
  [2, 4, 6, 8, 10, 12],
);
