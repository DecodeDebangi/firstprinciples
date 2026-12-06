import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { fruits: number[] };
export const example: Input = { fruits: [1, 2, 1, 3, 3, 2, 2, 3, 1] };
export const fields: InputField[] = [{ key: "fruits", label: "fruits (type of each tree)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.fruits.length) return { error: "Give at least one tree." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Walk from every tree",
  code: `function totalFruit(fruits)
    best ← 0
    for i ← 0 to n - 1
        types ← empty set
        for j ← i to n - 1
            types.add(fruits[j])
            if size of types > 2
                break
            best ← max(best, j - i + 1)
    return best
`,
  run({ fruits }, t) {
    const n = fruits.length;
    let best = 0, bi = 0, bj = 0;
    t.step({ title: "Start", line: 2, array: [...fruits], vars: { best }, message: "Two baskets, one fruit type each. Start at every tree and walk right until a third type turns up." });
    for (let i = 0; i < n; i++) {
      const types = new Set<number>();
      let j = i;
      for (; j < n; j++) { t.op(); types.add(fruits[j]); if (types.size > 2) break; }
      const len = j - i;
      if (len > best) { best = len; bi = i; bj = j - 1; }
      t.step({ title: `From ${i}`, line: j < n ? 8 : 9, array: [...fruits], range: [i, j - 1], tones: { ...span(i, j - 1, "compare"), ...(j < n ? { [j]: "miss" } : {}) }, pointers: { i }, vars: { i, best },
        message: `${j < n ? `Tree ${j} (type ${fruits[j]}) would be a third type, so stop.` : "Reached the end."} ${len} fruit${len > 1 ? "s" : ""} from tree ${i}${len === best ? ", the best so far" : ""}.` });
    }
    t.step({ title: "Answer", line: 10, array: [...fruits], range: [bi, bj], tones: span(bi, bj, "found"), vars: { answer: best }, done: "found", message: `${best} fruits. Each start re-walks the same trees: O(n²).` });
  },
};

const sliding: Approach<Input> = {
  id: "window",
  name: "Window with at most two types",
  code: `function totalFruit(fruits)
    count ← empty map, left ← 0, best ← 0
    for right ← 0 to n - 1
        count[fruits[right]] += 1
        while count has more than 2 types
            count[fruits[left]] -= 1
            if count[fruits[left]] = 0
                remove fruits[left] from count
            left += 1
        best ← max(best, right - left + 1)
    return best
`,
  run({ fruits }, t) {
    const n = fruits.length, count = new Map<number, number>();
    let left = 0, best = 0, bi = 0, bj = 0, asked = 0;
    const map = (hl?: number) => ({ title: "count (type → fruits in window)", entries: [...count].map(([k, v]) => [String(k), String(v)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 2, array: [...fruits], map: map(), vars: { left, best }, message: "Keep a window of trees holding at most two types. Grow it on the right; when a third type enters, shrink from the left until one type is gone." });
    for (let right = 0; right < n; right++) {
      t.op();
      const f = fruits[right];
      const third = !count.has(f) && count.size === 2;
      let ask: Ask = {};
      if (asked < 3 && right > 0) { asked++; ask = { ask: { q: `Window types {${[...count.keys()].join(", ")}}. Tree ${right} is type ${f}. Shrink?`, options: ["Yes: a third type", "No: still two or fewer"], answer: third ? 0 : 1 } }; }
      count.set(f, (count.get(f) ?? 0) + 1);
      if (third) {
        const from = left;
        while (count.size > 2) { t.op(); const g = fruits[left]; count.set(g, count.get(g)! - 1); if (!count.get(g)) count.delete(g); left++; }
        t.step({ ...ask, title: `Add ${f}, shrink`, line: 9, array: [...fruits], range: [left, right], tones: { ...span(from, left - 1, "discard"), [right]: "active" }, pointers: { left, right }, map: map(f), vars: { left, right, best },
          message: `Type ${f} is a third type. Drop trees ${from} to ${left - 1} until only types {${[...count.keys()].join(", ")}} remain.` });
        ask = {};
      }
      const len = right - left + 1;
      if (len > best) { best = len; bi = left; bj = right; }
      t.step({ ...ask, title: `Tree ${right}`, line: 10, array: [...fruits], range: [left, right], tones: { [right]: "compare" }, pointers: { left, right }, map: map(f), vars: { left, right, best }, badge: { at: right, text: `length ${len}` },
        message: `Window ${left}..${right} holds ${len} fruit${len > 1 ? "s" : ""} of ${count.size} type${count.size > 1 ? "s" : ""}${len === best ? ": the best so far" : ""}.` });
    }
    t.step({ title: "Answer", line: 11, array: [...fruits], range: [bi, bj], tones: span(bi, bj, "found"), map: map(), vars: { answer: best }, done: "found", message: `${best} fruits. Each tree enters and leaves the window once: O(n).` });
  },
};

export const approaches = { brute, window: sliding };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sliding, slot: 2 }],
  (n) => ({ fruits: Array.from({ length: n }, (_, i) => i % 2) }),
  [8, 16, 32, 64],
);
