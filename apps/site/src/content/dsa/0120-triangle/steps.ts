import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Rows split by /, numbers by spaces. */
export type Input = { tri: string };

export const example: Input = { tri: "3 / 4 7 / 9 8 1" };

export const fields: InputField[] = [{ key: "tri", label: "rows (split by /)", kind: "raw" }];

const parse = (s: string) => s.split("/").map((r) => r.trim().split(/\s+/).filter(Boolean).map(Number));

export function prepare(raw: Input): Prepared<Input> {
  const rows = parse(raw.tri);
  if (rows.length < 1 || rows.length > 5) return { error: "Use 1 to 5 rows." };
  if (rows.some((r, i) => r.length !== i + 1)) return { error: "Row i (from 0) needs i + 1 numbers: 1, then 2, then 3, …" };
  if (rows.flat().some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return { error: "Use whole numbers from -99 to 99." };
  return { input: { tri: rows.map((r) => r.join(" ")).join(" / ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const board = (tri: number[][], tones: Record<string, Tone> = {}) => ({ rows: tri.map((r) => [...r, ...Array(tri.length - r.length).fill("")]), tones });

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion",
  code: `function minimumTotal(tri)
    return best(0, 0)
function best(r, c)  // cheapest path from (r, c)
    if r = length(tri) - 1
        return tri[r][c]
    down ← best(r + 1, c)
    right ← best(r + 1, c + 1)
    return tri[r][c] + min(down, right)
`,
  run({ tri: s }, t) {
    const tri = parse(s), n = tri.length;
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let repeats = 0, asked = 0;
    const go = (parent: string | null, r: number, c: number): number => {
      const id = tree.add(parent, tri[r][c]);
      label.set(id, `best(${r}, ${c})`);
      if (r === n - 1) {
        tree.log({ id, kind: "call", line: 5, title: `(${r}, ${c}) = ${tri[r][c]}`, note: String(tri[r][c]), vars: { r, c, returns: tri[r][c] }, message: `(${r}, ${c}) is on the bottom row: the path is just ${tri[r][c]}.` });
        return tri[r][c];
      }
      const again = seen.has(`${r},${c}`);
      seen.add(`${r},${c}`);
      if (again) repeats++;
      tree.log({ id, kind: again ? "prune" : "call", line: 6, title: `best(${r}, ${c})`, vars: { r, c }, message: `${again ? `(${r}, ${c}) again: worked out from scratch a second time. ` : ""}From ${tri[r][c]} at (${r}, ${c}), step down to (${r + 1}, ${c}) or (${r + 1}, ${c + 1}). Find both.` });
      const a = go(id, r + 1, c), b = go(id, r + 1, c + 1);
      const v = tri[r][c] + Math.min(a, b);
      let ask: Ask = {};
      if (asked < 2 && a !== b) { asked++; const right = `${v}`, wrong = `${tri[r][c] + Math.max(a, b)}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Below (${r}, ${c}), the cheapest paths cost ${a} and ${b}. What does best(${r}, ${c}) return?`, options: opts, answer: opts.indexOf(right) } }; }
      tree.log({ id, kind: "call", line: 8, title: `best(${r}, ${c}) = ${v}`, note: String(v), ...ask, vars: { r, c, down: a, right: b, returns: v }, message: `${tri[r][c]} + min(${a}, ${b}) = ${v}.` });
      return v;
    };
    const ans = go(null, 0, 0);
    tree.replay(t, {
      intro: { line: 2, title: "Start", message: `From each number you step to one of the two just below it. The cheapest path from a number is the number plus the cheaper of the two paths below. Each node is a call, labelled with its number; under it, the cheapest path from there.`, vars: {} },
      finish: () => ({ line: 2, title: `Answer ${ans}`, message: `The cheapest path costs ${ans}. But ${tree.nodes.length} calls for ${(n * (n + 1)) / 2} cells${repeats ? `; ${repeats} repeat${repeats === 1 ? "" : "s"} (red)` : ""}: 2ⁿ calls for n rows.`, vars: { answer: ans }, done: "found" }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const bottomUp: Approach<Input> = {
  id: "bottomUp",
  name: "From the bottom up",
  code: `function minimumTotal(tri)
    n ← length(tri)
    b ← copy(tri[n - 1])  // best from each cell
    for r ← n - 2 down to 0
        for c ← 0 to r
            b[c] ← tri[r][c] + min(b[c], b[c + 1])
    return b[0]
`,
  run({ tri: s }, t) {
    const tri = parse(s), n = tri.length, b = [...tri[n - 1]];
    const done: Record<string, Tone> = Object.fromEntries(tri[n - 1].map((_, c) => [`${n - 1},${c}`, "settled" as Tone]));
    const panel = (hl: Record<string, Tone> = {}) => ({ title: "b[c]: cheapest path from row r, cell c", rows: [b.map((v) => v)], colLabels: b.map((_, c) => c), tones: hl });
    let asked = 0;
    t.step({ title: "Bottom row", line: 3, array: [], board: board(tri, done), grid: panel(), vars: {},
      message: "Work upwards. From the bottom row, the cheapest path is the number itself. Each row above adds its number to the cheaper of the two paths below it, overwriting one array." });
    for (let r = n - 2; r >= 0; r--) {
      for (let c = 0; c <= r; c++) {
        t.op();
        const [x, y] = [b[c], b[c + 1]];
        b[c] = tri[r][c] + Math.min(x, y);
        let ask: Ask = {};
        if (asked < 2 && x !== y) { asked++; const right = `${b[c]}`, wrong = `${tri[r][c] + Math.max(x, y)}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `${tri[r][c]} at (${r}, ${c}) sits above paths costing ${x} and ${y}. Its cheapest path?`, options: opts, answer: opts.indexOf(right) } }; }
        done[`${r},${c}`] = "settled";
        t.step({ ...ask, title: `(${r}, ${c}): ${b[c]}`, key: r === 0, line: 6, array: [], board: board(tri, { ...done, [`${r},${c}`]: "found", [`${r + 1},${x <= y ? c : c + 1}`]: "compare" }), grid: panel({ [`0,${c}`]: "found" }), vars: { r, c },
          message: `${tri[r][c]} + min(${x}, ${y}) = ${b[c]}: go ${x <= y ? "straight down" : "down and right"}.` });
      }
    }
    t.step({ title: `Answer ${b[0]}`, line: 7, array: [], board: board(tri), grid: panel({ "0,0": "found" }), vars: { answer: b[0] }, done: "found",
      message: `The cheapest path from the top costs ${b[0]}. Each cell once: O(n²) time for n rows, and one row of space: O(n).` });
  },
};

export const approaches = { recurse, bottomUp };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: bottomUp, slot: 3 }],
  (n) => ({ tri: Array.from({ length: n }, (_, r) => Array.from({ length: r + 1 }, (_, c) => (r * 7 + c * 3) % 10).join(" ")).join(" / ") }),
  [3, 6, 9, 12, 15],
);
