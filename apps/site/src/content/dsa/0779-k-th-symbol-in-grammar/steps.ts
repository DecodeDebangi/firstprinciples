import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; k: number };

export const example: Input = { n: 4, k: 6 };

export const fields: InputField[] = [
  { key: "n", label: "row n (1 to 5)", kind: "number" },
  { key: "k", label: "position k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 5) return { error: "Use rows 1 to 5 so every row fits on screen." };
  const len = 2 ** (raw.n - 1);
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > len) return { error: `Row ${raw.n} has ${len} symbol${len === 1 ? "" : "s"}: k is 1 to ${len}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

/** Rows 1..n, padded to the width of row n so they draw as one board. */
function rowsUpTo(n: number) {
  const rows: string[] = ["0"];
  for (let r = 1; r < n; r++) rows.push([...rows[r - 1]].map((c) => (c === "0" ? "01" : "10")).join(""));
  return rows;
}
const padded = (rows: string[], W: number) => rows.map((r) => [...r, ...Array(W - r.length).fill("")]);

const build: Approach<Input> = {
  id: "build",
  name: "Build every row",
  code: `function kthGrammar(n, k)
    row ← "0"
    repeat n - 1 times
        next ← ""
        for each ch in row
            if ch = "0"
                next ← next + "01"
            else
                next ← next + "10"
        row ← next
    return row[k - 1]
`,
  run({ n, k }, t) {
    const all = rowsUpTo(n), W = all[n - 1].length;
    const shown: string[] = ["0"];
    let asked = 0;
    t.step({ title: "Row 1", line: 2, array: [], board: { rows: padded(shown, W), labels: true }, vars: { row: "0" },
      message: `Row 1 is "0". Each next row replaces every 0 with 01 and every 1 with 10, so rows double in length.` });
    for (let r = 1; r < n; r++) {
      const prev = shown[r - 1];
      for (const _ of prev) t.op();
      const next = [...prev].map((c) => (c === "0" ? "01" : "10")).join("");
      let ask: Ask = {};
      if (asked < 2 && r > 1) { asked++; const wrong = [...prev].map((c) => (c === "0" ? "10" : "01")).join(""); const opts = asked % 2 ? [next, wrong] : [wrong, next]; ask = { ask: { q: `Row ${r} is ${prev}. What is row ${r + 1}?`, options: opts, answer: opts.indexOf(next) } }; }
      shown.push(next);
      t.step({ ...ask, title: `Row ${r + 1}`, line: 10, array: [], board: { rows: padded(shown, W), labels: true, tones: Object.fromEntries([...next].map((_, c) => [`${r},${c}`, "active" as Tone])) }, vars: { row: next },
        message: `Replace each symbol of "${prev}": 0 → 01, 1 → 10. Row ${r + 1} is "${next}", ${next.length} symbols.` });
    }
    const ans = Number(shown[n - 1][k - 1]);
    t.step({ title: `Answer ${ans}`, line: 11, array: [], board: { rows: padded(shown, W), labels: true, tones: { [`${n - 1},${k - 1}`]: "found" } }, vars: { answer: ans }, done: "found",
      message: `Symbol ${k} of row ${n} is ${ans}. But row n has 2^(n - 1) symbols: building it is O(2^n), hopeless for n = 30.` });
  },
};

const parent: Approach<Input> = {
  id: "parent",
  name: "Ask the parent symbol",
  code: `function kthGrammar(n, k)
    if n = 1
        return 0
    p ← kthGrammar(n - 1, ceil(k / 2))
    if k is odd
        return p  // left child: the same
    return 1 - p  // right child: flipped
`,
  run({ n, k }, t) {
    const all = rowsUpTo(n), W = all[n - 1].length;
    const stack: string[] = [];
    const path: Record<string, Tone> = {};
    const board = (extra: Record<string, Tone> = {}) => ({ rows: padded(all, W), labels: true, tones: { ...path, ...extra } });
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: board(), vars: { n, k },
      message: `Every symbol in row n comes from one symbol in row n - 1: positions 2j - 1 and 2j both come from position j. The left child copies its parent; the right child flips it. So follow k up to row 1.` });
    const go = (r: number, kk: number): number => {
      t.op();
      stack.push(`kthGrammar(${r}, ${kk})`);
      path[`${r - 1},${kk - 1}`] = "visited";
      if (r === 1) {
        t.step({ title: "Row 1: 0", line: 3, array: [], board: board({ [`0,0`]: "found" }), stack: [...stack], stackTitle: "Calls", vars: { n: r, k: kk },
          message: "Row 1 is just \"0\": return 0." });
        stack.pop();
        return 0;
      }
      const up = Math.ceil(kk / 2);
      t.step({ title: `Row ${r}, k ${kk}: ask parent`, line: 4, array: [], board: board({ [`${r - 1},${kk - 1}`]: "active", [`${r - 2},${up - 1}`]: "compare" }), stack: [...stack], stackTitle: "Calls", vars: { n: r, k: kk },
        message: `Symbol ${kk} of row ${r} comes from symbol ceil(${kk} / 2) = ${up} of row ${r - 1}. Find that first.` });
      const p = go(r - 1, up);
      const odd = kk % 2 === 1;
      const v = odd ? p : 1 - p;
      let ask: Ask = {};
      if (asked < 2) { asked++; const opts = asked % 2 ? ["0", "1"] : ["1", "0"]; ask = { ask: { q: `The parent is ${p}, and k = ${kk} is ${odd ? "odd (a left child)" : "even (a right child)"}. What is symbol ${kk} of row ${r}?`, options: opts, answer: opts.indexOf(String(v)) } }; }
      path[`${r - 1},${kk - 1}`] = "settled";
      t.step({ ...ask, title: `Row ${r}, k ${kk}: ${v}`, key: true, line: odd ? 6 : 7, array: [], board: board({ [`${r - 1},${kk - 1}`]: "found", [`${r - 2},${up - 1}`]: "compare" }), stack: [...stack], stackTitle: "Calls", vars: { n: r, k: kk, p },
        message: odd ? `${kk} is odd: a left child, the same as its parent. Return ${v}.` : `${kk} is even: a right child, the parent flipped. 1 - ${p} = ${v}.` });
      stack.pop();
      return v;
    };
    const ans = go(n, k);
    t.step({ title: `Answer ${ans}`, line: 7, array: [], board: board({ [`${n - 1},${k - 1}`]: "found" }), stack: [], stackTitle: "Calls", vars: { answer: ans }, done: "found",
      message: `Symbol ${k} of row ${n} is ${ans}. One call per row: O(n) time and O(n) stack, without building any row.` });
  },
};

export const approaches = { build, parent };

export const growth = measureGrowth(
  [{ approach: build, slot: 1 }, { approach: parent, slot: 2 }],
  (n) => ({ n, k: 2 ** (n - 1) }),
  [2, 4, 6, 8, 10, 12],
);
