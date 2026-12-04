import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 10 };
export const fields: InputField[] = [{ key: "n", label: "n", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 15) return { error: "Use n from 1 to 15." };
  return { input: raw };
}

const heap: Approach<Input> = {
  id: "heap", name: "A min-heap of numbers still to come",
  code: `function nthUglyNumber(n)
    heap ← min-heap holding 1
    seen ← {1}
    repeat n times
        x ← pop heap
        for each f in 2, 3, 5
            if x × f not in seen
                push x × f; add it to seen
    return x
`,
  run({ n }, t) {
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val < b.val, () => t.op()); H.push({ id: "u1", val: 1 });
    const seen = new Set([1]), out: number[] = []; let x = 1, asked = 0;
    const view = (tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones: tn }];
    if (t.record) t.step({ line: 2, array: [], trees: view(), vars: {}, message: "Numbers whose only prime factors are 2, 3 and 5 are each 2, 3 or 5 times a smaller one. So start from 1, and each time you take the smallest number waiting, add its multiples by 2, 3 and 5 to a min-heap (once each)." });
    for (let k = 0; k < n; k++) {
      x = H.pop()!.val; out.push(x);
      const added: number[] = [];
      for (const f of [2, 3, 5]) { t.op(); if (!seen.has(x * f)) { seen.add(x * f); H.push({ id: `u${x * f}`, val: x * f }); added.push(x * f); } }
      const ask = t.record && asked < 1 && k > 2 ? (asked++, { ask: { q: `${x} is the ${k + 1}th. Which of its multiples join the heap?`, options: [added.join(", ") || "none", [x * 2, x * 3, x * 5].join(", "), String(x + 1)].filter((v, i, a) => a.indexOf(v) === i), answer: 0 } }) : {};
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 8, array: out, tones: { [k]: "found" }, trees: view(Object.fromEntries(added.map((v) => [`u${v}`, "found" as Tone]))), vars: { [`#${k + 1}`]: x }, message: `Pop ${x}, number ${k + 1}. ${added.length ? `Add ${added.join(", ")}` : "Its multiples are already waiting"}${added.length < 3 ? `${added.length ? "; " : " ("}${[x * 2, x * 3, x * 5].filter((v) => !added.includes(v)).join(", ")} ${added.length ? "were already there" : "all seen)"}` : ""}.` });
    }
    if (t.record) t.step({ line: 9, array: out, tones: { [n - 1]: "found" }, trees: view(), vars: { answer: x }, done: "found", message: `The ${n}th is ${x}. n pops and up to 3n pushes: O(n log n).` });
  },
};

const pointers: Approach<Input> = {
  id: "pointers", name: "Three pointers, merging three lists",
  code: `function nthUglyNumber(n)
    ugly ← [1]
    i2, i3, i5 ← 0, 0, 0
    while length(ugly) < n
        a ← ugly[i2] × 2
        b ← ugly[i3] × 3
        c ← ugly[i5] × 5
        next ← min(a, b, c)
        ugly.push(next)
        if next = a then i2 ← i2 + 1
        if next = b then i3 ← i3 + 1
        if next = c then i5 ← i5 + 1
    return ugly[n − 1]
`,
  run({ n }, t) {
    const ugly = [1]; let i2 = 0, i3 = 0, i5 = 0, asked = 0;
    if (t.record) t.step({ line: 3, array: [...ugly], pointers: { i2, i3, i5 }, vars: {}, message: "The answer list is itself made of three sorted lists merged: the list times 2, times 3 and times 5. Keep a pointer into the list for each, and repeatedly take the smallest of the three candidates. That's a k-way merge with k = 3, so no heap is needed." });
    while (ugly.length < n) {
      t.op();
      const a = ugly[i2] * 2, b = ugly[i3] * 3, c = ugly[i5] * 5, nx = Math.min(a, b, c);
      const ask = t.record && asked < 1 && ugly.length > 2 ? (asked++, { ask: { q: `The candidates are ${a} (×2), ${b} (×3) and ${c} (×5). What comes next?`, options: [...new Set([String(nx), String(Math.max(a, b, c)), String(a + 1)])], answer: 0 } }) : {};
      ugly.push(nx);
      const moved: string[] = []; if (nx === a) { i2++; moved.push("×2"); } if (nx === b) { i3++; moved.push("×3"); } if (nx === c) { i5++; moved.push("×5"); }
      if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), line: 9, array: [...ugly], pointers: { i2, i3, i5 }, tones: { [ugly.length - 1]: "found" }, vars: { candidates: `${a}, ${b}, ${c}` }, message: `Candidates ${a}, ${b}, ${c}: the smallest is ${nx}. Move the ${moved.join(" and ")} pointer${moved.length === 1 ? "" : "s"}${moved.length > 1 ? ", so the repeat isn't added twice" : ""}.` });
    }
    if (t.record) t.step({ line: 13, array: [...ugly], tones: { [n - 1]: "found" }, vars: { answer: ugly[n - 1] }, done: "found", message: `The ${n}th is ${ugly[n - 1]}. One step per number: O(n).` });
  },
};

export const approaches = { heap, pointers };
export const growth = measureGrowth(
  [{ approach: heap, slot: 1 }, { approach: pointers, slot: 3 }],
  (n) => ({ n }),
  [16, 32, 64, 128, 256, 512],
);
