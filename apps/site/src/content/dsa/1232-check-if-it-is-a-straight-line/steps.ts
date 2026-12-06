import { type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Points as a flat list: x0, y0, x1, y1, ... */
export type Input = { points: number[] };

export const example: Input = { points: [1, 2, 3, 3, 5, 4, 7, 5, 4, 6] };

export const fields: InputField[] = [{ key: "points", label: "points (x, y pairs)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const p = raw.points;
  if (p.length % 2) return { error: "Give the points as x, y pairs: an even count of numbers." };
  if (p.length < 4) return { error: "Give at least two points." };
  const seen = new Set<string>();
  for (let i = 0; i < p.length; i += 2) { const k = `${p[i]},${p[i + 1]}`; if (seen.has(k)) return { error: `(${k}) appears twice; use different points.` }; seen.add(k); }
  return { input: raw };
}

const pts = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]] as [number, number]);
const cell = ([x, y]: [number, number]) => `(${x},${y})`;
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

const divide: Approach<Input> = {
  id: "divide",
  name: "Compare slopes by dividing",
  code: `function checkStraightLine(points)
    (x0, y0) ← points[0]
    (x1, y1) ← points[1]
    m ← (y1 - y0) / (x1 - x0)  // if x1 ≠ x0
    for i ← 2 to length(points) - 1
        (x, y) ← points[i]
        if x1 = x0  // the line is vertical
            if x ≠ x0
                return false
        else if x = x0
            return false
        else if (y - y0) / (x - x0) ≠ m
            return false
    return true
`,
  run({ points }, t) {
    const P = pts(points);
    const arr = P.map(cell);
    const [[x0, y0], [x1, y1]] = P;
    const vertical = x1 === x0;
    const slope = vertical ? 0 : (y1 - y0) / (x1 - x0);
    t.step({ title: "Line", line: 4, array: arr, tones: { 0: "settled", 1: "settled" }, vars: { slope: vertical ? "vertical" : fmt(slope) },
      message: vertical ? `The first two points share x = ${x0}: the line is vertical, and its slope can't be computed by dividing. Every point must have x = ${x0}.` : `The first two points fix the line. Its slope is rise over run: (${y1} − ${y0}) / (${x1} − ${x0}) = ${fmt(slope)}.` });
    for (let i = 2; i < P.length; i++) {
      t.op();
      const [x, y] = P[i];
      const base: Record<number, Tone> = Object.fromEntries(Array.from({ length: i }, (_, k) => [k, "settled" as Tone]));
      let ok: boolean, why: string, line: number;
      if (vertical) { ok = x === x0; line = 8; why = ok ? `x = ${x}, on the vertical line.` : `x = ${x}, not ${x0}: off the vertical line.`; }
      else if (x === x0) { ok = false; line = 10; why = `x = ${x0} again: from point 0 the run is 0, so this point is straight above or below it, not on a sloped line.`; }
      else { const s = (y - y0) / (x - x0); ok = s === slope; line = 12; why = `Slope from point 0: (${y} − ${y0}) / (${x} − ${x0}) = ${fmt(s)}, ${ok ? "the same" : `not ${fmt(slope)}`}.`; }
      t.step({ title: `Point ${i}`, line, array: arr, pointers: { i }, tones: { ...base, [i]: ok ? "found" : "miss" }, vars: { slope: vertical ? "vertical" : fmt(slope) }, message: why });
      if (!ok) { t.step({ title: "Answer", line: line + 1, array: arr, tones: { ...base, [i]: "miss" }, vars: { answer: false }, done: "notfound", message: `Point ${i} is off the line. false.` }); return; }
    }
    t.step({ title: "Answer", line: 14, array: arr, tones: Object.fromEntries(arr.map((_, k) => [k, "settled" as Tone])), vars: { answer: true }, done: "found",
      message: "Every point lies on the line. true. It works, but needed a special case for vertical lines, and dividing gives fractions that can round." });
  },
};

const cross: Approach<Input> = {
  id: "cross",
  name: "Cross-multiply",
  code: `function checkStraightLine(points)
    (x0, y0) ← points[0]
    (x1, y1) ← points[1]
    dx ← x1 - x0
    dy ← y1 - y0
    for i ← 2 to length(points) - 1
        (x, y) ← points[i]
        if dy × (x - x0) ≠ dx × (y - y0)
            return false
    return true
`,
  run({ points }, t) {
    const P = pts(points);
    const arr = P.map(cell);
    const [[x0, y0], [x1, y1]] = P;
    const dx = x1 - x0, dy = y1 - y0;
    t.step({ title: "Line", line: 5, array: arr, tones: { 0: "settled", 1: "settled" }, vars: { dx, dy },
      message: `Same slopes means (y − y0) / (x − x0) = dy / dx. Multiply both sides out: dy × (x − x0) = dx × (y − y0). No division, so no special case and no fractions. Here dx = ${dx}, dy = ${dy}.` });
    for (let i = 2; i < P.length; i++) {
      t.op();
      const [x, y] = P[i];
      const l = dy * (x - x0), r = dx * (y - y0);
      const ok = l === r;
      const base: Record<number, Tone> = Object.fromEntries(Array.from({ length: i }, (_, k) => [k, "settled" as Tone]));
      t.step({ ask: { q: `Point ${i} is (${x}, ${y}). dy × (x − x0) = ${dy} × ${x - x0}, dx × (y − y0) = ${dx} × ${y - y0}. On the line?`, options: ["Yes: the products match", "No: they differ"], answer: ok ? 0 : 1 },
        title: `Point ${i}`, line: 8, array: arr, pointers: { i }, tones: { ...base, [i]: ok ? "found" : "miss" }, badge: { at: i, text: `${l} ${ok ? "=" : "≠"} ${r}` }, vars: { dx, dy },
        message: `${dy} × ${x - x0} = ${l} and ${dx} × ${y - y0} = ${r}: ${ok ? "equal, so it's on the line" : "different, so it's off the line"}.` });
      if (!ok) { t.step({ title: "Answer", line: 9, array: arr, tones: { ...base, [i]: "miss" }, vars: { answer: false }, done: "notfound", message: `Point ${i} is off the line. false.` }); return; }
    }
    t.step({ title: "Answer", line: 10, array: arr, tones: Object.fromEntries(arr.map((_, k) => [k, "settled" as Tone])), vars: { answer: true }, done: "found",
      message: "Every point passes, with whole-number arithmetic only. true." });
  },
};

export const approaches = { divide, cross };
