import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 4 };
export const fields: InputField[] = [{ key: "n", label: "n (board size)", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 5) return { error: "Use n from 1 to 5, so every step fits on screen." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
function board(n: number, cols: number[], extra: Record<string, Tone> = {}, mark: Tone = "settled") {
  const rows = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (cols[r] === c ? "Q" : "·")));
  const tones: Record<string, Tone> = Object.fromEntries(cols.map((c, r) => [`${r},${c}`, mark]));
  return { rows, labels: true, tones: { ...tones, ...extra } };
}

const perms: Approach<Input> = {
  id: "perms",
  name: "Every column order",
  code: `function totalNQueens(n)
    count ← 0
    for each ordering cols of 0 to n - 1  // n! ways
        // row r's queen sits in column cols[r]
        if no two queens share a diagonal
            count += 1
    return count
`,
  run({ n }, t) {
    let count = 0, seen = 0;
    const all: number[][] = [];
    const gen = (p: number[], used: boolean[]) => { if (p.length === n) { all.push([...p]); return; } for (let c = 0; c < n; c++) if (!used[c]) { used[c] = true; p.push(c); gen(p, used); p.pop(); used[c] = false; } };
    gen([], []);
    t.step({ title: "Start", line: 3, array: [], board: board(n, []), vars: { n, orderings: all.length }, message: `One queen per row and per column means the columns, row by row, are some ordering of 0 to ${n - 1}. Try all ${all.length} and check the diagonals.` });
    for (const cols of all) {
      seen++;
      let clash: [number, number] | null = null;
      for (let a = 0; a < n && !clash; a++) for (let b = a + 1; b < n; b++) { t.op(); if (Math.abs(cols[a] - cols[b]) === b - a) { clash = [a, b]; break; } }
      if (!clash) count++;
      t.step({ title: cols.join(" "), line: clash ? 5 : 6, array: [], board: clash ? board(n, cols, { [`${clash[0]},${cols[clash[0]]}`]: "miss", [`${clash[1]},${cols[clash[1]]}`]: "miss" }, "discard") : board(n, cols, {}, "found"), vars: { tried: seen, count },
        message: clash ? `Columns ${cols.join(" ")}: the queens in rows ${clash[0]} and ${clash[1]} share a diagonal.` : `Columns ${cols.join(" ")}: no two queens share a diagonal. Solution ${count}.` });
    }
    t.step({ title: "Answer", line: 7, array: [], board: board(n, []), vars: { answer: count }, done: count ? "found" : "notfound", message: `${count} solution${count === 1 ? "" : "s"}, after checking all ${all.length} orderings in full: O(n² · n!).` });
  },
};

const sets: Approach<Input> = {
  id: "sets",
  name: "Backtracking with three sets",
  code: `function totalNQueens(n)
    cols, diag, anti ← empty sets
    function place(r)
        if r = n
            return 1  // every row has a queen
        ways ← 0
        for c ← 0 to n - 1
            if c in cols or r - c in diag
                    or r + c in anti
                continue  // attacked
            add c, r - c, r + c to the sets
            ways += place(r + 1)
            remove c, r - c, r + c from the sets
        return ways
    return place(0)
`,
  run({ n }, t) {
    const cols: number[] = [], C = new Set<number>(), D = new Set<number>(), A = new Set<number>();
    const stack = () => ["place(0)", ...cols.map((c, r) => `place(${r + 1}) after col ${c}`)];
    let total = 0, asked = 0;
    t.step({ title: "Start", line: 15, array: [], board: board(n, []), stack: ["place(0)"], vars: { n }, message: `Place one queen per row, top to bottom. Three sets remember the taken columns and diagonals (r − c is the same along a ↘ diagonal, r + c along a ↙ one), so each square is checked in O(1).` });
    const place = (r: number): number => {
      if (r === n) {
        total++;
        t.step({ title: `Solution ${total}`, line: 5, array: [], board: board(n, cols, {}, "found"), stack: stack(), vars: { solutions: total }, key: true, message: `A queen in every row, none attacking: count 1 way (columns ${cols.join(" ")}).` });
        return 1;
      }
      const safe: number[] = [], hit: Record<string, Tone> = {};
      for (let c = 0; c < n; c++) { t.op(); if (C.has(c) || D.has(r - c) || A.has(r + c)) hit[`${r},${c}`] = "discard"; else safe.push(c); }
      if (!safe.length) {
        t.step({ title: `Row ${r}: stuck`, line: 10, array: [], board: board(n, cols, hit), stack: stack(), vars: { row: r }, message: `Every square in row ${r} is attacked by the queens above: 0 ways from here. Go back and move the last queen.` });
        return 0;
      }
      let ways = 0;
      for (const c of safe) {
        let ask: Ask = {};
        if (r > 0 && asked < 3 && Object.keys(hit).length) { asked++; const bad = Number(Object.keys(hit)[0].split(",")[1]); const opts = [`column ${c}`, `column ${bad}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Queens at columns ${cols.join(", ")} above. Where can row ${r}'s next queen go?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
        cols.push(c); C.add(c); D.add(r - c); A.add(r + c);
        t.step({ ...ask, title: `Row ${r}: col ${c}`, line: 12, array: [], board: board(n, cols, { ...hit, [`${r},${c}`]: "found" }), stack: stack(), vars: { row: r, col: c },
          message: `${Object.keys(hit).length ? `In row ${r}, column${Object.keys(hit).length > 1 ? "s" : ""} ${Object.keys(hit).map((k) => k.split(",")[1]).join(", ")} ${Object.keys(hit).length > 1 ? "are" : "is"} attacked. ` : ""}Put a queen at column ${c}, mark column ${c} and diagonals ${r - c} and ${r + c}, and go to row ${r + 1}.` });
        ways += place(r + 1);
        cols.pop(); C.delete(c); D.delete(r - c); A.delete(r + c);
      }
      return ways;
    };
    const ans = place(0);
    t.step({ title: "Answer", line: 15, array: [], board: board(n, []), stack: [], vars: { answer: ans }, done: ans ? "found" : "notfound", message: `${ans} way${ans === 1 ? "" : "s"}. Attacked squares are never tried, so far fewer than n! boards are built; the recursion is n deep.` });
  },
};

export const approaches = { perms, sets };

export const growth = measureGrowth(
  [{ approach: perms, slot: 1 }, { approach: sets, slot: 2 }],
  (n) => ({ n }),
  [4, 5, 6, 7],
);
