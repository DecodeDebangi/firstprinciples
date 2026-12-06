import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s1: string; s2: string };

export const example: Input = { s1: "red fox jumps high", s2: "red dog jumps far" };

export const fields: InputField[] = [
  { key: "s1", label: "s1 (words split by spaces)", kind: "raw" },
  { key: "s2", label: "s2 (words split by spaces)", kind: "raw" },
];

const split = (s: string) => s.trim().split(/\s+/).filter(Boolean);

export function prepare(raw: Input): Prepared<Input> {
  const a = split(raw.s1), b = split(raw.s2);
  if (!a.length || !b.length) return { error: "Each sentence needs at least one word." };
  if ([...a, ...b].some((w) => !/^[a-z]+$/.test(w))) return { error: "Use lowercase letters and spaces only." };
  if (a.length + b.length > 12) return { error: "Use at most 12 words in all." };
  return { input: { s1: a.join(" "), s2: b.join(" ") } };
}

const countAll: Approach<Input> = {
  id: "recount",
  name: "Recount each word",
  code: `function uncommonFromSentences(s1, s2)
    words ← words of s1, then words of s2
    result ← empty list
    for each w in words
        times ← 0
        for each v in words
            if v = w
                times += 1
        if times = 1
            result.push(w)
    return result
`,
  run({ s1, s2 }, t) {
    const words = [...split(s1), ...split(s2)];
    const labels = words.map((_, i) => (i < split(s1).length ? "s1" : "s2"));
    const result: string[] = [];
    t.step({ title: "Start", line: 3, array: words, labels, vars: {}, message: "A word is uncommon if it appears exactly once across both sentences together. So join the words into one list, and for each word count how often it appears." });
    const tones: Record<number, Tone> = {};
    words.forEach((w, i) => {
      t.op(words.length);
      const times = words.filter((v) => v === w).length;
      if (times === 1) result.push(w);
      tones[i] = times === 1 ? "settled" : "discard";
      t.step({ title: `Count ${w}`, line: times === 1 ? 10 : 9, array: words, labels, pointers: { i }, tones: { ...tones, ...Object.fromEntries(words.map((v, k) => [k, v === w ? (times === 1 ? "found" : "miss") : tones[k] ?? "compare"] as [number, Tone])) }, vars: { times },
        message: `"${w}" appears ${times} time${times === 1 ? "" : "s"} in the ${words.length} words${times === 1 ? ": uncommon." : "."} That took a full pass.` });
    });
    t.step({ title: "Answer", line: 11, array: words, labels, tones, vars: { answer: JSON.stringify([...result].sort()) }, done: "found", message: `[${result.join(", ")}]. Every word recounted the whole list: O(w²).` });
  },
};

const countMap: Approach<Input> = {
  id: "map",
  name: "Count once in a map",
  code: `function uncommonFromSentences(s1, s2)
    count ← empty map
    for each w in words of s1, then words of s2
        count[w] ← (count[w] or 0) + 1
    result ← empty list
    for each (w, times) in count
        if times = 1
            result.push(w)
    return result
`,
  run({ s1, s2 }, t) {
    const words = [...split(s1), ...split(s2)];
    const labels = words.map((_, i) => (i < split(s1).length ? "s1" : "s2"));
    const count = new Map<string, number>();
    const map = (hl?: string) => ({ map: { title: "count", entries: [...count].map(([w, c]) => [w, String(c)] as [string, string]), highlight: hl } });
    t.step({ title: "Start", line: 2, array: words, labels, ...map(), vars: {}, message: "Count every word in one pass over both sentences, then keep the words whose count is 1." });
    let asked = 0;
    words.forEach((w, i) => {
      t.op();
      const before = count.get(w) ?? 0;
      const ask = before > 0 && asked < 2 ? (asked++, { ask: { q: `"${w}" already has count ${before}. Can it still be uncommon?`, options: ["No: it appears more than once", "Yes, if the other sentence lacks it"], answer: 0 } }) : {};
      count.set(w, before + 1);
      t.step({ ...ask, title: `Add ${w}`, line: 4, array: words, labels, pointers: { i }, tones: { [i]: before ? "miss" : "found" }, ...map(w), vars: { word: w },
        message: before ? `"${w}" again: its count is now ${before + 1}.` : `"${w}" for the first time: count 1.` });
    });
    const result = [...count].filter(([, c]) => c === 1).map(([w]) => w);
    t.op(count.size);
    t.step({ title: "Keep 1s", line: 8, array: words, labels, tones: Object.fromEntries(words.map((w, k) => [k, (count.get(w) === 1 ? "settled" : "discard") as Tone])), ...map(), vars: { kept: result.length },
      message: `Keep the words with count 1: ${result.join(", ") || "none"}.` });
    t.step({ title: "Answer", line: 9, array: words, labels, ...map(), vars: { answer: JSON.stringify([...result].sort()) }, done: "found", message: `[${result.join(", ")}], in O(w) with one map.` });
  },
};

export const approaches = { recount: countAll, map: countMap };

const gen = (n: number) => Array.from({ length: n }, (_, i) => `w${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(" ").replace(/\d/g, "");
export const growth = measureGrowth(
  [{ approach: countAll, slot: 1 }, { approach: countMap, slot: 2 }],
  (n) => ({ s1: gen(n), s2: gen(n) }),
  [4, 8, 16, 32, 64],
);
