import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { num: string };
export const example: Input = { num: "385274" };
export const fields: InputField[] = [{ key: "num", label: "num", kind: "text", max: 10 }];

export function prepare(raw: Input): Prepared<Input> {
  if (!/^[1-9][0-9]*$/.test(raw.num)) return { error: "Type a positive whole number without leading zeros." };
  if (raw.num.length > 10) return { error: "Use at most 10 digits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const parityTones = (d: number[]): Record<number, Tone> => Object.fromEntries(d.map((x, i) => [i, (x % 2 ? "side-b" : "side-a") as Tone]));

const select: Approach<Input> = {
  id: "select",
  name: "Swap in the best digit, position by position",
  code: `function largestInteger(num)
    d ← digits of num
    for i ← 0 to length(d) - 1
        best ← i
        for j ← i + 1 to length(d) - 1
            if same parity and d[j] > d[best]
                best ← j
        swap d[i] and d[best]
    return d as a number
`,
  run({ num }, t) {
    const d = [...num].map(Number), n = d.length;
    t.step({ title: "Start", line: 2, array: [...d], tones: parityTones(d), vars: {}, message: "Odd digits can swap with odd digits, even with even (tinted differently). For each position from the left, bring in the largest later digit of the same parity." });
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) { t.op(); if (d[j] % 2 === d[i] % 2 && d[j] > d[best]) best = j; }
      const was = d[i];
      [d[i], d[best]] = [d[best], d[i]];
      t.step({ title: `Position ${i}`, line: 8, array: [...d], tones: { ...parityTones(d), [i]: "found", ...(best !== i ? { [best]: "compare" } : {}) }, ...(best !== i ? { move: { from: best, to: i } } : {}), vars: { i }, message: best === i ? `${was} is already the largest ${was % 2 ? "odd" : "even"} digit from here on.` : `The largest ${was % 2 ? "odd" : "even"} digit after it is ${d[i]} at ${best}: swap it with ${was}.` });
    }
    t.step({ title: "Answer", line: 9, array: [...d], vars: { answer: Number(d.join("")) }, done: "found", message: `${d.join("")}. Each position scans the rest: O(d²) for d digits.` });
  },
};

const heaps: Approach<Input> = {
  id: "heaps",
  name: "Two max-heaps, one per parity",
  code: `function largestInteger(num)
    d ← digits of num
    odds ← max-heap of the odd digits
    evens ← max-heap of the even digits
    for i ← 0 to length(d) - 1
        if d[i] is odd
            d[i] ← odds.popMax()
        else
            d[i] ← evens.popMax()
    return d as a number
`,
  run({ num }, t) {
    const d = [...num].map(Number), out = [...d];
    type I = { id: string; val: number };
    const O = new Heap<I>((a, b) => a.val > b.val, () => t.op()), E = new Heap<I>((a, b) => a.val > b.val, () => t.op());
    d.forEach((x, i) => (x % 2 ? O : E).push({ id: `d${i}`, val: x }));
    let asked = 0;
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(O.items), tones, label: "odd digits" }, { ...heapTree(E.items), tones, label: "even digits" }];
    t.step({ title: "Heaps", line: 4, array: [...d], tones: parityTones(d), trees: view(), vars: {}, message: "Each position keeps its parity, but within a parity the digits can be rearranged freely. So give each position the largest remaining digit of its parity." });
    for (let i = 0; i < d.length; i++) {
      const H = d[i] % 2 ? O : E;
      const top = H.peek()!;
      let ask: Ask = {};
      if (asked < 3) { asked++; const other = d.find((x) => x % 2 !== d[i] % 2); const opts = [String(top.val), ...(other !== undefined && other !== top.val ? [String(other)] : [])]; if (opts.length > 1) { const o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Position ${i} holds ${d[i]} (${d[i] % 2 ? "odd" : "even"}). Which digit goes here?`, options: o2, answer: o2.indexOf(opts[0]) } }; } }
      H.pop();
      out[i] = top.val;
      t.step({ ...ask, title: `Position ${i}`, line: d[i] % 2 ? 7 : 9, array: [...out], tones: { ...Object.fromEntries(out.slice(0, i).map((_, j) => [j, "settled" as Tone])), [i]: "found" }, trees: view(), vars: { i }, message: `${d[i]} is ${d[i] % 2 ? "odd" : "even"}: pop the largest ${d[i] % 2 ? "odd" : "even"} digit left, ${top.val}.` });
    }
    t.step({ title: "Answer", line: 10, array: [...out], vars: { answer: Number(out.join("")) }, done: "found", message: `${out.join("")}. Each digit is pushed and popped once: O(d log d).` });
  },
};

export const approaches = { select, heaps };

export const growth = measureGrowth(
  [{ approach: select, slot: 1 }, { approach: heaps, slot: 2 }],
  (n) => ({ num: Array.from({ length: n }, (_, i) => String(((i * 7) % 9) + 1)).join("") }),
  [8, 16, 32, 64],
);
