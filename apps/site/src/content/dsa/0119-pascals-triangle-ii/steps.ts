import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { k: number };

export const example: Input = { k: 5 };

export const fields: InputField[] = [{ key: "k", label: "row k (0 to 8)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.k) || raw.k < 0 || raw.k > 8) return { error: "Use rows 0 to 8 so the triangle fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pad = (rows: number[][], W: number) => rows.map((r) => [...r, ...Array(W - r.length).fill("")]);

const rows: Approach<Input> = {
  id: "rows",
  name: "Build every row",
  code: `function getRow(k)
    rows ← [[1]]
    for r ← 1 to k
        prev ← rows[r - 1]
        row ← array of r + 1, all 1
        for i ← 1 to r - 1
            row[i] ← prev[i - 1] + prev[i]
        rows.push(row)
    return rows[k]
`,
  run({ k }, t) {
    const all: number[][] = [[1]];
    let asked = 0;
    t.step({ title: "Row 0", line: 2, array: [], board: { rows: pad(all, k + 1) }, vars: {},
      message: "Each row starts and ends with 1, and every number inside is the sum of the two numbers above it. Build the rows one by one, down to row k." });
    for (let r = 1; r <= k; r++) {
      const prev = all[r - 1], row = Array(r + 1).fill(1);
      for (let i = 1; i < r; i++) { t.op(); row[i] = prev[i - 1] + prev[i]; }
      let ask: Ask = {};
      if (asked < 2 && r >= 3) { asked++; const right = `${row[1]}`, wrong = `${row[1] + 1}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Row ${r - 1} is ${prev.join(", ")}. What is the second number of row ${r}?`, options: opts, answer: opts.indexOf(right) } }; }
      all.push(row);
      t.step({ ...ask, title: `Row ${r}`, line: 8, array: [], board: { rows: pad(all, k + 1), tones: Object.fromEntries(row.map((_, i) => [`${r},${i}`, "found" as Tone])) }, vars: { r },
        message: `Row ${r}: ${row.join(", ")}. ${r > 1 ? `For example ${prev[0]} + ${prev[1]} = ${row[1]}.` : "Just the two 1s."}` });
    }
    t.step({ title: "Answer", line: 9, array: [], board: { rows: pad(all, k + 1), tones: Object.fromEntries(all[k].map((_, i) => [`${k},${i}`, "settled" as Tone])) }, vars: { answer: JSON.stringify(all[k]) }, done: "found",
      message: `Row ${k} is [${all[k].join(", ")}]. Building every row takes O(k²) time and keeps O(k²) numbers.` });
  },
};

const inPlace: Approach<Input> = {
  id: "inPlace",
  name: "One row, right to left",
  code: `function getRow(k)
    row ← array of k + 1, all 0
    row[0] ← 1
    for r ← 1 to k
        for i ← r down to 1  // right to left
            row[i] ← row[i] + row[i - 1]
    return row
`,
  run({ k }, t) {
    const row = Array(k + 1).fill(0);
    row[0] = 1;
    let asked = 0;
    t.step({ title: "Row 0", line: 3, array: [...row], tones: { 0: "settled" }, vars: {},
      message: "Keep one array and turn it into the next row in place. Going right to left, row[i] + row[i - 1] still reads the old row[i - 1], because it hasn't been changed yet." });
    for (let r = 1; r <= k; r++) {
      const before = [...row];
      for (let i = r; i >= 1; i--) { t.op(); row[i] += row[i - 1]; }
      let ask: Ask = {};
      if (asked < 1 && r === 3) { asked++; ask = { ask: { q: "Why go right to left?", options: ["So row[i - 1] still holds the old row's value", "Because rows are symmetric", "To save one addition"], answer: 0 } }; }
      t.step({ ...ask, title: `Row ${r}`, key: true, line: 6, array: [...row], tones: Object.fromEntries(row.map((_, i) => [i, (i <= r ? "found" : "discard") as Tone])), vars: { r },
        message: `From ${before.slice(0, r).join(", ")} to ${row.slice(0, r + 1).join(", ")}: each entry adds the one on its left, working from the right end.` });
    }
    t.step({ title: "Answer", line: 7, array: [...row], vars: { answer: JSON.stringify(row) }, done: "found",
      message: `Row ${k} is [${row.join(", ")}]. Still O(k²) time, but only O(k) space.` });
  },
};

const formula: Approach<Input> = {
  id: "formula",
  name: "Each entry from the last",
  code: `function getRow(k)
    row ← array of k + 1, all 1
    for i ← 1 to k
        row[i] ← row[i - 1] × (k - i + 1) / i
    return row
`,
  run({ k }, t) {
    const row = Array(k + 1).fill(1);
    t.step({ title: "Start", line: 2, array: [...row], tones: { 0: "settled" }, vars: {},
      message: `Entry i of row k counts the ways to choose i things from k, and each is the previous one times (k - i + 1) / i. The division is always exact.` });
    for (let i = 1; i <= k; i++) {
      t.op();
      row[i] = (row[i - 1] * (k - i + 1)) / i;
      t.step({ title: `row[${i}] = ${row[i]}`, line: 4, array: [...row], pointers: { i }, tones: { ...Object.fromEntries(Array.from({ length: i }, (_, j) => [j, "settled" as Tone])), [i]: "found" }, vars: { i },
        message: `${row[i - 1]} × ${k - i + 1} / ${i} = ${row[i]}.` });
    }
    t.step({ title: "Answer", line: 5, array: [...row], vars: { answer: JSON.stringify(row) }, done: "found",
      message: `Row ${k} is [${row.join(", ")}]. One step per entry: O(k) time, O(k) space for the answer.` });
  },
};

export const approaches = { rows, inPlace, formula };

export const growth = measureGrowth(
  [{ approach: rows, slot: 1 }, { approach: inPlace, slot: 2 }, { approach: formula, slot: 3 }],
  (n) => ({ k: n }),
  [4, 8, 16, 24, 32],
);
