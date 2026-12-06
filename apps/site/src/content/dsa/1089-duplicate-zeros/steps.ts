import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { arr: number[] };

export const example: Input = { arr: [3, 0, 4, 0, 5, 6, 7] };

export const fields: InputField[] = [{ key: "arr", label: "arr", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.arr.length) return { error: "Give at least one number." };
  if (raw.arr.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  return { input: raw };
}

const shift: Approach<Input> = {
  id: "shift",
  name: "Shift right at every zero",
  code: `function duplicateZeros(arr)
    i ← 0
    while i < n
        if arr[i] = 0
            for k ← n - 1 down to i + 1
                arr[k] ← arr[k - 1]
            i += 2  // skip the copy
        else
            i += 1
    return arr
`,
  run({ arr: input }, t) {
    const a = [...input], n = a.length;
    let i = 0;
    t.step({ title: "Start", line: 2, array: [...a], pointers: { i }, vars: { i }, message: "Walk the list. At each 0, shift everything after it one place right (the last number falls off) so the 0 appears twice." });
    while (i < n) {
      t.op();
      if (a[i] === 0) {
        const lost = a[n - 1];
        for (let k = n - 1; k > i; k--) { t.op(); a[k] = a[k - 1]; }
        const tones: Record<number, Tone> = {};
        for (let k = i + 1; k < n; k++) tones[k] = "compare";
        tones[i] = "found";
        t.step({ title: `Zero at ${i}`, line: 6, array: [...a], pointers: { i }, tones, range: [i, n - 1], vars: { i, shifted: n - 1 - i },
          message: i + 1 < n ? `arr[${i}] is 0: shift the ${n - 1 - i} number${n - 1 - i === 1 ? "" : "s"} after it right by one (${lost} falls off the end), so arr[${i + 1}] is 0 too. Skip past both zeros.` : `arr[${i}] is 0, but it's the last slot: its copy would fall off the end.` });
        i += 2;
      } else {
        t.step({ title: `Keep ${a[i]}`, line: 9, array: [...a], pointers: { i }, tones: { [i]: "settled" }, vars: { i }, message: `${a[i]} isn't 0: move on.` });
        i++;
      }
    }
    t.step({ title: "Answer", line: 10, array: [...a], vars: { answer: JSON.stringify(a) }, done: "found", message: `[${a.join(", ")}]. Every zero can shift the whole rest of the list: O(n²) in the worst case.` });
  },
};

const fromBack: Approach<Input> = {
  id: "back",
  name: "Count zeros, then write from the back",
  code: `function duplicateZeros(arr)
    zeros ← number of 0s in arr
    i ← n - 1
    j ← n - 1 + zeros  // where arr[i] would land
    while i ≥ 0
        if j < n
            arr[j] ← arr[i]
        if arr[i] = 0
            j -= 1
            if j < n
                arr[j] ← 0
        i -= 1
        j -= 1
    return arr
`,
  run({ arr: input }, t) {
    const a = [...input], n = a.length;
    const zeros = a.filter((x) => x === 0).length;
    t.op(n);
    let i = n - 1, j = n - 1 + zeros, asked = 0;
    const written: Record<number, Tone> = {};
    t.step({ title: "Count", line: 4, array: [...a], pointers: { i }, vars: { zeros, i, j }, tones: Object.fromEntries(a.map((x, k) => [k, (x === 0 ? "compare" : "settled") as Tone]).filter(([, tn]) => tn === "compare")),
      message: `There are ${zeros} zeros, so with every zero doubled the list would be ${n + zeros} long. arr[i] would land at j = ${j}. Walk backwards; only spots below ${n} get written.` });
    while (i >= 0) {
      t.op();
      const v = a[i], from = i, j0 = j;
      const ask = asked < 3 && j0 < n + 1 ? (asked++, { ask: { q: `arr[${i}] = ${v} would land at position ${j0}. Is it written?`, options: [`Yes, ${j0} is inside the list`, `No, ${j0} is past the end`], answer: j0 < n ? 0 : 1 } }) : {};
      const marks: string[] = [];
      if (j < n) { a[j] = v; written[j] = "settled"; marks.push(`arr[${j}] = ${v}`); }
      if (v === 0) { j--; if (j < n) { a[j] = 0; written[j] = "settled"; marks.push(`arr[${j}] = 0`); } }
      const hit = Object.fromEntries(marks.map((m) => [Number(m.slice(4, m.indexOf("]"))), "found" as Tone]));
      t.step({ ...ask, title: `Place ${v}`, line: v === 0 ? 11 : 7, array: [...a], pointers: { i: from, ...(j0 < n ? { j: j0 } : {}) }, tones: { ...written, ...hit }, vars: { i: from, j: j0 },
        message: marks.length ? `${v === 0 ? `0 counts twice: ` : ""}${marks.join(", then ")}.` : `${v}${v === 0 ? " and its copy" : ""} would land past the end (position ${j0}${v === 0 ? ` and ${j0 - 1}` : ""}): it's dropped.` });
      i--; j--;
    }
    t.step({ title: "Answer", line: 14, array: [...a], tones: written, vars: { answer: JSON.stringify(a) }, done: "found", message: `[${a.join(", ")}]. Writing from the back never overwrites a number that hasn't been read yet: O(n), no extra list.` });
  },
};

export const approaches = { shift, back: fromBack };

export const growth = measureGrowth(
  [{ approach: shift, slot: 1 }, { approach: fromBack, slot: 2 }],
  (n) => ({ arr: Array.from({ length: n }, (_, i) => (i % 3 ? i : 0)) }),
  [8, 16, 32, 64, 128],
);
