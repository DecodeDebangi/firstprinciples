import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Clock times "HH:MM", comma-separated. */
export type Input = { times: string };

export const example: Input = { times: "22:15, 01:05, 09:40, 23:50" };

export const fields: InputField[] = [{ key: "times", label: "times (HH:MM, comma-separated)", kind: "raw" }];

const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function prepare(raw: Input): Prepared<Input> {
  const ts = list(raw.times);
  if (ts.length < 2) return { error: "Give at least two times." };
  if (ts.length > 9) return { error: "Use at most 9 times." };
  for (const x of ts) {
    const m = x.match(/^(\d{2}):(\d{2})$/);
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { error: `"${x}" isn't a time from 00:00 to 23:59.` };
  }
  return { input: { times: ts.join(", ") } };
}

const DAY = 1440;
const mins = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Compare every pair",
  code: `function findMinDifference(times)
    best ← 1440
    for i ← 0 to length(times) - 1
        for j ← i + 1 to length(times) - 1
            d ← |mins(times[i]) - mins(times[j])|
            best ← min(best, d, 1440 - d)
    return best
`,
  run({ times }, t) {
    const ts = list(times), m = ts.map(mins), n = ts.length;
    let best = DAY;
    t.step({ title: "Start", line: 2, array: ts, labels: m.map((v) => `${v} min`), vars: { best }, message: "Turn each time into minutes after midnight. Two times are d minutes apart one way round the clock and 1440 − d the other way; the shorter one counts." });
    for (let i = 0; i < n - 1; i++) {
      let local = DAY, with_ = -1;
      for (let j = i + 1; j < n; j++) { t.op(); const d = Math.abs(m[i] - m[j]); const e = Math.min(d, DAY - d); if (e < local) { local = e; with_ = j; } }
      const before = best;
      best = Math.min(best, local);
      t.step({ title: `From ${ts[i]}`, line: 6, array: ts, labels: m.map((v) => `${v} min`), pointers: { i }, tones: { [i]: "active", [with_]: "found" }, vars: { best },
        message: `${ts[i]} against the ${n - 1 - i} time${n - 1 - i === 1 ? "" : "s"} after it: the closest is ${ts[with_]}, ${local} minutes away.${best < before ? ` New best: ${best}.` : ""}` });
    }
    t.step({ title: "Answer", line: 7, array: ts, labels: m.map((v) => `${v} min`), vars: { answer: best }, done: "found", message: `${best} minutes, after n(n − 1)/2 = ${(n * (n - 1)) / 2} comparisons.` });
  },
};

const sorted: Approach<Input> = {
  id: "sort",
  name: "Sort the minutes",
  code: `function findMinDifference(times)
    m ← mins(t) for each t in times
    sort m
    best ← m[0] + 1440 - m.last()  // midnight
    for i ← 1 to length(m) - 1
        best ← min(best, m[i] - m[i - 1])
    return best
`,
  run({ times }, t) {
    const m = list(times).map(mins).sort((a, b) => a - b), n = m.length;
    t.op(Math.ceil(n * Math.log2(n)));
    let best = m[0] + DAY - m[n - 1];
    const lbl = m.map((v) => `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`);
    t.step({ title: "Sort", line: 3, array: [...m], labels: lbl, vars: {}, message: `In minutes, sorted: [${m.join(", ")}]. The closest pair is now neighbours, plus one more pair: the last time and the first, across midnight.` });
    t.step({ ask: { q: `The earliest is ${m[0]} and the latest ${m[n - 1]}. How far apart across midnight?`, options: [String(m[0] + DAY - m[n - 1]), String(m[n - 1] - m[0]), String(DAY - m[0])].filter((o, k, a) => a.indexOf(o) === k), answer: 0 },
      title: "Midnight", line: 4, array: [...m], labels: lbl, tones: { 0: "compare", [n - 1]: "compare" }, vars: { best }, message: `From ${m[n - 1]} to the end of the day is ${DAY - m[n - 1]} minutes, then ${m[0]} more: ${best}.` });
    for (let i = 1; i < n; i++) {
      t.op();
      const d = m[i] - m[i - 1], before = best;
      best = Math.min(best, d);
      t.step({ title: `Gap ${i}`, line: 6, array: [...m], labels: lbl, tones: { [i - 1]: "compare", [i]: "compare" }, badge: { at: i, text: String(d) }, vars: { best },
        message: `${m[i]} − ${m[i - 1]} = ${d}.${d < before ? ` New best: ${best}.` : ""}` });
    }
    t.step({ title: "Answer", line: 7, array: [...m], labels: lbl, vars: { answer: best }, done: "found", message: `${best} minutes. The sort made it O(n log n).` });
  },
};

