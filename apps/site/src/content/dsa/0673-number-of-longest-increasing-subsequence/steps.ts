import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };
export const example: Input = { nums: [1, 4, 2, 5, 3, 6] };
export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const a = raw.nums;
  if (a.length < 1 || a.length > 8) return { error: "Use 1 to 8 numbers." };
  if (a.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return { error: "Use whole numbers from -99 to 99." };
  return { input: { nums: a } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const every: Approach<Input> = {
  id: "every",
  name: "Every subsequence",
  code: `function findNumberOfLIS(a)
    best, count ← 0, 0
    for each subsequence sub of a
        if sub is increasing
            if length(sub) > best
                best, count ← length(sub), 1
            else if length(sub) = best
                count += 1
    return count
`,
  run({ nums: a }, t) {
    const n = a.length;
    let best = 0, count = 0, tried = 0;
    t.step({ title: "Start", line: 2, array: a, vars: { best, count },
      message: `Try all 2^${n} = ${2 ** n} ways to keep or drop each number. Keep the increasing ones, and track the longest length seen and how many reach it.` });
    for (let mask = 1; mask < 1 << n; mask++) {
      tried++;
      const idx = Array.from({ length: n }, (_, k) => k).filter((k) => mask & (1 << k));
      let inc = true;
      for (let k = 1; k < idx.length; k++) { t.op(); if (a[idx[k - 1]] >= a[idx[k]]) { inc = false; break; } }
      if (!inc || idx.length < best) continue;
      const tones: Record<number, Tone> = Object.fromEntries(idx.map((k) => [k, "found" as Tone]));
      const sub = idx.map((k) => a[k]).join(", ");
      if (idx.length > best) {
        best = idx.length; count = 1;
        t.step({ title: `New best ${best}`, line: 6, array: a, tones, vars: { best, count, tried }, message: `${sub} is increasing and has ${best} numbers, longer than anything before: best = ${best}, count = 1.` });
      } else {
        count++;
        t.step({ title: `Another ${best}`, line: 8, key: true, array: a, tones, vars: { best, count, tried }, message: `${sub} also has ${best} numbers: count = ${count}.` });
      }
    }
    t.step({ title: `Answer ${count}`, line: 9, array: a, vars: { answer: count, tried }, done: "found",
      message: `${count} increasing subsequence${count === 1 ? "" : "s"} of the longest length, ${best}. All ${tried} non-empty subsequences were checked, each in up to n steps: O(2ⁿ · n).` });
  },
};

const counts: Approach<Input> = {
  id: "counts",
  name: "Length and count",
  code: `function findNumberOfLIS(a)
    len ← array of n, all 1
    cnt ← array of n, all 1
    for i ← 0 to n - 1
        for j ← 0 to i - 1
            if a[j] < a[i]
                if len[j] + 1 > len[i]
                    len[i] ← len[j] + 1
                    cnt[i] ← cnt[j]
                else if len[j] + 1 = len[i]
                    cnt[i] += cnt[j]
    best ← max of len
    return sum of cnt[i] where len[i] = best
`,
  run({ nums: a }, t) {
    const n = a.length, len = Array(n).fill(1), cnt = Array(n).fill(1);
    const panel = (i: number, j: number | null) => ({ title: "len (top), cnt (bottom)", rows: [len.map((v, k) => (k <= i ? v : "")), cnt.map((v, k) => (k <= i ? v : ""))], colLabels: a.map((_, k) => k), dense: true,
      tones: { [`0,${i}`]: "found" as Tone, [`1,${i}`]: "found" as Tone, ...(j !== null ? { [`0,${j}`]: "compare" as Tone, [`1,${j}`]: "compare" as Tone } : {}) } });
    let asked = 0;
    t.step({ title: "Start", line: 3, array: a, vars: {}, grid: panel(-1, null),
      message: "For each index i, keep len[i], the longest increasing subsequence that ends at a[i], and cnt[i], how many of that length end there. A number alone is length 1, one way." });
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        t.op();
        if (a[j] >= a[i]) continue;
        const [l0, c0] = [len[i], cnt[i]];
        let ask: Ask = {}, msg: string, line: number;
        if (len[j] + 1 > len[i]) {
          len[i] = len[j] + 1; cnt[i] = cnt[j]; line = 9;
          msg = `${a[j]} < ${a[i]}: adding ${a[i]} after the length-${len[j]} runs ending at ${a[j]} gives length ${len[i]}, longer than ${l0}. Start over: len = ${len[i]}, cnt = ${cnt[j]}.`;
        } else if (len[j] + 1 === len[i]) {
          cnt[i] += cnt[j]; line = 11;
          if (asked < 2) { asked++; ask = { ask: { q: `Runs of length ${l0} already end at ${a[i]} (${c0} of them). ${a[j]} < ${a[i]}, and ${cnt[j]} run${cnt[j] === 1 ? "" : "s"} of length ${len[j]} end at ${a[j]}. New cnt[${i}]?`, ...pick(`${cnt[i]}`, `${Math.max(c0, cnt[j])}`, asked) } }; }
          msg = `${a[j]} < ${a[i]}: the ${cnt[j]} run${cnt[j] === 1 ? "" : "s"} ending at ${a[j]} also ${cnt[j] === 1 ? "makes" : "make"} length ${len[i]} here. cnt = ${c0} + ${cnt[j]} = ${cnt[i]}.`;
        } else {
          line = 10;
          msg = `${a[j]} < ${a[i]}, but runs through ${a[j]} only reach length ${len[j] + 1}, shorter than ${len[i]}: no change.`;
        }
        t.step({ ...ask, title: `${a[j]} → ${a[i]}`, line, array: a, pointers: { j, i }, tones: { [i]: "found", [j]: "compare" }, grid: panel(i, j), vars: { i, j }, message: msg });
      }
    }
    const best = Math.max(...len), ans = cnt.reduce((s, c, k) => s + (len[k] === best ? c : 0), 0);
    const ends = len.flatMap((l, k) => (l === best ? [k] : []));
    t.step({ title: `Answer ${ans}`, line: 13, key: true, array: a, tones: Object.fromEntries(ends.map((k) => [k, "found" as Tone])), grid: { ...panel(n - 1, null), tones: Object.fromEntries(ends.flatMap((k) => [[`0,${k}`, "found" as Tone], [`1,${k}`, "found" as Tone]])) }, vars: { best, answer: ans }, done: "found",
      message: `The longest length is ${best}, ending at ${ends.map((k) => a[k]).join(" and ")}. Add their counts: ${ends.map((k) => cnt[k]).join(" + ")} = ${ans}. Every pair (j, i) once: O(n²) time, O(n) space.` });
  },
};

export const approaches = { every, counts };

/** Pairs like 2, 1, 4, 3, …: many increasing subsequences tie. */
export const growth = measureGrowth(
  [{ approach: every, slot: 1 }, { approach: counts, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, k) => (k % 2 ? k - 1 : k + 1)) }),
  [2, 4, 6, 8, 10, 12],
);
