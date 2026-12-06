import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[] };

export const example: Input = { arr: [1, 3, 5, 4, 2] };

export const fields: InputField[] = [{ key: "arr", label: "arr", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.arr.length === 0) return { error: "Give at least one number." };
  return { input: raw };
}

const everyPeak: Approach<Input> = {
  id: "peaks",
  name: "Try every peak",
  code: `function validMountainArray(arr)
    n ← length(arr)
    for p ← 1 to n - 2
        ok ← true
        for i ← 1 to p
            if arr[i - 1] ≥ arr[i]
                ok ← false
        for i ← p + 1 to n - 1
            if arr[i - 1] ≤ arr[i]
                ok ← false
        if ok
            return true
    return false
`,
  run({ arr }, t) {
    const n = arr.length;
    t.step({ title: "Start", line: 2, array: [...arr], vars: { n }, message: "A mountain climbs strictly to one peak, then falls strictly. Try each inner index as the peak and check both sides." });
    for (let p = 1; p <= n - 2; p++) {
      let up = true, down = true, badAt = -1;
      for (let i = 1; i <= p; i++) { t.op(); if (arr[i - 1] >= arr[i]) { if (up) badAt = i; up = false; } }
      for (let i = p + 1; i < n; i++) { t.op(); if (arr[i - 1] <= arr[i]) { if (up && down) badAt = i; down = false; } }
      const tones: Record<number, Tone> = {};
      for (let i = 0; i < n; i++) tones[i] = i < p ? "side-a" : i > p ? "side-b" : "active";
      if (badAt >= 0) { tones[badAt - 1] = "miss"; tones[badAt] = "miss"; }
      const ok = up && down;
      t.step({ title: `Peak ${p}`, line: ok ? 12 : badAt <= p ? 6 : 9, array: [...arr], pointers: { p }, tones, vars: { p, ok },
        message: ok ? `With the peak at index ${p}, the left side climbs and the right side falls. It's a mountain.`
          : badAt <= p ? `Peak at ${p}: ${arr[badAt - 1]} then ${arr[badAt]} doesn't climb, so not this peak.` : `Peak at ${p}: ${arr[badAt - 1]} then ${arr[badAt]} doesn't fall, so not this peak.` });
      if (ok) { t.step({ title: "Answer", line: 12, array: [...arr], tones, vars: { answer: true }, done: "found", message: `true. But each peak tried re-checked the whole list: O(n²).` }); return; }
    }
    t.step({ title: "Answer", line: 13, array: [...arr], vars: { answer: false }, done: "notfound", message: n < 3 ? "Fewer than 3 numbers can't climb and fall. false." : "No peak works. false." });
  },
};

const walk: Approach<Input> = {
  id: "walk",
  name: "Walk up, then down",
  code: `function validMountainArray(arr)
    n ← length(arr)
    i ← 0
    while i + 1 < n and arr[i] < arr[i + 1]
        i += 1  // climb
    if i = 0 or i = n - 1
        return false  // no climb, or no fall
    while i + 1 < n and arr[i] > arr[i + 1]
        i += 1  // fall
    return i = n - 1
`,
  run({ arr }, t) {
    const n = arr.length;
    let i = 0;
    const tones = (): Record<number, Tone> => Object.fromEntries(Array.from({ length: i + 1 }, (_, k) => [k, "settled" as Tone]));
    t.step({ title: "Start", line: 3, array: [...arr], pointers: { i }, vars: { i }, message: "Walk uphill as far as the numbers keep rising. Then walk downhill as far as they keep falling. A mountain ends exactly at the last index." });
    while (i + 1 < n) {
      t.op();
      const [a, b] = [arr[i], arr[i + 1]];
      const ask = { q: `Climbing: arr[${i}] = ${a}, arr[${i + 1}] = ${b}. Keep climbing?`, options: ["Yes, it rises", "No, stop climbing here"], answer: a < b ? 0 : 1 };
      if (a < b) { i++; t.step({ ask, title: `Climb to ${i}`, line: 5, array: [...arr], pointers: { i }, tones: { ...tones(), [i]: "found" }, badge: { at: i, text: `${a} < ${b}` }, vars: { i }, message: `${a} < ${b}: still climbing. i moves to ${i}.` }); }
      else { t.step({ ask, title: `Peak ${i}`, line: 6, array: [...arr], pointers: { i }, tones: { ...tones(), [i]: "active", [i + 1]: "compare" }, badge: { at: i + 1, text: `${a} ≥ ${b}` }, vars: { i }, message: `${a} ≥ ${b}: the climb stops. The peak would be index ${i}.` }); break; }
    }
    if (i === 0 || i === n - 1) {
      t.step({ title: "Answer", line: 7, array: [...arr], pointers: { i }, tones: { [i]: "miss" }, vars: { answer: false }, done: "notfound",
        message: i === 0 ? "The climb never started: the first step doesn't rise. false." : "It only climbs and never falls. false." });
      return;
    }
    const peak = i;
    while (i + 1 < n) {
      t.op();
      const [a, b] = [arr[i], arr[i + 1]];
      const ask = { q: `Falling: arr[${i}] = ${a}, arr[${i + 1}] = ${b}. Keep falling?`, options: ["Yes, it falls", "No, stop here"], answer: a > b ? 0 : 1 };
      const base: Record<number, Tone> = Object.fromEntries(Array.from({ length: i + 1 }, (_, k) => [k, (k === peak ? "active" : "settled") as Tone]));
      if (a > b) { i++; t.step({ ask, title: `Fall to ${i}`, line: 9, array: [...arr], pointers: { i }, tones: { ...base, [i]: "found" }, badge: { at: i, text: `${a} > ${b}` }, vars: { i }, message: `${a} > ${b}: still falling. i moves to ${i}.` }); }
      else { t.step({ ask, title: `Stuck at ${i}`, line: 10, array: [...arr], pointers: { i }, tones: { ...base, [i + 1]: "miss" }, badge: { at: i + 1, text: `${a} ≤ ${b}` }, vars: { i }, message: `${a} ≤ ${b}: the fall stops before the end.` }); break; }
    }
    const ok = i === n - 1;
    t.step({ title: "Answer", line: 10, array: [...arr], pointers: { i }, vars: { answer: ok }, done: ok ? "found" : "notfound",
      message: ok ? `The walk reached the last index after one climb and one fall. true, in one pass.` : `The walk stopped at index ${i}, before the end. false.` });
  },
};

export const approaches = { peaks: everyPeak, walk };

/** A slope that keeps climbing: no peak works, so every peak is tried. */
export const growth = measureGrowth(
  [{ approach: everyPeak, slot: 1 }, { approach: walk, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64, 96, 128],
);
