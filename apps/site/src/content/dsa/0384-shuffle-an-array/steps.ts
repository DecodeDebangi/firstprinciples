import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [1, 2, 3, 4, 5, 6] };

export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (raw.nums.length === 0) return { error: "Give at least one number." };
  if (raw.nums.length > 10) return { error: "Use at most 10 numbers so the steps stay short." };
  return { input: raw };
}

/** A fixed sequence of "random" picks, so a replay shows the same steps. */
function picker() {
  let seed = 11;
  return (k: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k); };
}
const show = (a: number[]) => `[${a.join(", ")}]`;
/** Checked by tests: the shuffle is a rearrangement of the input. */
const sortedText = (a: number[]) => JSON.stringify([...a].sort((p, q) => p - q));

const bag: Approach<Input> = {
  id: "bag",
  name: "Draw from a bag",
  code: `function shuffle()
    bag ← copy(original)
    result ← empty list
    while bag not empty
        i ← random index of bag
        result.push(bag[i])
        delete bag[i]  // shifts the rest left
    return result

function reset()
    return original
`,
  run({ nums }, t) {
    const rnd = picker();
    const left = [...nums], out: number[] = [];
    t.step({ title: "Start", line: 3, array: [...left], vars: {}, grid: { title: "result", rows: [[""]], dense: true }, message: "Put every number in a bag. Draw one at random, add it to the result, and take it out of the bag. Every order is equally likely, because each draw is fair among what's left." });
    while (left.length) {
      const i = rnd(left.length);
      t.op(left.length - i);
      const x = left[i];
      t.step({ title: `Draw ${x}`, line: 7, array: [...left], pointers: { i }, tones: { [i]: "found", ...Object.fromEntries(left.slice(i + 1).map((_, k) => [i + 1 + k, "compare" as Tone])) }, grid: { title: "result", rows: [[...out, x]], dense: true }, vars: { i, x },
        message: `Random index ${i} of ${left.length} holds ${x}. Add it to the result, then delete it from the bag: the ${left.length - 1 - i} number${left.length - 1 - i === 1 ? "" : "s"} after it shift left.` });
      out.push(x);
      left.splice(i, 1);
    }
    t.step({ title: "Answer", line: 8, array: [...out], tones: Object.fromEntries(out.map((_, k) => [k, "settled" as Tone])), vars: { answer: sortedText(out) }, done: "found",
      message: `${show(out)}. Fair, but deleting from the middle of the bag costs O(n) each time: O(n²). reset() just returns the original list.` });
  },
};

const fisherYates: Approach<Input> = {
  id: "fy",
  name: "Fisher–Yates: swap from the back",
  code: `function shuffle()
    a ← copy(original)
    for i ← length(a) - 1 down to 1
        j ← random number from 0 to i
        swap a[i] and a[j]
    return a

function reset()
    return original
`,
  run({ nums }, t) {
    const rnd = picker();
    const a = [...nums], n = a.length;
    const fixed = (from: number): Record<number, Tone> => Object.fromEntries(Array.from({ length: n - from }, (_, k) => [from + k, "settled" as Tone]));
    t.step({ title: "Start", line: 2, array: [...a], vars: {}, message: "Shuffle in place. Fill the last slot with a random pick from all n slots, the slot before it with a random pick from the rest, and so on. Slots to the right of i are final." });
    let asked = 0;
    for (let i = n - 1; i >= 1; i--) {
      t.op();
      const j = rnd(i + 1);
      const ask = i < n - 1 && asked++ < 2 ? { ask: { q: `i = ${i}. Which slots may j come from?`, options: [`Any of 0 to ${i}`, `Any of 0 to ${n - 1}`, `Any of 0 to ${i - 1}`], answer: 0 } } : {};
      const [x, y] = [a[i], a[j]];
      [a[i], a[j]] = [a[j], a[i]];
      t.step({ ...ask, title: `Slot ${i}`, line: 5, array: [...a], pointers: { i, j }, tones: { ...fixed(i + 1), [i]: "found", ...(j !== i ? { [j]: "compare" } : {}) }, ...(j !== i ? { move: { from: j, to: i } } : {}), vars: { i, j },
        message: j === i ? `j = ${i}: ${x} stays where it is (that's allowed, and needed for fairness). Slot ${i} is final.` : `j = ${j}: swap ${y} into slot ${i} and ${x} into slot ${j}. Slot ${i} is final.` });
    }
    t.step({ title: "Answer", line: 6, array: [...a], tones: fixed(0), vars: { answer: sortedText(a) }, done: "found",
      message: `${show(a)}, in one pass of swaps: O(n), no extra list beyond the copy. reset() returns the original.` });
  },
};

export const approaches = { bag, fy: fisherYates };

export const growth = measureGrowth(
  [{ approach: bag, slot: 1 }, { approach: fisherYates, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => i) }),
  [8, 16, 32, 64, 128],
);
