import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { n: number; meetings: string };
export const example: Input = { n: 3, meetings: "1 20, 2 10, 3 5, 4 9, 6 8" };
export const fields: InputField[] = [{ key: "n", label: "rooms", kind: "number" }, { key: "meetings", label: "meetings (start end)", kind: "raw" }];
export const parseM = (s: string) => s.split(/[,;\n]+/).map((x) => x.trim().split(/\s+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isInteger)) as [number, number][];
export function prepare(raw: Input): Prepared<Input> {
  const m = parseM(raw.meetings), parts = raw.meetings.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 5) return { error: "Use 1 to 5 rooms." };
  if (!m.length || m.length !== parts.length || m.length > 8) return { error: 'Give 1 to 8 meetings like "1 20": a start, a space, an end.' };
  if (m.some(([s, e]) => s < 0 || e <= s || e > 99)) return { error: "Each meeting must end after it starts, by time 99." };
  if (new Set(m.map((x) => x[0])).size !== m.length) return { error: "Every meeting needs a different start time." };
  return { input: raw };
}
const sorted = (m: [number, number][]) => [...m].sort((a, b) => a[0] - b[0]);
const labels = (m: [number, number][]) => m.map(([s, e]) => `${s}–${e}`);
const roomsPanel = (count: number[], log: string[][]) => ({ title: "rooms", entries: count.map((c, r) => [`room ${r}`, `${c} meeting${c === 1 ? "" : "s"}${log[r].length ? `: ${log[r].join(", ")}` : ""}`] as [string, string]) });
const best = (count: number[]) => count.indexOf(Math.max(...count));

const scan: Approach<Input> = {
  id: "scan", name: "For each meeting, scan every room",
  code: `function mostBooked(n, meetings)
    sort meetings by start
    endAt ← list of n zeros  // when each frees up
    for each (start, end) in meetings
        room ← lowest room with endAt[room] ≤ start
        if there is none
            room ← room freeing up first (lowest)
            endAt[room] ← endAt[room] + end − start
        else
            endAt[room] ← end
        count[room] ← count[room] + 1
    return the room with the most, lowest on a tie
`,
  run({ n, meetings }, t) {
    const M = sorted(parseM(meetings)), endAt = Array(n).fill(0), count = Array(n).fill(0), log: string[][] = Array.from({ length: n }, () => []);
    if (t.record) t.step({ line: 3, array: labels(M), map: roomsPanel(count, log), vars: {}, message: "Each meeting, in start order, takes the lowest-numbered free room. If every room is busy, it waits for the room that frees up first (lowest number on a tie) and keeps its length. The direct way checks every room for every meeting." });
    M.forEach(([s, e], k) => {
      let room = -1; for (let r = 0; r < n; r++) { t.op(); if (room < 0 && endAt[r] <= s) room = r; }
      let msg: string;
      if (room < 0) { room = endAt.indexOf(Math.min(...endAt)); t.op(n); const st = endAt[room]; endAt[room] = st + e - s; msg = `${s}–${e}: every room is busy. Room ${room} frees up first, at ${st}, so the meeting runs ${st}–${endAt[room]}.`; log[room].push(`${st}–${endAt[room]}`); }
      else { endAt[room] = e; msg = `${s}–${e}: room ${room} is the lowest free room.`; log[room].push(`${s}–${e}`); }
      count[room]++;
      if (t.record) t.step({ title: `Meeting ${s}–${e}`, line: 11, array: labels(M), tones: { [k]: "active" }, map: roomsPanel(count, log), vars: { "rooms free at": endAt.join(", ") }, message: msg });
    });
    if (t.record) t.step({ line: 12, array: labels(M), map: roomsPanel(count, log), vars: { answer: best(count) }, done: "found", message: `Room ${best(count)} held the most meetings. Every meeting checked every room: O(m · n), on top of sorting the meetings.` });
  },
};

