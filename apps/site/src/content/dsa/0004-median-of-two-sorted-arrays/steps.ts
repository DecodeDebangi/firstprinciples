import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { a: number[]; b: number[] };
export const example: Input = { a: [2, 9, 12, 14], b: [1, 3, 4, 5, 6, 20] };
export const fields: InputField[] = [
  { key: "a", label: "a (sorted)", kind: "numbers" },
  { key: "b", label: "b (sorted)", kind: "numbers" },
];

const sorted = (v: number[]) => v.every((x, i) => i === 0 || v[i - 1] <= x);
export function prepare(raw: Input): Prepared<Input> {
  if (!raw.a.length || !raw.b.length) return { error: "Give at least one number in each array." };
  if (raw.a.length > 8 || raw.b.length > 8) return { error: "Use at most 8 numbers per array so both fit." };
  if (!sorted(raw.a) || !sorted(raw.b)) return { error: "Each array must be sorted, smallest first." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const fmt = (x: number) => (x === Infinity ? "+∞" : x === -Infinity ? "-∞" : String(x));

/** Two rows, a and b, each led by its name; tone keys use the array index (shifted past the name cell). */
function rows2(a: number[], b: number[], ta: Record<number, Tone>, tb: Record<number, Tone>) {
  const W = Math.max(a.length, b.length) + 1;
  const pad = (name: string, v: number[]) => [name, ...v.map(String), ...Array(W - 1 - v.length).fill("")];
  const tones: Record<string, Tone> = {};
  for (const [k, tn] of Object.entries(ta)) tones[`0,${+k + 1}`] = tn;
  for (const [k, tn] of Object.entries(tb)) tones[`1,${+k + 1}`] = tn;
  return { rows: [pad("a", a), pad("b", b)], tones };
}

const walk: Approach<Input> = {
  id: "merge",
  name: "Merge up to the middle",
  code: `function findMedian(a, b)
    i ← 0, j ← 0, prev ← 0, cur ← 0
    repeat floor((m + n) / 2) + 1 times
        prev ← cur
        if j = n or (i < m and a[i] ≤ b[j])
            cur ← a[i], i += 1
        else
            cur ← b[j], j += 1
    if m + n is odd
        return cur
    return (prev + cur) / 2
`,
  run({ a, b }, t) {
    const m = a.length, n = b.length, k = Math.floor((m + n) / 2) + 1;
    let i = 0, j = 0, prev = 0, cur = 0, asked = 0;
    const taken: string[] = [];
    const tones = () => {
      const ta: Record<number, Tone> = {}, tb: Record<number, Tone> = {};
      for (let x = 0; x < i; x++) ta[x] = "visited";
      for (let x = 0; x < j; x++) tb[x] = "visited";
      return { ta, tb };
    };
    t.step({ title: "Start", line: 2, array: [], board: rows2(a, b, {}, {}), vars: { i, j }, message: `${m + n} numbers in all, so the median sits at position ${k} of the merged order${(m + n) % 2 ? "" : ` (averaged with position ${k - 1})`}. Merge from the front, but stop there.` });
    for (let s = 0; s < k; s++) {
      t.op();
      prev = cur;
      const fromA = j === n || (i < m && a[i] <= b[j]);
      let ask: Ask = {};
      if (asked < 2 && i < m && j < n) { asked++; ask = { ask: { q: `Which comes next in sorted order: a's ${a[i]} or b's ${b[j]}?`, options: [`a's ${a[i]}`, `b's ${b[j]}`], answer: fromA ? 0 : 1 } }; }
      const { ta, tb } = tones();
      if (fromA) { cur = a[i]; ta[i] = "found"; if (j < n) tb[j] = "compare"; i++; } else { cur = b[j]; tb[j] = "found"; if (i < m) ta[i] = "compare"; j++; }
      taken.push(String(cur));
      t.step({ ...ask, title: `Take ${cur}`, line: fromA ? 6 : 8, array: [], board: rows2(a, b, ta, tb), vars: { i, j, prev, cur, merged: taken.join(" ") },
        message: `${fromA ? (j < n ? `${cur} ≤ ${b[j]}` : "b is used up") : (i < m ? `${cur} < ${a[i]}` : "a is used up")}, so take ${cur} from ${fromA ? "a" : "b"}. That's number ${s + 1} of ${k}.` });
    }
    const ans = (m + n) % 2 ? cur : (prev + cur) / 2;
    const { ta, tb } = tones();
    t.step({ title: "Answer", line: (m + n) % 2 ? 10 : 11, array: [], board: rows2(a, b, ta, tb), vars: { answer: ans }, done: "found", message: (m + n) % 2 ? `Odd total: the median is the middle number, ${ans}. About half of both arrays was read: O(m + n).` : `Even total: average the two middle numbers, (${prev} + ${cur}) / 2 = ${ans}. O(m + n) work.` });
  },
};

const partition: Approach<Input> = {
  id: "binary",
  name: "Binary search the split",
  code: `function findMedian(a, b)  // a is the shorter
    half ← floor((m + n + 1) / 2)
    lo ← 0, hi ← m
    while lo ≤ hi
        i ← floor((lo + hi) / 2), j ← half - i
        aL ← a[i - 1], aR ← a[i]  // ±∞ past ends
        bL ← b[j - 1], bR ← b[j]
        if aL > bR
            hi ← i - 1
        else if bL > aR
            lo ← i + 1
        else
            if m + n is odd
                return max(aL, bL)
            return (max(aL, bL) + min(aR, bR)) / 2
`,
  run(input, t) {
    const swap = input.a.length > input.b.length;
    const a = swap ? input.b : input.a, b = swap ? input.a : input.b;
    const m = a.length, n = b.length, half = Math.floor((m + n + 1) / 2);
    let lo = 0, hi = m, asked = 0;
    t.step({ title: "Start", line: 3, array: [], board: rows2(a, b, {}, {}), vars: { half, lo, hi }, message: `${swap ? "a is longer, so swap the names first. " : ""}Cut both arrays so the left parts hold ${half} numbers together. If every left number is ≤ every right number, the median sits at the cut. Binary search where to cut a; b's cut follows.` });
    while (lo <= hi) {
      t.op();
      const i = Math.floor((lo + hi) / 2), j = half - i;
      const aL = i > 0 ? a[i - 1] : -Infinity, aR = i < m ? a[i] : Infinity;
      const bL = j > 0 ? b[j - 1] : -Infinity, bR = j < n ? b[j] : Infinity;
      const verdict = aL > bR ? 0 : bL > aR ? 1 : 2;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Cut a after ${i}, b after ${j}: aL ${fmt(aL)}, aR ${fmt(aR)}, bL ${fmt(bL)}, bR ${fmt(bR)}. Next?`, options: ["Cut a further left", "Cut a further right", "This cut is right"], answer: verdict } }; }
      const ta: Record<number, Tone> = {}, tb: Record<number, Tone> = {};
      for (let x = 0; x < m; x++) ta[x] = x < i ? "side-a" : "side-b";
      for (let x = 0; x < n; x++) tb[x] = x < j ? "side-a" : "side-b";
      if (i > 0) ta[i - 1] = verdict === 0 ? "miss" : "compare";
      if (j < n) tb[j] = verdict === 0 ? "miss" : "compare";
      if (j > 0) tb[j - 1] = verdict === 1 ? "miss" : verdict === 2 ? "compare" : tb[j - 1];
      if (i < m) ta[i] = verdict === 1 ? "miss" : verdict === 2 ? "compare" : ta[i];
      const vars = { lo, hi, i, j, aL: fmt(aL), aR: fmt(aR), bL: fmt(bL), bR: fmt(bR) };
      if (verdict === 0) {
        t.step({ ...ask, title: `Try i = ${i}`, line: 9, array: [], board: rows2(a, b, ta, tb), vars, message: `aL ${aL} > bR ${fmt(bR)}: a gave the left side too many big numbers. Cut a further left: hi = ${i - 1}.` });
        hi = i - 1;
      } else if (verdict === 1) {
        t.step({ ...ask, title: `Try i = ${i}`, line: 11, array: [], board: rows2(a, b, ta, tb), vars, message: `bL ${bL} > aR ${fmt(aR)}: b gave the left side too many big numbers. Take more from a: lo = ${i + 1}.` });
        lo = i + 1;
      } else {
        const ans = (m + n) % 2 ? Math.max(aL, bL) : (Math.max(aL, bL) + Math.min(aR, bR)) / 2;
        t.step({ ...ask, title: `Try i = ${i}`, line: (m + n) % 2 ? 14 : 15, array: [], board: rows2(a, b, ta, tb), vars: { ...vars, answer: ans }, key: true,
          message: `aL ${fmt(aL)} ≤ bR ${fmt(bR)} and bL ${fmt(bL)} ≤ aR ${fmt(aR)}: the cut is right. ${(m + n) % 2 ? `Odd total: the biggest left number, ${ans}.` : `Average the biggest left (${Math.max(aL, bL)}) and smallest right (${Math.min(aR, bR)}): ${ans}.`}` });
        t.step({ title: "Answer", line: (m + n) % 2 ? 14 : 15, array: [], board: rows2(a, b, ta, tb), vars: { answer: ans }, done: "found", message: `The median is ${ans}. Each try halves the range of cuts in the shorter array: O(log min(m, n)).` });
        return;
      }
    }
  },
};

export const approaches = { merge: walk, binary: partition };

export const growth = measureGrowth(
  [{ approach: walk, slot: 1 }, { approach: partition, slot: 2 }],
  (n) => ({ a: Array.from({ length: n / 2 }, (_, i) => 2 * i), b: Array.from({ length: n / 2 }, (_, i) => 2 * i + 1) }),
  [8, 16, 32, 64],
);
