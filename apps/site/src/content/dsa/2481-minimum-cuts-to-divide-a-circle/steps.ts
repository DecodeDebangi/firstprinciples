import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 6 };

export const fields: InputField[] = [{ key: "n", label: "n (slices)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 12) return { error: "Pick n from 1 to 12 so every count fits on screen." };
  return { input: raw };
}

/** Can k cuts make n equal slices? Diameters give 2k slices; radii from the centre give k (for k ≥ 2). */
const works = (k: number, n: number) => (k === 0 ? n === 1 : 2 * k === n || (k >= 2 && k === n));

const tryEach: Approach<Input> = {
  id: "try",
  name: "Try 0, 1, 2, ... cuts",
  code: `function numberOfCuts(n)
    for k ← 0 to n
        if k = 0 and n = 1
            return 0  // the whole circle
        if 2 × k = n  // k diameters
            return k
        if k ≥ 2 and k = n  // k radii
            return k
`,
  run({ n }, t) {
    const ks = Array.from({ length: n + 1 }, (_, k) => k);
    t.step({ title: "Start", line: 2, array: ks, labels: ks.map(() => "cuts"), vars: { n },
      message: "A cut is a straight line through the centre: either all the way across (a diameter) or from the centre to the edge (a radius). k diameters at equal angles make 2k slices; k radii make k slices. Try k = 0, 1, 2, ... until one works." });
    for (let k = 0; k <= n; k++) {
      t.op();
      const ok = works(k, n);
      const why = k === 0 ? (n === 1 ? "No cut leaves one slice: the whole circle." : "No cut leaves 1 slice, not " + n + ".")
        : ok && 2 * k === n ? `${k} diameter${k > 1 ? "s" : ""} make ${2 * k} slices. That's ${n}.`
        : ok ? `${k} radii make ${k} equal slices. That's ${n}.`
        : `${k} diameter${k > 1 ? "s" : ""} make ${2 * k} slices${k >= 2 ? ` and ${k} radii make ${k}` : ", and one radius doesn't split anything"}; neither is ${n}.`;
      const tones: Record<number, Tone> = Object.fromEntries(Array.from({ length: k }, (_, j) => [j, "discard" as Tone]));
      t.step({ title: `${k} cut${k === 1 ? "" : "s"}`, line: k === 0 ? 3 : 2 * k === n ? 5 : 7, array: ks, labels: ks.map(() => "cuts"), pointers: { k }, tones: { ...tones, [k]: ok ? "found" : "miss" }, vars: { k },
        message: why });
      if (ok) { t.step({ title: "Answer", line: k === 0 ? 4 : 2 * k === n ? 6 : 8, array: ks, labels: ks.map(() => "cuts"), tones: { ...tones, [k]: "found" }, vars: { answer: k }, done: "found", message: `${k} cut${k === 1 ? "" : "s"}. Trying counts one by one takes up to n checks.` }); return; }
    }
  },
};

const rule: Approach<Input> = {
  id: "rule",
  name: "Even, odd or one",
  code: `function numberOfCuts(n)
    if n = 1
        return 0
    if n is even
        return n / 2  // diameters
    return n  // odd: radii only
`,
  run({ n }, t) {
    t.op();
    t.step({ title: "Start", line: 2, array: [n], labels: ["n"], vars: { n },
      message: "A diameter makes two slices at once, so diameters are the cheapest cuts, but they always make an even number of slices. An odd number of slices needs one radius per slice." });
    const ans = n === 1 ? 0 : n % 2 === 0 ? n / 2 : n;
    const options = ["0", String(Math.floor(n / 2)), String(n)].filter((o, k, a) => a.indexOf(o) === k);
    const ask = { q: `n = ${n}. How many cuts?`, options, answer: options.indexOf(String(ans)) };
    if (n === 1) { t.step({ ask, title: "One slice", line: 3, array: [n], labels: ["n"], tones: { 0: "found" }, vars: { answer: 0 }, done: "found", message: "One slice is the whole circle: 0 cuts." }); return; }
    if (n % 2 === 0) { t.step({ ask, title: "Even", line: 5, array: [n], labels: ["n"], tones: { 0: "found" }, vars: { answer: n / 2 }, done: "found", message: `${n} is even: ${n / 2} diameters at equal angles make ${n} slices.` }); return; }
    t.step({ ask, title: "Odd", line: 6, array: [n], labels: ["n"], tones: { 0: "found" }, vars: { answer: n }, done: "found", message: `${n} is odd, so diameters can't do it (they make an even count). ${n} radii, one per slice: ${n} cuts.` });
  },
};

export const approaches = { try: tryEach, rule };

export const growth = measureGrowth(
  [{ approach: tryEach, slot: 1 }, { approach: rule, slot: 2 }],
  (n) => ({ n: 2 * n + 1 }),
  [4, 8, 16, 32, 64],
);
