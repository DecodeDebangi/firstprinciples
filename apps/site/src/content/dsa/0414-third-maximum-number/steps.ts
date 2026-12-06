import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [4, 9, 4, 2, 7, 9] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 12) return { error: "Use at most 12 numbers." };
  return { input: raw };
}

const sortDown: Approach<Input> = {
  id: "sort",
  name: "Sort descending, count distinct",
  code: `function thirdMax(nums)
    sort nums from largest to smallest
    distinct ← 1
    for i ← 1 to length(nums) - 1
        if nums[i] ≠ nums[i - 1]
            distinct += 1
            if distinct = 3
                return nums[i]
    return nums[0]  // fewer than 3 distinct
`,
  run({ nums }, t) {
    const a = [...nums].sort((p, q) => q - p), n = a.length;
    t.op(Math.ceil(n * Math.log2(Math.max(2, n))));
    let distinct = 1;
    t.step({ title: "Sort", line: 3, array: [...a], tones: { 0: "found" }, labels: a.map((_, k) => (k === 0 ? "1st" : "")), vars: { distinct }, message: `Sorted from largest: [${a.join(", ")}]. ${a[0]} is the largest. Walk down, counting only new values.` });
    const tones: Record<number, Tone> = { 0: "settled" };
    for (let i = 1; i < n; i++) {
      t.op();
      const fresh = a[i] !== a[i - 1];
      if (fresh) distinct++;
      tones[i] = fresh ? "settled" : "discard";
      t.step({ title: fresh ? `New ${a[i]}` : `Repeat ${a[i]}`, line: fresh ? 6 : 5, array: [...a], pointers: { i }, tones: { ...tones, [i]: fresh ? "found" : "miss" }, vars: { distinct },
        message: fresh ? `${a[i]} is a new value: distinct value number ${distinct}.` : `${a[i]} repeats the value before it, so it doesn't count.` });
      if (distinct === 3) { t.step({ title: "Answer", line: 8, array: [...a], tones: { ...tones, [i]: "found" }, vars: { answer: a[i] }, done: "found", message: `The third distinct maximum is ${a[i]}. The sort cost O(n log n).` }); return; }
    }
    t.step({ title: "Answer", line: 9, array: [...a], tones: { ...tones, 0: "found" }, vars: { answer: a[0] }, done: "found", message: `Only ${distinct} distinct value${distinct === 1 ? "" : "s"}, so return the maximum, ${a[0]}.` });
  },
};

const threeSlots: Approach<Input> = {
  id: "slots",
  name: "One pass, three slots",
  code: `function thirdMax(nums)
    first, second, third ← none, none, none
    for each x in nums
        if x = first or x = second or x = third
            skip x  // already counted
        else if first is none or x > first
            first, second, third ← x, first, second
        else if second is none or x > second
            second, third ← x, second
        else if third is none or x > third
            third ← x
    return third if third is not none, else first
`,
  run({ nums }, t) {
    let f: number | null = null, s: number | null = null, th: number | null = null;
    const show = (v: number | null) => (v === null ? "none" : v);
    t.step({ title: "Start", line: 2, array: [...nums], vars: { first: "none", second: "none", third: "none" }, message: "Keep the three largest different values seen so far, like a podium. Each new number either repeats a podium value, or takes a place and pushes the others down." });
    let asked = 0;
    nums.forEach((x, i) => {
      t.op(3);
      const [f0, s0, t0] = [f, s, th];
      let what: string, line: number, place: number;
      if (x === f || x === s || x === th) { what = `${x} is already on the podium: skip it.`; line = 5; place = 3; }
      else if (f === null || x > f) { [f, s, th] = [x, f, s]; what = `${x} beats first place: everyone moves down.`; line = 7; place = 0; }
      else if (s === null || x > s) { [s, th] = [x, s]; what = `${x} takes second place.`; line = 9; place = 1; }
      else if (th === null || x > th) { th = x; what = `${x} takes third place.`; line = 11; place = 2; }
      else { what = `${x} is smaller than all three: ignore it.`; line = 10; place = 4; }
      const ask = asked < 4 ? (asked++, { ask: { q: `Podium is ${show(f0)}, ${show(s0)}, ${show(t0)}. Where does ${x} go?`, options: ["First", "Second", "Third", "Nowhere (repeat or too small)"], answer: place >= 3 ? 3 : place } }) : {};
      t.step({ ...ask, title: `See ${x}`, line, array: [...nums], pointers: { i }, tones: { [i]: place >= 3 ? "discard" : "found" }, vars: { first: show(f), second: show(s), third: show(th) }, message: what });
    });
    const ans = th === null ? f! : th;
    t.step({ title: "Answer", line: 12, array: [...nums], vars: { answer: ans }, done: "found", message: th === null ? `Fewer than three different values, so return the maximum, ${f}.` : `Third place is ${th}. One pass, three variables: O(n), O(1).` });
  },
};

export const approaches = { sort: sortDown, slots: threeSlots };

export const growth = measureGrowth(
  [{ approach: sortDown, slot: 1 }, { approach: threeSlots, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i % 2) }),
  [16, 64, 256, 1024, 4096],
);
