import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { heights: number[] };

export const example: Input = { heights: [3, 1, 4, 1, 5, 2, 4] };

export const fields: InputField[] = [{ key: "heights", label: "heights (1 to 100)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.heights.length) return { error: "Give at least one height." };
  if (raw.heights.some((h) => !Number.isInteger(h) || h < 1 || h > 100)) return { error: "Heights are whole numbers from 1 to 100." };
  if (raw.heights.length > 12) return { error: "Use at most 12 heights." };
  return { input: raw };
}

const compare = (h: number[], expected: number[], t: Parameters<Approach<Input>["run"]>[1], line: number, last: number) => {
  let count = 0;
  const tones: Record<number, Tone> = {};
  h.forEach((x, i) => {
    t.op();
    const bad = x !== expected[i];
    if (bad) count++;
    tones[i] = bad ? "miss" : "settled";
  });
  t.step({ title: "Compare", line, array: [...h], labels: expected.map((e) => `want ${e}`), tones, vars: { count },
    message: `Line the actual order up against the sorted order. ${count} position${count === 1 ? "" : "s"} differ (red).` });
  t.step({ title: "Answer", line: last, array: [...h], labels: expected.map((e) => `want ${e}`), tones, vars: { answer: count }, done: "found", message: `${count} ${count === 1 ? "person is" : "people are"} out of place.` });
};

const sortCopy: Approach<Input> = {
  id: "sort",
  name: "Sort a copy, then compare",
  code: `function heightChecker(heights)
    expected ← copy(heights)
    sort expected
    count ← 0
    for i ← 0 to length(heights) - 1
        if heights[i] ≠ expected[i]
            count += 1
    return count
`,
  run({ heights }, t) {
    const n = heights.length;
    const expected = [...heights].sort((a, b) => a - b);
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    t.step({ title: "Sort copy", line: 3, array: [...heights], labels: expected.map((e) => `want ${e}`), vars: {}, message: `The people should stand in non-decreasing order. Sort a copy to get that order: [${expected.join(", ")}]. A comparison sort costs O(n log n).` });
    compare(heights, expected, t, 6, 8);
  },
};

const counting: Approach<Input> = {
  id: "count",
  name: "Counting sort over heights 1 to 100",
  code: `function heightChecker(heights)
    freq ← array of 101, all 0
    for each h in heights
        freq[h] += 1
    count ← 0
    want ← 1  // smallest height not used up
    for each h in heights
        while freq[want] = 0
            want += 1
        if h ≠ want
            count += 1
        freq[want] -= 1
    return count
`,
  run({ heights }, t) {
    const freq = Array(101).fill(0);
    for (const h of heights) { t.op(); freq[h]++; }
    const used = () => freq.map((c, h) => [String(h), String(c)] as [string, string]).filter(([, c], h) => c !== "0" || heights.includes(h));
    t.step({ title: "Count", line: 4, array: [...heights], map: { title: "freq (height → left)", entries: used() }, vars: {},
      message: "Heights only go from 1 to 100, so count how many people have each height. Reading the counts from 1 upwards gives the sorted order without comparing anyone." });
    let count = 0, want = 1, asked = 0;
    const tones: Record<number, Tone> = {};
    heights.forEach((h, i) => {
      while (freq[want] === 0) { t.op(); want++; }
      t.op();
      const bad = h !== want;
      const ask = asked < 3 ? (asked++, { ask: { q: `Position ${i}: the sorted order wants ${want}, and the person is ${h}. Out of place?`, options: ["Yes", "No"], answer: bad ? 0 : 1 } }) : {};
      if (bad) count++;
      tones[i] = bad ? "miss" : "settled";
      t.step({ ...ask, title: `Spot ${i}`, line: bad ? 11 : 12, array: [...heights], pointers: { i }, tones: { ...tones, [i]: bad ? "miss" : "found" }, map: { title: "freq (height → left)", entries: used(), highlight: String(want) }, vars: { want, count },
        message: `The smallest height still unused is ${want}, so position ${i} should hold ${want}. It holds ${h}: ${bad ? `out of place, count = ${count}` : "fine"}. Use up one ${want}.` });
      freq[want]--;
    });
    t.step({ title: "Answer", line: 13, array: [...heights], tones, vars: { answer: count }, done: "found", message: `${count} out of place, in O(n + 100) with no comparison sort.` });
  },
};

export const approaches = { sort: sortCopy, count: counting };

export const growth = measureGrowth(
  [{ approach: sortCopy, slot: 1 }, { approach: counting, slot: 2 }],
  (n) => ({ heights: Array.from({ length: n }, (_, i) => 1 + ((i * 37) % 100)) }),
  [100, 400, 1600, 6400],
);
