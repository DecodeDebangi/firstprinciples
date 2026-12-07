import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { ratings: number[] };

export const example: Input = { ratings: [1, 3, 4, 2, 1, 2] };

export const fields: InputField[] = [{ key: "ratings", label: "ratings", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.ratings.length) return { error: "Give at least one rating." };
  if (raw.ratings.length > 10) return { error: "Use at most 10 kids so the animation fits." };
  if (raw.ratings.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Ratings are whole numbers from 0 to 99." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const sum = (c: number[]) => c.reduce((a, b) => a + b, 0);
const row = (c: number[], tones: Record<string, Tone> = {}) => ({ title: "candies c", rows: [[...c]], tones });

const sweeps: Approach<Input> = {
  id: "sweeps",
  name: "Fix neighbours until nothing changes",
  code: `function candy(r)  // r: the ratings
    n ← length(r)
    c ← array of n, all 1
    changed ← true
    while changed
        changed ← false
        for i ← 0 to n - 1
            if i > 0 and r[i] > r[i - 1]
                if c[i] ≤ c[i - 1]
                    c[i] ← c[i - 1] + 1
                    changed ← true
            if i < n - 1 and r[i] > r[i + 1]
                if c[i] ≤ c[i + 1]
                    c[i] ← c[i + 1] + 1
                    changed ← true
    return sum of c
`,
  run({ ratings: r }, t) {
    const n = r.length, c = Array(n).fill(1);
    let sweep = 0, changed = true;
    t.step({ title: "One each", line: 3, array: r, grid: row(c), vars: { sweep },
      message: "Every kid gets at least one candy. A kid rated higher than a neighbour must get more than that neighbour. Start with 1 each and fix any kid who breaks the rule, sweeping until nothing changes." });
    while (changed) {
      changed = false; sweep++;
      for (let i = 0; i < n; i++) {
        for (const d of [-1, 1]) {
          const j = i + d;
          if (j < 0 || j >= n) continue;
          t.op();
          if (r[i] > r[j] && c[i] <= c[j]) {
            const was = c[i];
            c[i] = c[j] + 1; changed = true;
            t.step({ title: `Sweep ${sweep}: raise kid ${i}`, line: d < 0 ? 10 : 14, array: r, pointers: { i }, tones: { [i]: "found", [j]: "compare" }, grid: row(c, { [`0,${i}`]: "found" }), badge: { at: i, text: `${r[i]} > ${r[j]}` }, vars: { sweep, total: sum(c) },
              message: `Kid ${i} (rating ${r[i]}) beats ${d < 0 ? "left" : "right"} neighbour ${j} (rating ${r[j]}) but has ${was} candy${was === 1 ? "" : "s"} to their ${c[j]}. Raise it to ${c[j]} + 1 = ${c[i]}.` });
          }
        }
      }
      t.step({ title: `Sweep ${sweep}: ${changed ? "changed" : "no change"}`, line: changed ? 5 : 16, array: r, grid: row(c), vars: { sweep, total: sum(c) },
        message: changed ? `Sweep ${sweep} raised someone, and a raise can break the rule for a neighbour already checked. Sweep again.` : `Sweep ${sweep} changed nothing: every kid now has more than any lower-rated neighbour.` });
    }
    t.step({ title: `Answer ${sum(c)}`, line: 16, array: r, grid: row(c, Object.fromEntries(c.map((_, i) => [`0,${i}`, "settled" as Tone]))), vars: { answer: sum(c) }, done: "found",
      message: `${c.join(" + ")} = ${sum(c)} candies. But a long falling slope gains only one candy per sweep at its top: up to n sweeps of n kids, O(n²).` });
  },
};

const twoPasses: Approach<Input> = {
  id: "twoPasses",
  name: "One pass each way",
  code: `function candy(r)  // r: the ratings
    n ← length(r)
    c ← array of n, all 1
    for i ← 1 to n - 1  // left neighbours
        if r[i] > r[i - 1]
            c[i] ← c[i - 1] + 1
    for i ← n - 2 down to 0  // right neighbours
        if r[i] > r[i + 1]
            c[i] ← max(c[i], c[i + 1] + 1)
    return sum of c
`,
  run({ ratings: r }, t) {
    const n = r.length, c = Array(n).fill(1);
    let asked = 0;
    t.step({ title: "One each", line: 3, array: r, grid: row(c), vars: {},
      message: "Every kid gets at least one candy. Split the rule in two: beat your left neighbour (fixed by a pass left to right) and beat your right neighbour (fixed by a pass right to left)." });
    for (let i = 1; i < n; i++) {
      t.op();
      const up = r[i] > r[i - 1];
      let ask: Ask = {};
      if (asked < 2 && i > 1) { asked++; const v = up ? c[i - 1] + 1 : 1; const o = [`${v}`, `${up ? 1 : c[i - 1] + 1}`]; const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `Left to right: kid ${i} is rated ${r[i]}, kid ${i - 1} is rated ${r[i - 1]} with ${c[i - 1]} candies. How many does kid ${i} get?`, options: opts, answer: opts.indexOf(`${v}`) } }; }
      if (up) c[i] = c[i - 1] + 1;
      t.step({ ...ask, title: `→ kid ${i}: ${c[i]}`, line: up ? 6 : 5, array: r, pointers: { i }, tones: { [i]: up ? "found" : "miss", [i - 1]: "compare" }, grid: row(c, { [`0,${i}`]: up ? "found" : "miss" }), badge: { at: i, text: `${r[i]} ${up ? ">" : "≤"} ${r[i - 1]}` }, vars: { i },
        message: up ? `${r[i]} > ${r[i - 1]}: kid ${i} must beat kid ${i - 1}, so ${c[i - 1]} + 1 = ${c[i]}.` : `${r[i]} isn't more than ${r[i - 1]}: no left rule to meet. Keep ${c[i]}.` });
    }
    for (let i = n - 2; i >= 0; i--) {
      t.op();
      const down = r[i] > r[i + 1];
      const was = c[i];
      const v = down ? Math.max(c[i], c[i + 1] + 1) : c[i];
      let ask: Ask = {};
      if (asked < 4 && down) { asked++; const o = [`${v}`, `${v === was ? c[i + 1] + 1 : was}`].filter((x, k, a) => a.indexOf(x) === k); if (o.length > 1) { const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `Right to left: kid ${i} (rating ${r[i]}, ${was} candies) beats kid ${i + 1} (${c[i + 1]} candies). What does kid ${i} end with?`, options: opts, answer: opts.indexOf(`${v}`) } }; } }
      c[i] = v;
      const raised = v > was;
      t.step({ ...ask, title: `← kid ${i}: ${c[i]}`, key: down, line: down ? 9 : 8, array: r, pointers: { i }, tones: { [i]: raised ? "found" : down ? "settled" : "miss", [i + 1]: "compare" }, grid: row(c, { [`0,${i}`]: raised ? "found" : down ? "settled" : "miss" }), badge: { at: i, text: `${r[i]} ${down ? ">" : "≤"} ${r[i + 1]}` }, vars: { i },
        message: !down ? `${r[i]} isn't more than ${r[i + 1]}: no right rule to meet. Keep ${c[i]}.` : raised ? `${r[i]} > ${r[i + 1]}: kid ${i} must beat kid ${i + 1}'s ${c[i + 1]}. max(${was}, ${c[i + 1]} + 1) = ${c[i]}.` : `${r[i]} > ${r[i + 1]}, but kid ${i}'s ${was} already beats ${c[i + 1]}. max(${was}, ${c[i + 1] + 1}) keeps ${was}, which still satisfies the left rule too.` });
    }
    t.step({ title: `Answer ${sum(c)}`, line: 10, array: r, grid: row(c, Object.fromEntries(c.map((_, i) => [`0,${i}`, "settled" as Tone]))), vars: { answer: sum(c) }, done: "found",
      message: `${c.join(" + ")} = ${sum(c)} candies. Two passes: O(n) time, O(n) space.` });
  },
};

export const approaches = { sweeps, twoPasses };

/** A long falling slope: the sweeps gain one candy at a time from the bottom up. */
export const growth = measureGrowth(
  [{ approach: sweeps, slot: 1 }, { approach: twoPasses, slot: 2 }],
  (n) => ({ ratings: Array.from({ length: n }, (_, i) => n - i) }),
  [8, 16, 32, 64, 128],
);
