import { type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { a: string; b: string };

export const example: Input = { a: "1011", b: "111" };

export const fields: InputField[] = [
  { key: "a", label: "a (binary)", kind: "text" },
  { key: "b", label: "b (binary)", kind: "text" },
];

export function prepare(raw: Input): Prepared<Input> {
  for (const s of [raw.a, raw.b]) {
    if (!/^[01]+$/.test(s)) return { error: "Use only the digits 0 and 1." };
    if (s.length > 1 && s[0] === "0") return { error: "No leading zeros, except for \"0\" itself." };
    if (s.length > 10) return { error: "Use at most 10 digits each so the sum fits." };
  }
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

/** The sum laid out like column addition: carries, a, b, then the sum, right-aligned. */
function layout(a: string, b: string) {
  const W = Math.max(a.length, b.length) + 1;
  const pad = (s: string) => [...Array(W - s.length).fill(""), ...s];
  return { W, A: pad(a), B: pad(b) };
}

const convert: Approach<Input> = {
  id: "convert",
  name: "Convert to numbers and back",
  code: `function addBinary(a, b)
    x ← 0, y ← 0  // overflow on long strings!
    for each ch in a
        x ← x × 2 + ch
    for each ch in b
        y ← y × 2 + ch
    s ← x + y
    if s = 0
        return "0"
    out ← ""
    while s > 0
        out ← (s mod 2) + out
        s ← floor(s / 2)
    return out
`,
  run({ a, b }, t) {
    const { W, A, B } = layout(a, b);
    const outRow = Array(W).fill("");
    const board = (tones: Record<string, Tone> = {}) => ({ rows: [A, B, [...outRow]], tones });
    let x = 0, y = 0;
    for (const ch of a) { t.op(); x = x * 2 + Number(ch); }
    t.step({ title: `a is ${x}`, line: 4, array: [], board: board(Object.fromEntries(A.map((c, k) => [`0,${k}`, c === "" ? null : "active"]).filter(([, v]) => v))), vars: { x },
      message: `Read a left to right, doubling and adding each digit: "${a}" is ${x}. (In a real language this number overflows once a is longer than about 63 digits.)` });
    for (const ch of b) { t.op(); y = y * 2 + Number(ch); }
    t.step({ title: `b is ${y}`, line: 6, array: [], board: board(Object.fromEntries(B.map((c, k) => [`1,${k}`, c === "" ? null : "active"]).filter(([, v]) => v))), vars: { x, y },
      message: `The same for b: "${b}" is ${y}.` });
    let s = x + y;
    t.op();
    t.step({ title: `Sum ${s}`, line: 7, array: [], board: board(), vars: { x, y, s },
      message: `${x} + ${y} = ${s}. Now write ${s} in binary, last digit first: each digit is the remainder after dividing by 2.` });
    if (s === 0) {
      outRow[W - 1] = "0";
      t.step({ title: "Answer 0", line: 9, array: [], board: board({ [`2,${W - 1}`]: "found" }), vars: { answer: "0" }, done: "found", message: "Both are zero: return \"0\"." });
      return;
    }
    let out = "", col = W - 1, asked = 0;
    while (s > 0) {
      t.op();
      const d = s % 2, s0 = s;
      let ask: Ask = {};
      if (asked < 2 && out) { asked++; const opts = asked % 2 ? ["0", "1"] : ["1", "0"]; ask = { ask: { q: `s is ${s0}. What's the next digit (s mod 2)?`, options: opts, answer: opts.indexOf(String(d)) } }; }
      out = d + out; outRow[col] = String(d);
      s = Math.floor(s / 2);
      t.step({ ...ask, title: `${s0} mod 2 = ${d}`, line: 12, array: [], board: board({ [`2,${col}`]: "found" }), vars: { s: s0, out },
        message: `${s0} is ${d ? "odd" : "even"}, so the digit is ${d}. Halve: floor(${s0} / 2) = ${s}.` });
      col--;
    }
    t.step({ title: `Answer ${out}`, line: 14, array: [], board: board(Object.fromEntries(outRow.map((c, k) => [`2,${k}`, c === "" ? null : "settled"]).filter(([, v]) => v))), vars: { answer: out }, done: "found",
      message: `"${a}" + "${b}" = "${out}". O(n + m) steps, but only while the numbers fit in a machine word: long inputs break it.` });
  },
};

const columns: Approach<Input> = {
  id: "columns",
  name: "Column addition with a carry",
  code: `function addBinary(a, b)
    i ← length(a) - 1, j ← length(b) - 1
    carry ← 0, out ← ""
    while i ≥ 0 or j ≥ 0 or carry > 0
        total ← carry
        if i ≥ 0
            total += a[i], i -= 1
        if j ≥ 0
            total += b[j], j -= 1
        out ← (total mod 2) + out
        carry ← floor(total / 2)
    return out
`,
  run({ a, b }, t) {
    const { W, A, B } = layout(a, b);
    const carryRow = Array(W).fill(""), outRow = Array(W).fill("");
    const board = (tones: Record<string, Tone> = {}) => ({ rows: [[...carryRow], A, B, [...outRow]], tones });
    let i = a.length - 1, j = b.length - 1, carry = 0, out = "", col = W - 1, asked = 0;
    t.step({ title: "Line up", line: 3, array: [], board: board(), vars: { carry },
      message: "Add like on paper: line the numbers up on the right, add one column at a time, and carry when a column reaches 2. Top row: carries; bottom row: the sum." });
    while (i >= 0 || j >= 0 || carry > 0) {
      t.op();
      const da = i >= 0 ? Number(a[i]) : null, db = j >= 0 ? Number(b[j]) : null;
      const total = carry + (da ?? 0) + (db ?? 0);
      const d = total % 2, c2 = Math.floor(total / 2);
      let ask: Ask = {};
      if (asked < 3 && col < W - 1) { asked++; const right = `${d}, carry ${c2}`; const wrong = total === 2 ? "1, carry 0" : total === 3 ? "1, carry 0" : total === 1 ? "0, carry 1" : "1, carry 0"; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `This column adds ${[carry ? `carry ${carry}` : "", da !== null ? `${da}` : "", db !== null ? `${db}` : ""].filter(Boolean).join(" + ")} = ${total}. Digit and carry?`, options: opts, answer: opts.indexOf(right) } }; }
      const parts = [carry ? `carry ${carry}` : "", da !== null ? `${da}` : "", db !== null ? `${db}` : ""].filter(Boolean);
      if (i >= 0) i--;
      if (j >= 0) j--;
      out = d + out; outRow[col] = String(d);
      if (c2 && col > 0) carryRow[col - 1] = "1";
      carry = c2;
      const hl: Record<string, Tone> = { [`3,${col}`]: "found", ...(da !== null ? { [`1,${col}`]: "compare" as Tone } : {}), ...(db !== null ? { [`2,${col}`]: "compare" as Tone } : {}), ...(carryRow[col] ? { [`0,${col}`]: "compare" as Tone } : {}), ...(c2 && col > 0 ? { [`0,${col - 1}`]: "active" as Tone } : {}) };
      t.step({ ...ask, title: `Column ${W - 1 - col}: ${total}`, key: true, line: 11, array: [], board: board(hl), vars: { total, carry, out },
        message: `${parts.join(" + ")} = ${total}${da === null && db === null ? " (both numbers have run out; only the carry is left)" : da === null || db === null ? ` (${da === null ? "a" : "b"} has run out)` : ""}. Write ${d}${c2 ? ", carry 1 to the next column" : ", no carry"}.` });
      col--;
    }
    t.step({ title: `Answer ${out}`, line: 12, array: [], board: board(Object.fromEntries(outRow.map((c, k) => [`3,${k}`, c === "" ? null : "settled"]).filter(([, v]) => v))), vars: { answer: out }, done: "found",
      message: `"${a}" + "${b}" = "${out}". One step per column: O(max(n, m)), and nothing can overflow.` });
  },
};

export const approaches = { convert, columns };

