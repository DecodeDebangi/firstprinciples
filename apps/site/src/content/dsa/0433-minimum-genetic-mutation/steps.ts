import { measureGrowth, type Approach, type InputField } from "@firstprinciples/ui";
import { makePrepare, makeRun, splitWords, type Input, type Spec } from "../0127-word-ladder/steps";

export { splitWords };
export type { Input };

export const example: Input = { begin: "AACGTACG", end: "GACTTACC", words: "GACGTACG AACTTACG GACTTACG GACTTACC AACGTACC TACGTACG" };

export const fields: InputField[] = [
  { key: "begin", label: "start gene", kind: "text" },
  { key: "end", label: "end gene", kind: "text" },
  { key: "words", label: "bank", kind: "raw" },
];

const spec: Spec = { alphabet: "ACGT", thing: "gene", unit: "mutations", first: 0, fail: -1, upper: true };

export const prepare = makePrepare(spec, 8);

const compare: Approach<Input> = {
  id: "compare",
  name: "Breadth-first, comparing against every gene in the bank",
  code: `// differ(a, b): how many positions differ
function minMutation(start, end, bank)
    if end not in bank
        return -1
    queue ← queue of [(start, 0)]
    seen ← set of [start]
    while queue not empty
        (g, steps) ← queue.popFront()
        if g = end
            return steps
        for each x in bank
            if x not in seen and differ(g, x) = 1
                seen.add(x)
                queue.push((x, steps + 1))
    return -1
`,
  run: makeRun(spec, false),
};

const letters: Approach<Input> = {
  id: "letters",
  name: "Breadth-first, trying each single mutation",
  code: `function minMutation(start, end, bank)
    dict ← set of bank
    if end not in dict
        return -1
    queue ← queue of [(start, 0)]
    seen ← set of [start]
    while queue not empty
        (g, steps) ← queue.popFront()
        if g = end
            return steps
        for i ← 0 to length(g) - 1
            for each letter c in A, C, G, T
                x ← g with letter i changed to c
                if x in dict and x not in seen
                    seen.add(x)
                    queue.push((x, steps + 1))
    return -1
`,
  run: makeRun(spec, true),
};

export const approaches = { compare, letters };

/** A bank of n genes in a chain, each one mutation from the next. */
const chain = (n: number) => {
  const out = ["AAAAAAAA"];
  const next: Record<string, string> = { A: "C", C: "G", G: "T", T: "A" };
  for (let i = 1; i <= n; i++) { const w = [...out[i - 1]]; const p = i % 8; w[p] = next[w[p]]; out.push(w.join("")); }
  return out;
};
export const growth = measureGrowth(
  [{ approach: compare, slot: 1 }, { approach: letters, slot: 2 }],
  (n) => { const c = chain(n); return { begin: c[0], end: c[n], words: c.slice(1).join(" ") }; },
  [8, 16, 24],
);
