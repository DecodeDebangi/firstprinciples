import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [2, 7, 2, 5, 7, 2, 7, 1] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 12) return { error: "Use at most 12 numbers." };
  return { input: raw };
}

const sorted = (a: number[]) => JSON.stringify([...a].sort((p, q) => p - q));

const counting: Approach<Input> = {
  id: "map",
  name: "Count every value",
  code: `function majorityElement(nums)
    count ← empty map
    for each x in nums
        count[x] ← (count[x] or 0) + 1
    result ← empty list
    for each (x, c) in count
        if c > length(nums) / 3
            result.push(x)
    return result
`,
  run({ nums }, t) {
    const n = nums.length, count = new Map<number, number>();
    const map = (hl?: number) => ({ map: { title: "count", entries: [...count].map(([x, c]) => [String(x), String(c)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) } });
    t.step({ title: "Start", line: 2, array: [...nums], ...map(), vars: { "n / 3": +(n / 3).toFixed(2) }, message: `Count each value, then keep the ones seen more than n / 3 = ${(n / 3).toFixed(2)} times.` });
    nums.forEach((x, i) => {
      t.op();
      count.set(x, (count.get(x) ?? 0) + 1);
      t.step({ title: `Count ${x}`, line: 4, array: [...nums], pointers: { i }, tones: { [i]: "found" }, ...map(x), vars: { [`count[${x}]`]: count.get(x)! }, message: `${x} has now been seen ${count.get(x)} time${count.get(x) === 1 ? "" : "s"}.` });
    });
    const result = [...count].filter(([, c]) => c > n / 3).map(([x]) => x);
    t.op(count.size);
    t.step({ title: "Answer", line: 9, array: [...nums], tones: Object.fromEntries(nums.map((x, k) => [k, (result.includes(x) ? "settled" : "discard") as Tone])), ...map(), vars: { answer: sorted(result) }, done: "found",
      message: `Values seen more than ${(n / 3).toFixed(2)} times: [${result.join(", ")}]. O(n) time, but the map can hold O(n) values.` });
  },
};

const voting: Approach<Input> = {
  id: "vote",
  name: "Vote with two candidates",
  code: `function majorityElement(nums)
    c1, c2, n1, n2 ← none, none, 0, 0
    for each x in nums
        if x = c1
            n1 += 1
        else if x = c2
            n2 += 1
        else if n1 = 0
            c1, n1 ← x, 1
        else if n2 = 0
            c2, n2 ← x, 1
        else
            n1 -= 1; n2 -= 1  // cancel a triple
    result ← empty list
    for each c in [c1, c2] that isn't none
        if (copies of c in nums) > length(nums) / 3
            result.push(c)
    return result
`,
  run({ nums }, t) {
    const n = nums.length;
    let c1: number | null = null, c2: number | null = null, n1 = 0, n2 = 0, asked = 0;
    const show = (c: number | null) => (c === null ? "none" : c);
    t.step({ title: "Start", line: 2, array: [...nums], vars: { c1: "none", n1, c2: "none", n2 },
      message: "At most two values can appear more than n / 3 times. Keep two candidates with vote counts. A number unlike both cancels one vote from each: three different numbers knock each other out, and a value with more than n / 3 copies can't be knocked out completely." });
    nums.forEach((x, i) => {
      t.op();
      const [a0, b0, p0, q0] = [c1, c2, n1, n2];
      let what: string, line: number, pick: number;
      if (x === c1) { n1++; what = `${x} is candidate 1: its votes go up to ${n1}.`; line = 5; pick = 0; }
      else if (x === c2) { n2++; what = `${x} is candidate 2: its votes go up to ${n2}.`; line = 7; pick = 0; }
      else if (n1 === 0) { c1 = x; n1 = 1; what = `Candidate 1 has no votes, so ${x} takes that place with 1 vote.`; line = 9; pick = 1; }
      else if (n2 === 0) { c2 = x; n2 = 1; what = `Candidate 2 has no votes, so ${x} takes that place with 1 vote.`; line = 11; pick = 1; }
      else { n1--; n2--; what = `${x} differs from both candidates: ${x}, ${c1} and ${c2} cancel out. Votes drop to ${n1} and ${n2}.`; line = 13; pick = 2; }
      const ask = asked < 4 ? (asked++, { ask: { q: `Candidates ${show(a0)} (${p0} votes) and ${show(b0)} (${q0} votes). Next is ${x}. What happens?`, options: ["A vote for a candidate", "It takes an empty candidate's place", "It cancels one vote from each"], answer: pick } }) : {};
      t.step({ ...ask, title: `Vote ${x}`, line, array: [...nums], pointers: { i }, tones: { [i]: pick === 2 ? "miss" : "found" }, vars: { c1: show(c1), n1, c2: show(c2), n2 }, message: what });
    });
    const result: number[] = [];
    for (const c of [c1, c2]) {
      if (c === null) continue;
      t.op(n);
      const k = nums.filter((v) => v === c).length;
      if (k > n / 3) result.push(c);
      t.step({ title: `Check ${c}`, line: 16, array: [...nums], tones: Object.fromEntries(nums.map((v, j) => [j, (v === c ? "found" : "discard") as Tone])), vars: { candidate: c, copies: k },
        message: `Candidates are only possibilities, so count ${c}: ${k} copies, ${k > n / 3 ? "more" : "not more"} than ${(n / 3).toFixed(2)}.${k > n / 3 ? " Keep it." : ""}` });
    }
    t.step({ title: "Answer", line: 18, array: [...nums], vars: { answer: sorted(result) }, done: "found", message: `[${result.join(", ")}], in O(n) time with four variables.` });
  },
};

export const approaches = { map: counting, vote: voting };

export const growth = measureGrowth(
  [{ approach: counting, slot: 1 }, { approach: voting, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 3 === 0 ? 1 : i)) }),
  [16, 64, 256, 1024],
);