const heaps: Approach<Input> = {
  id: "heaps", name: "Two heaps: free rooms and busy rooms",
  code: `function mostBooked(n, meetings)
    sort meetings by start
    free ← min-heap of rooms 0 … n − 1
    busy ← empty min-heap  // (end time, room)
    for each (start, end) in meetings
        while busy not empty and its top end ≤ start
            push its room onto free
        if free not empty
            room ← pop free
            push (end, room) onto busy
        else
            (t, room) ← pop busy  // frees up first
            push (t + end − start, room) onto busy
        count[room] ← count[room] + 1
    return the room with the most, lowest on a tie
`,
  run({ n, meetings }, t) {
    const M = sorted(parseM(meetings)), count = Array(n).fill(0), log: string[][] = Array.from({ length: n }, () => []);
    type F = { id: string; val: number };
    type B = { id: string; val: string; end: number; room: number };
    const free = new Heap<F>((a, b) => a.val < b.val, () => t.op()); for (let r = 0; r < n; r++) free.push({ id: `f${r}`, val: r });
    const busy = new Heap<B>((a, b) => a.end < b.end || (a.end === b.end && a.room < b.room), () => t.op());
    const view = (): TreeData[] => [{ label: "busy (ends at: room)", ...heapTree(busy.items) }];
    const freeList = () => [...free.items].sort((a, b) => a.val - b.val).map((x) => `room ${x.val}`);
    let asked = 0;
    if (t.record) t.step({ line: 4, array: labels(M), trees: view(), stack: freeList(), stackTitle: "free rooms", map: roomsPanel(count, log), vars: {}, message: "Keep the free rooms in a min-heap by number, and the busy rooms in a min-heap by when they free up. Before each meeting, move every room that has freed up back to the free heap." });
    M.forEach(([s, e], k) => {
      const back: number[] = [];
      while (busy.size && busy.peek()!.end <= s) { const b = busy.pop()!; free.push({ id: `f${b.room}`, val: b.room }); back.push(b.room); }
      let msg: string, room: number;
      if (free.size) { room = free.pop()!.val; busy.push({ id: `b${room}`, val: `${e}: ${room}`, end: e, room }); log[room].push(`${s}–${e}`); msg = `${back.length ? `Room${back.length === 1 ? "" : "s"} ${back.join(", ")} freed up. ` : ""}${s}–${e} takes room ${room}, the lowest free one.`; }
      else {
        const top = busy.peek()!;
        const ask = t.record && asked < 1 ? (asked++, { ask: { q: `${s}–${e} starts, and every room is busy (they free up at ${busy.items.map((x) => `${x.end} (room ${x.room})`).join(", ")}). Which room does it get?`, options: [...new Set([`room ${top.room}`, ...busy.items.map((x) => `room ${x.room}`)])].slice(0, 3), answer: 0 } }) : {};
        const b = busy.pop()!; room = b.room; const ne = b.end + e - s; busy.push({ id: `b${room}`, val: `${ne}: ${room}`, end: ne, room }); log[room].push(`${b.end}–${ne}`);
        msg = `${s}–${e}: no room is free. Room ${room} frees up first, at ${b.end}, so the meeting waits and runs ${b.end}–${ne}.`;
        count[room]++;
        if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 13, array: labels(M), tones: { [k]: "active" }, trees: view(), stack: freeList(), stackTitle: "free rooms", map: roomsPanel(count, log), vars: { meeting: `${s}–${e}` }, message: msg });
        return;
      }
      count[room]++;
      if (t.record) t.step({ line: 10, array: labels(M), tones: { [k]: "active" }, trees: view(), stack: freeList(), stackTitle: "free rooms", map: roomsPanel(count, log), vars: { meeting: `${s}–${e}` }, message: msg });
    });
    if (t.record) t.step({ line: 15, array: labels(M), trees: view(), stack: freeList(), stackTitle: "free rooms", map: roomsPanel(count, log), vars: { answer: best(count) }, done: "found", message: `Room ${best(count)} held the most meetings. Each meeting costs a few heap steps: O(m log n), on top of sorting the meetings.` });
  },
};

export const approaches = { scan, heaps };
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: heaps, slot: 3 }],
  (n) => ({ n, meetings: Array.from({ length: 4 * n }, (_, k) => `${k * 2} ${k * 2 + 3 + (k % 5)}`).join(", ") }),
  [4, 8, 16, 32, 64],
);
