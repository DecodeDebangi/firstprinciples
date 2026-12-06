import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Each list as comma-separated words. */
export type Input = { list1: string; list2: string };

export const example: Input = { list1: "tea, juice, soda, milk", list2: "milk, cola, tea, soda" };

export const fields: InputField[] = [
  { key: "list1", label: "list1 (words, comma-separated)", kind: "raw" },
  { key: "list2", label: "list2 (words, comma-separated)", kind: "raw" },
];

const words = (s: string) => s.split(",").map((w) => w.trim()).filter(Boolean);

export function prepare(raw: Input): Prepared<Input> {
  const a = words(raw.list1), b = words(raw.list2);
  if (!a.length || !b.length) return { error: "Give at least one word in each list." };
  if (a.length > 7 || b.length > 7) return { error: "Use at most 7 words per list." };
  if (new Set(a).size !== a.length || new Set(b).size !== b.length) return { error: "Words within one list must be different." };
  if (!a.some((w) => b.includes(w))) return { error: "The lists need at least one word in common." };
  return { input: { list1: a.join(", "), list2: b.join(", ") } };
}

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Compare every pair",
  code: `function findRestaurant(list1, list2)
    best ← infinity
    result ← empty list
    for i ← 0 to length(list1) - 1
        for j ← 0 to length(list2) - 1
            if list1[i] = list2[j]
                if i + j < best
                    best ← i + j
                    result ← [list1[i]]
                else if i + j = best
                    result.push(list1[i])
    return result
`,
  run({ list1, list2 }, t) {
    const a = words(list1), b = words(list2);
    let best = Infinity, result: string[] = [];
    t.step({ title: "Start", line: 3, array: a, labels: a.map((_, i) => `i = ${i}`), grid: { title: "list2", rows: [b], colLabels: b.map((_, j) => j), dense: true }, vars: { best: "∞" },
      message: "Find the words in both lists with the smallest index sum i + j. Compare every word of list1 with every word of list2." });
    for (let i = 0; i < a.length; i++) {
      const j = b.indexOf(a[i]);
      t.op(b.length);
      let what: string;
      if (j < 0) what = `"${a[i]}" isn't in list2 (checked all ${b.length} words).`;
      else if (i + j < best) { best = i + j; result = [a[i]]; what = `"${a[i]}" is at ${i} and ${j}: sum ${i + j}, the best so far.`; }
      else if (i + j === best) { result.push(a[i]); what = `"${a[i]}" is at ${i} and ${j}: sum ${i + j} ties the best, so keep both.`; }
      else what = `"${a[i]}" is at ${i} and ${j}: sum ${i + j}, worse than ${best}.`;
      t.step({ title: `Word ${i}`, line: j < 0 ? 6 : 8, array: a, labels: a.map((_, k) => `i = ${k}`), pointers: { i }, tones: { [i]: j < 0 ? "miss" : "found" },
        grid: { title: "list2", rows: [b], colLabels: b.map((_, k) => k), dense: true, tones: j >= 0 ? { [`0,${j}`]: "found" } : Object.fromEntries(b.map((_, k) => [`0,${k}`, "compare" as Tone])) }, vars: { best: best === Infinity ? "∞" : best, result: result.join(", ") }, message: what });
    }
    t.step({ title: "Answer", line: 12, array: a, labels: a.map((_, k) => `i = ${k}`), grid: { title: "list2", rows: [b], dense: true }, vars: { answer: JSON.stringify([...result].sort()) }, done: "found", message: `${JSON.stringify(result)}. Every word of list1 was compared with all of list2: O(n · m).` });
  },
};

const withMap: Approach<Input> = {
  id: "map",
  name: "Map list1's words to their index",
  code: `function findRestaurant(list1, list2)
    where ← empty map  // word → index in list1
    for each index i, word w in list1
        where[w] ← i
    best ← infinity
    result ← empty list
    for each index j, word w in list2
        if w in where
            s ← where[w] + j
            if s < best
                best ← s
                result ← [w]
            else if s = best
                result.push(w)
    return result
`,
  run({ list1, list2 }, t) {
    const a = words(list1), b = words(list2);
    const where = new Map<string, number>();
    a.forEach((w, i) => { t.op(); where.set(w, i); });
    const map = (hl?: string) => ({ map: { title: "where (list1)", entries: [...where].map(([w, i]) => [w, String(i)] as [string, string]), highlight: hl } });
    let best = Infinity, result: string[] = [], asked = 0;
    t.step({ title: "Map", line: 4, array: b, labels: b.map((_, j) => `j = ${j}`), ...map(), vars: { best: "∞" }, message: "Record each word of list1 with its index. Then one pass over list2 finds every common word and its sum in O(1) each." });
    b.forEach((w, j) => {
      t.op();
      const i = where.get(w);
      let what: string, line: number;
      const before = best;
      if (i === undefined) { what = `"${w}" isn't in list1.`; line = 8; }
      else if (i + j < best) { best = i + j; result = [w]; what = `"${w}": ${i} + ${j} = ${i + j}, a new best. result = [${w}].`; line = 12; }
      else if (i + j === best) { result.push(w); what = `"${w}": ${i} + ${j} = ${i + j} ties the best. Add it.`; line = 14; }
      else { what = `"${w}": ${i} + ${j} = ${i + j}, more than ${best}.`; line = 10; }
      const ask = i !== undefined && asked < 3 ? (asked++, { ask: { q: `"${w}" is at ${i} in list1 and ${j} in list2; the best sum so far is ${before === Infinity ? "∞" : before}. What happens?`, options: ["New best: replace the result", "Tie: add it to the result", "Worse: skip it"], answer: i + j < before ? 0 : i + j === before ? 1 : 2 } }) : {};
      t.step({ ...ask, title: `Word ${j}`, line, array: b, labels: b.map((_, k) => `j = ${k}`), pointers: { j }, tones: { [j]: i === undefined ? "miss" : "found" }, ...map(i === undefined ? undefined : w), vars: { best: best === Infinity ? "∞" : best, result: result.join(", ") }, message: what });
    });
    t.step({ title: "Answer", line: 15, array: b, labels: b.map((_, k) => `j = ${k}`), ...map(), vars: { answer: JSON.stringify([...result].sort()) }, done: "found", message: `${JSON.stringify(result)}, in O(n + m).` });
  },
};

export const approaches = { pairs, map: withMap };

const gen = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(", ");
export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: withMap, slot: 2 }],
  (n) => ({ list1: gen(n), list2: gen(n).split(", ").reverse().join(", ") }),
  [8, 16, 32, 64, 128],
);
