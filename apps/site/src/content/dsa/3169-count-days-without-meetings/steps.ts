import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** days, and meetings as a flat list: start0, end0, start1, end1, ... (both ends included). */
export type Input = { days: number; meetings: number[] };

export const example: Input = { days: 12, meetings: [5, 7, 1, 2, 6, 9, 11, 11] };

export const fields: InputField[] = [
  { key: "days", label: "days", kind: "number" },
  { key: "meetings", label: "meetings (start, end pairs)", kind: "numbers" },
];

const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as [number, number]);

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.days) || raw.days < 1 || raw.days > 20) return { error: "Pick days from 1 to 20 so every day fits on screen." };
  const v = raw.meetings;
  if (v.length % 2) return { error: "Give the meetings as start, end pairs." };
  if (pairsOf(v).some(([a, b]) => a < 1 || b > raw.days || a > b)) return { error: `Each meeting needs 1 ≤ start ≤ end ≤ ${raw.days}.` };
  if (v.length > 16) return { error: "Use at most 8 meetings." };
  return { input: raw };
}

const markDays: Approach<Input> = {
  id: "mark",
  name: "Mark every meeting day",
  code: `function countDays(days, meetings)
    busy ← array of days + 1, all false
    for each [s, e] in meetings
        for d ← s to e
            busy[d] ← true
    free ← 0
    for d ← 1 to days
        if not busy[d]
            free += 1
    return free
`,
  run({ days, meetings }, t) {
    const ms = pairsOf(meetings);
    const dayList = Array.from({ length: days }, (_, k) => k + 1);
    const busy = Array(days + 1).fill(false);
    const tones = (): Record<number, Tone> => Object.fromEntries(dayList.map((d, k) => [k, (busy[d] ? "discard" : "settled") as Tone]).filter(([, tn]) => tn === "discard"));
    t.step({ title: "Start", line: 2, array: dayList, labels: dayList.map(() => "day"), vars: {}, message: `Mark every day a meeting touches, then count the unmarked days from 1 to ${days}.` });
    for (const [s, e] of ms) {
      const hl: Record<number, Tone> = {};
      for (let d = s; d <= e; d++) { t.op(); busy[d] = true; hl[d - 1] = "miss"; }
      t.step({ title: `Meet ${s}–${e}`, line: 5, array: dayList, labels: dayList.map(() => "day"), tones: { ...tones(), ...hl }, range: [s - 1, e - 1], vars: { meeting: `${s}–${e}` },
        message: `Mark days ${s} to ${e}: ${e - s + 1} day${e === s ? "" : "s"} of work, even where they were already marked.` });
    }
    let free = 0;
    for (let d = 1; d <= days; d++) { t.op(); if (!busy[d]) free++; }
    t.step({ title: "Answer", line: 10, array: dayList, labels: dayList.map(() => "day"), tones: Object.fromEntries(dayList.map((d, k) => [k, (busy[d] ? "discard" : "found") as Tone])), vars: { answer: free }, done: "found",
      message: `${free} free days. The work grows with the number of days, which can be up to a billion.` });
  },
};

const merge: Approach<Input> = {
  id: "merge",
  name: "Sort meetings, count the gaps",
  code: `function countDays(days, meetings)
    sort meetings by start
    free ← 0
    last ← 0  // latest busy day so far
    for each [s, e] in meetings
        if s > last + 1
            free += s - last - 1  // gap before it
        last ← max(last, e)
    return free + days - last
`,
  run({ days, meetings }, t) {
    const ms = pairsOf(meetings).sort((p, q) => p[0] - q[0]);
    const dayList = Array.from({ length: days }, (_, k) => k + 1);
    t.op(Math.ceil(ms.length * Math.log2(Math.max(2, ms.length))));
    let free = 0, last = 0, asked = 0;
    const busy: Record<number, Tone> = {};
    const freeT: Record<number, Tone> = {};
    t.step({ title: "Sort", line: 4, array: dayList, labels: dayList.map(() => "day"), vars: { free, last }, message: `Sort the meetings by start: ${ms.map(([s, e]) => `${s}–${e}`).join(", ") || "none"}. Walk them keeping last, the latest busy day so far; a meeting starting after last + 1 leaves a gap of free days.` });
    for (const [s, e] of ms) {
      t.op();
      const gap = Math.max(0, s - last - 1);
      const ask = asked < 3 ? (asked++, { ask: { q: `The latest busy day is ${last}. The next meeting is ${s}–${e}. How many free days in between?`, options: [String(gap), String(gap + 1), String(s - last)].filter((o, k, a) => a.indexOf(o) === k), answer: 0 } }) : {};
      for (let d = last + 1; d < s; d++) freeT[d - 1] = "found";
      free += gap;
      const newLast = Math.max(last, e);
      for (let d = s; d <= e; d++) busy[d - 1] = "discard";
      t.step({ ...ask, title: `Meet ${s}–${e}`, line: gap ? 7 : 8, array: dayList, labels: dayList.map(() => "day"), tones: { ...freeT, ...busy }, range: [s - 1, e - 1], vars: { free, last: newLast },
        message: gap ? `Days ${last + 1} to ${s - 1} are free: +${gap}, so free = ${free}. Busy now reaches day ${newLast}.` : `It starts by day ${last + 1}, so no gap. Busy now reaches day ${newLast}.` });
      last = newLast;
    }
    const tail = days - last;
    for (let d = last + 1; d <= days; d++) freeT[d - 1] = "found";
    t.step({ title: "Answer", line: 9, array: dayList, labels: dayList.map(() => "day"), tones: { ...freeT, ...busy }, vars: { tail, answer: free + tail }, done: "found",
      message: `After day ${last}, ${tail} more free day${tail === 1 ? "" : "s"}. Total ${free + tail}, from the meetings alone: O(m log m), whatever the number of days.` });
  },
};

export const approaches = { mark: markDays, merge };

export const growth = measureGrowth(
  [{ approach: markDays, slot: 1 }, { approach: merge, slot: 2 }],
  (n) => ({ days: n * 10, meetings: Array.from({ length: n }, (_, i) => [i * 10 + 1, i * 10 + 8]).flat() }),
  [4, 16, 64, 256],
);
