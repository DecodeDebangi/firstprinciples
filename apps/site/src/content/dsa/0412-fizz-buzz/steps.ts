import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 15 };

export const fields: InputField[] = [{ key: "n", label: "n", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 20) return { error: "Pick n from 1 to 20 so the steps stay short." };
  return { input: raw };
}

const word = (k: number) => (k % 15 === 0 ? "FizzBuzz" : k % 3 === 0 ? "Fizz" : k % 5 === 0 ? "Buzz" : String(k));
const toneOf = (w: string): Tone => (w === "FizzBuzz" ? "found" : w === "Fizz" ? "side-a" : w === "Buzz" ? "side-b" : "settled");

const branches: Approach<Input> = {
  id: "branches",
  name: "Check 15, then 3, then 5",
  code: `function fizzBuzz(n)
    out ← empty list
    for k ← 1 to n
        if k mod 15 = 0
            out.push("FizzBuzz")
        else if k mod 3 = 0
            out.push("Fizz")
        else if k mod 5 = 0
            out.push("Buzz")
        else
            out.push(k as text)
    return out
`,
  run({ n }, t) {
    const out: string[] = [];
    t.step({ title: "Start", line: 2, array: [], hideStage: true, grid: { title: "out", rows: [[""]], dense: true }, vars: { n }, message: "Multiples of 3 say Fizz, of 5 say Buzz, of both say FizzBuzz. Check \"both\" first: a multiple of 15 is also a multiple of 3, so the Fizz branch would catch it." });
    let asked = 0;
    for (let k = 1; k <= n; k++) {
      const w = word(k);
      t.op(w === "FizzBuzz" ? 1 : w === "Fizz" ? 2 : 3);
      out.push(w);
      const line = w === "FizzBuzz" ? 5 : w === "Fizz" ? 7 : w === "Buzz" ? 9 : 11;
      const ask = asked < 4 && (k % 3 === 0 || k % 5 === 0) ? (asked++, { ask: { q: `k = ${k}. What goes in the list?`, options: ["Fizz", "Buzz", "FizzBuzz", String(k)], answer: ["Fizz", "Buzz", "FizzBuzz"].indexOf(w) < 0 ? 3 : ["Fizz", "Buzz", "FizzBuzz"].indexOf(w) } }) : {};
      t.step({ ...ask, title: `k = ${k}`, line, array: [], hideStage: true, grid: { title: "out", rows: [out.slice()], dense: true, tones: { [`0,${k - 1}`]: toneOf(w) } }, vars: { k },
        message: w === "FizzBuzz" ? `${k} is a multiple of 15: FizzBuzz.` : w === "Fizz" ? `${k} mod 15 ≠ 0, but ${k} mod 3 = 0: Fizz.` : w === "Buzz" ? `${k} isn't a multiple of 3, but ${k} mod 5 = 0: Buzz.` : `${k} isn't a multiple of 3 or 5: write ${k}.` });
    }
    t.step({ title: "Answer", line: 12, array: [], hideStage: true, grid: { title: "out", rows: [out], dense: true }, vars: { answer: JSON.stringify(out) }, done: "found", message: `Done: ${n} entries. Adding a new rule (say 7 → "Bazz") would need new branches for every combination.` });
  },
};

const build: Approach<Input> = {
  id: "build",
  name: "Build the word from pieces",
  code: `function fizzBuzz(n)
    out ← empty list
    for k ← 1 to n
        w ← ""
        if k mod 3 = 0
            w ← w + "Fizz"
        if k mod 5 = 0
            w ← w + "Buzz"
        if w = ""
            w ← k as text
        out.push(w)
    return out
`,
  run({ n }, t) {
    const out: string[] = [];
    t.step({ title: "Start", line: 2, array: [], hideStage: true, grid: { title: "out", rows: [[""]], dense: true }, vars: { n }, message: "Start each number with an empty word. Add Fizz for 3, then Buzz for 5. A multiple of both gets both pieces, so FizzBuzz needs no branch of its own." });
    let asked = 0;
    for (let k = 1; k <= n; k++) {
      t.op(2);
      let w = "";
      if (k % 3 === 0) w += "Fizz";
      if (k % 5 === 0) w += "Buzz";
      const empty = w === "";
      if (empty) w = String(k);
      out.push(w);
      const ask = asked < 3 && !empty ? (asked++, { ask: { q: `k = ${k}. Which pieces get added?`, options: ["Fizz only", "Buzz only", "Fizz, then Buzz"], answer: w === "Fizz" ? 0 : w === "Buzz" ? 1 : 2 } }) : {};
      t.step({ ...ask, title: `k = ${k}`, line: empty ? 10 : 11, array: [], hideStage: true, grid: { title: "out", rows: [out.slice()], dense: true, tones: { [`0,${k - 1}`]: toneOf(w) } }, vars: { k, w },
        message: empty ? `No piece for ${k}, so the word is the number itself.` : `${k}: ${w === "FizzBuzz" ? "divisible by 3 and 5, so both pieces" : w === "Fizz" ? "divisible by 3" : "divisible by 5"} → ${w}.` });
    }
    t.step({ title: "Answer", line: 12, array: [], hideStage: true, grid: { title: "out", rows: [out], dense: true }, vars: { answer: JSON.stringify(out) }, done: "found", message: `Same list. A new rule is one more if-line, not new combinations.` });
  },
};

export const approaches = { branches, build };

export const growth = measureGrowth(
  [{ approach: branches, slot: 1 }, { approach: build, slot: 2 }],
  (n) => ({ n }),
  [10, 20, 40, 80, 160],
);
