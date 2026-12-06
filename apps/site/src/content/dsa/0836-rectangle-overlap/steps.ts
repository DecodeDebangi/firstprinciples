import { type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Each rectangle as [x1, y1, x2, y2]: bottom-left and top-right corners. */
export type Input = { rec1: number[]; rec2: number[] };

export const example: Input = { rec1: [0, 0, 4, 3], rec2: [2, 1, 6, 5] };

export const fields: InputField[] = [
  { key: "rec1", label: "rec1 (x1, y1, x2, y2)", kind: "numbers" },
  { key: "rec2", label: "rec2 (x1, y1, x2, y2)", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  for (const [name, r] of [["rec1", raw.rec1], ["rec2", raw.rec2]] as const) {
    if (r.length !== 4) return { error: `${name} needs 4 numbers: x1, y1, x2, y2.` };
    if (r[0] >= r[2] || r[1] >= r[3]) return { error: `${name}: x1 must be less than x2, and y1 less than y2.` };
  }
  const all = [...raw.rec1, ...raw.rec2];
  if (Math.min(...all) < -6 || Math.max(...all) > 12) return { error: "Keep coordinates between -6 and 12 so the picture fits." };
  return { input: raw };
}

/** Draw both rectangles on unit squares (A, B, AB = both), with the real coordinates as an axis on the left and bottom. */
function picture(a: number[], b: number[], focus: "x" | "y" | null = null) {
  const xs = [a[0], a[2], b[0], b[2]], ys = [a[1], a[3], b[1], b[3]];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const rows: string[][] = [], tones: Record<string, Tone> = {};
  for (let y = y1 - 1, r = 0; y >= y0; y--, r++) {
    const row: string[] = [`y${y}`];
    tones[`${r},0`] = "discard";
    for (let x = x0, c = 1; x < x1; x++, c++) {
      const inA = x >= a[0] && x < a[2] && y >= a[1] && y < a[3];
      const inB = x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
      row.push(inA && inB ? "AB" : inA ? "A" : inB ? "B" : "");
      if (inA || inB) tones[`${r},${c}`] = inA && inB ? "found" : inA ? "side-a" : "side-b";
      else if (focus) tones[`${r},${c}`] = "discard";
    }
    rows.push(row);
  }
  const axis = ["", ...Array.from({ length: x1 - x0 }, (_, c) => `x${x0 + c}`)];
  rows.push(axis);
  axis.forEach((_, c) => { tones[`${rows.length - 1},${c}`] = "discard"; });
  return { rows, tones };
}

const misses: Approach<Input> = {
  id: "misses",
  name: "Rule out the four ways to miss",
  code: `function isRectangleOverlap(a, b)
    if a.x2 ≤ b.x1  // a is left of b
        return false
    if b.x2 ≤ a.x1  // a is right of b
        return false
    if a.y2 ≤ b.y1  // a is below b
        return false
    if b.y2 ≤ a.y1  // a is above b
        return false
    return true
`,
  run({ rec1: a, rec2: b }, t) {
    const checks: [string, boolean, string][] = [
      ["left", a[2] <= b[0], `a.x2 = ${a[2]} ≤ b.x1 = ${b[0]}`],
      ["right", b[2] <= a[0], `b.x2 = ${b[2]} ≤ a.x1 = ${a[0]}`],
      ["below", a[3] <= b[1], `a.y2 = ${a[3]} ≤ b.y1 = ${b[1]}`],
      ["above", b[3] <= a[1], `b.y2 = ${b[3]} ≤ a.y1 = ${a[1]}`],
    ];
      t.step({ title: "Start", line: 1, array: [], board: picture(a, b), vars: {},
      message: "Two rectangles miss each other only if one is entirely left of, right of, below or above the other. Check those four; if none holds, they overlap. Touching edges don't count as overlap." });
    for (let k = 0; k < 4; k++) {
      t.op();
      const [name, hit, txt] = checks[k];
      t.step({ ask: { q: `Is rec1 entirely ${name} of rec2? (${txt.replace(" ≤ ", " vs ")})`, options: ["Yes, so no overlap", "No, keep checking"], answer: hit ? 0 : 1 },
        title: `${name[0].toUpperCase()}${name.slice(1)}?`, line: 2 + 2 * k, array: [], board: picture(a, b), vars: { [name]: hit },
        message: hit ? `${txt}: rec1 is entirely ${name} of rec2. They can't overlap.` : `${txt.replace("≤", ">")}: not entirely ${name}.` });
      if (hit) { t.step({ title: "Answer", line: 3 + 2 * k, array: [], board: picture(a, b), vars: { answer: false }, done: "notfound", message: "false: they don't share any area." }); return; }
    }
    t.step({ title: "Answer", line: 10, array: [], board: picture(a, b), vars: { answer: true }, done: "found",
      message: "None of the four ways to miss holds, so they share some area (AB). true." });
  },
};

const axes: Approach<Input> = {
  id: "axes",
  name: "Overlap on both axes",
  code: `function isRectangleOverlap(a, b)
    width ← min(a.x2, b.x2) - max(a.x1, b.x1)
    height ← min(a.y2, b.y2) - max(a.y1, b.y1)
    return width > 0 and height > 0
`,
  run({ rec1: a, rec2: b }, t) {
      const left = Math.max(a[0], b[0]), right = Math.min(a[2], b[2]);
    const bottom = Math.max(a[1], b[1]), top = Math.min(a[3], b[3]);
    const width = right - left, height = top - bottom;
    t.op(2);
    t.step({ title: "Start", line: 1, array: [], board: picture(a, b), vars: {},
      message: "Squash each rectangle onto the x axis: it becomes a segment. The rectangles overlap exactly when their x segments overlap and their y segments overlap." });
    t.step({ ask: { q: `x segments [${a[0]}, ${a[2]}] and [${b[0]}, ${b[2]}]. How wide is their overlap?`, options: [width, a[2] - a[0], b[2] - b[0], width + 1, width - 1].map(String).filter((o, k, q) => q.indexOf(o) === k).slice(0, 3), answer: 0 },
      title: "Width", line: 2, array: [], board: picture(a, b, "x"), vars: { width },
      message: `The shared x range starts at the later left edge, max(${a[0]}, ${b[0]}) = ${left}, and ends at the earlier right edge, min(${a[2]}, ${b[2]}) = ${right}. Width ${right} − ${left} = ${width}${width > 0 ? "." : ": nothing shared."}` });
    t.step({ title: "Height", line: 3, array: [], board: picture(a, b, "y"), vars: { width, height },
      message: `The same on y: from max(${a[1]}, ${b[1]}) = ${bottom} to min(${a[3]}, ${b[3]}) = ${top}. Height ${height}${height > 0 ? "." : ": nothing shared."}` });
    const ok = width > 0 && height > 0;
    t.step({ title: "Answer", line: 4, array: [], board: picture(a, b), vars: { width, height, answer: ok }, done: ok ? "found" : "notfound",
      message: ok ? `Both are positive, so they share a ${width} × ${height} area. true.` : `A side of 0 or less means no shared area. false.` });
  },
};

export const approaches = { misses, axes };
