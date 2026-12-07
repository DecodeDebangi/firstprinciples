import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [4, 1, 3, 2] };

export const fields: InputField[] = [{ key: "nums", label: "nums (an even count)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const n = raw.nums.length;
  if (!n || n % 2) return { error: "Give an even number of numbers, at least 2." };
  if (n > 8) return { error: "Use at most 8 numbers so the animation fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return { error: "Use whole numbers from -99 to 99." };
  return { input: raw };
}

const brute: Approach<Input> = {
  id: "brute",
  name: "Try every pairing",
  code: `function arrayPairSum(nums)
    best ← -∞
    function pairUp(left, total)
        if left is empty
            best ← max(best, total)
            return
        a ← left[0]
        for each b in left after a
            rest ← left without a and b
            pairUp(rest, total + min(a, b))
    pairUp(nums, 0)
    return best
`,
  run({ nums }, t) {
    let best = -Infinity, asked = 0;
    const stack: string[] = [];
    const pairs: [number, number][] = [];
    const tonesFor = (left: number[]) => Object.fromEntries(nums.map((_, i) => [i, (left.includes(i) ? "visited" : "discard") as Tone]).filter(([, tn]) => tn === "discard"));
    const vars = (total: number) => ({ pairs: pairs.map(([a, b]) => `(${nums[a]}, ${nums[b]})`).join(" ") || "—", total, best: best === -Infinity ? "—" : best });
    const go = (left: number[], total: number) => {
      t.op();
      stack.push(`pairUp(${left.length} left, ${total})`);
      if (!left.length) {
        const b0 = best;
        const better = total > best;
        let ask = {};
        if (asked < 3 && b0 !== -Infinity) { asked++; const opts = asked % 2 ? ["Yes: new best", "No: keep the best"] : ["No: keep the best", "Yes: new best"]; ask = { ask: { q: `This pairing's smaller numbers add up to ${total}. The best so far is ${b0}. New best?`, options: opts, answer: opts.indexOf(better ? "Yes: new best" : "No: keep the best") } }; }
        if (better) best = total;
        t.step({ ...ask, title: `Pairing sums to ${total}`, key: better, line: 5, array: nums, tones: tonesFor(left), stack: [...stack], stackTitle: "Calls", vars: vars(total),
          message: `All paired: ${pairs.map(([a, b]) => `(${nums[a]}, ${nums[b]})`).join(", ")}. The smaller numbers add to ${total}. ${better ? (b0 === -Infinity ? "The first total: the best so far." : `Better than ${b0}: new best.`) : `Not better than ${b0}.`}` });
        stack.pop();
        return;
      }
      const [a, ...others] = left;
      others.forEach((b) => {
        pairs.push([a, b]);
        const rest = others.filter((x) => x !== b);
        t.step({ title: `Pair ${nums[a]} with ${nums[b]}`, line: 10, array: nums, pointers: { a, b }, tones: { ...tonesFor(left), [a]: "active", [b]: "active" }, stack: [...stack], stackTitle: "Calls", vars: vars(total + Math.min(nums[a], nums[b])),
          message: `${nums[a]} is the first number left; try pairing it with ${nums[b]}. The pair adds its smaller number, ${Math.min(nums[a], nums[b])}, to the total.` });
        go(rest, total + Math.min(nums[a], nums[b]));
        pairs.pop();
      });
      stack.pop();
    };
    t.step({ title: "Start", line: 11, array: nums, vars: vars(0), stack: [], stackTitle: "Calls",
      message: "Split the numbers into pairs; each pair scores its smaller number. Try every way of pairing them up and keep the best total." });
    go(nums.map((_, i) => i), 0);
    t.step({ title: "Answer", line: 12, array: nums, stack: [], stackTitle: "Calls", vars: { answer: best }, done: "found",
      message: `Every pairing tried; the best total is ${best}. But n numbers can be paired in 1 × 3 × 5 × … × (n - 1) ways: exponential.` });
  },
};

const sorted: Approach<Input> = {
  id: "sorted",
  name: "Sort, take every other",
  code: `function arrayPairSum(nums)
    sort nums
    total ← 0
    for i ← 0 to length(nums) - 2, step 2
        total ← total + nums[i]  // the smaller
    return total
`,
  run({ nums: raw }, t) {
    const nums = [...raw].sort((a, b) => a - b);
    t.op(Math.ceil(nums.length * Math.log2(nums.length + 1)));
    let total = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Sort", line: 2, array: nums, vars: { total },
      message: `Sorted: ${nums.join(", ")}. The biggest number never scores (it's never the smaller of its pair), so pair it with the next biggest, which then scores. Repeat downwards: that pairs neighbours.` });
    for (let i = 0; i < nums.length; i += 2) {
      t.op();
      const t0 = total;
      total += nums[i];
      tones[i] = "settled"; tones[i + 1] = "discard";
      const opts = (i / 2) % 2 ? [`${nums[i + 1]}`, `${nums[i]}`] : [`${nums[i]}`, `${nums[i + 1]}`];
      t.step({ ...(i ? { ask: { q: `The pair (${nums[i]}, ${nums[i + 1]}). Which number scores?`, options: opts, answer: opts.indexOf(`${nums[i]}`) } } : {}), title: `Pair (${nums[i]}, ${nums[i + 1]})`, line: 5, array: nums, pointers: { i }, tones: { ...tones, [i]: "found" }, range: [i, i + 1], vars: { i, total },
        message: `Pair ${nums[i]} with its neighbour ${nums[i + 1]}. The smaller, ${nums[i]}, scores: ${t0} + ${nums[i]} = ${total}. ${nums[i + 1]} is spent as a partner.` });
    }
    t.step({ title: "Answer", line: 6, array: nums, tones, vars: { answer: total }, done: "found",
      message: `Total ${total}. Sorting is O(n log n); the walk is one pass.` });
  },
};

export const approaches = { brute, sorted };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sorted, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [2, 4, 6, 8, 10],
);