const slots: Approach<Input> = {
  id: "slots",
  name: "A slot for every minute of the day",
  code: `function findMinDifference(times)
    seen ← array of 1440, all false
    for each t in times
        if seen[mins(t)]
            return 0  // the same time twice
        seen[mins(t)] ← true
    best, first, prev ← 1440, none, none
    for k ← 0 to 1439
        if seen[k]
            if prev is not none
                best ← min(best, k - prev)
            if first is none
                first ← k
            prev ← k
    return min(best, first + 1440 - prev)
`,
  run({ times }, t) {
    const ts = list(times), seen = new Set<number>();
    t.step({ title: "Start", line: 2, array: ts, labels: ts.map((x) => `${mins(x)} min`), vars: {}, message: "There are only 1440 minutes in a day. Mark each time's minute in a list of 1440 slots; walking the slots in order visits the times sorted, with no comparison sort." });
    for (const x of ts) {
      t.op();
      const v = mins(x);
      if (seen.has(v)) { t.step({ title: "Repeat", line: 5, array: ts, tones: Object.fromEntries(ts.map((y, k) => [k, (mins(y) === v ? "found" : "discard") as Tone])), vars: { answer: 0 }, done: "found", message: `${x} appears twice: the difference is 0.` }); return; }
      seen.add(v);
    }
    t.op(DAY);
    const marked = [...seen].sort((a, b) => a - b);
    t.step({ title: "Mark", line: 6, array: marked, labels: marked.map((v) => `slot ${v}`), vars: { marked: marked.length }, message: `Marked ${marked.length} slots. Walk all 1440 slots left to right: the marked ones come out in order (${marked.join(", ")}).` });
    let best = DAY, prev: number | null = null;
    marked.forEach((k, i) => {
      if (prev !== null) {
        const before = best;
        best = Math.min(best, k - prev);
        t.step({ title: `Slot ${k}`, line: 11, array: marked, labels: marked.map((v) => `slot ${v}`), tones: { [i - 1]: "compare", [i]: "compare" }, badge: { at: i, text: String(k - prev) }, vars: { prev, best },
          message: `Next marked slot ${k}: ${k - prev} after ${prev}.${best < before ? ` New best: ${best}.` : ""}` });
      }
      prev = k;
    });
    const wrap = marked[0] + DAY - marked[marked.length - 1];
    const ans = Math.min(best, wrap);
    t.step({ title: "Answer", line: 15, array: marked, labels: marked.map((v) => `slot ${v}`), tones: { 0: "compare", [marked.length - 1]: "compare" }, vars: { wrap, answer: ans }, done: "found",
      message: `Across midnight: ${marked[0]} + 1440 − ${marked[marked.length - 1]} = ${wrap}. The answer is ${ans}, in O(n + 1440).` });
  },
};

export const approaches = { pairs, sort: sorted, slots };

const clock = (k: number) => `${String(Math.floor(k / 60) % 24).padStart(2, "0")}:${String(k % 60).padStart(2, "0")}`;
export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: sorted, slot: 2 }, { approach: slots, slot: 3 }],
  (n) => ({ times: Array.from({ length: n }, (_, i) => clock((i * 37) % DAY)).join(", ") }),
  [8, 32, 128, 512],
);
