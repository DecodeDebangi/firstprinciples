import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number; multiplier: number };
export const example: Input = { nums: [3, 1, 4], k: 7, multiplier: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums", kind: "numbers" },
  { key: "k", label: "operations k", kind: "number" },
  { key: "multiplier", label: "multiplier", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length) return { error: "Give at least one number." };
  if (raw.nums.length > 7) return { error: "Use at most 7 numbers so the heap fits." };
  if (raw.nums.some((x) => !Number.isInteger(x) || x < 1 || x > 100)) return { error: "Use whole numbers from 1 to 100." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 1e9) return { error: "k must be from 1 to 1,000,000,000." };
  if (!Number.isInteger(raw.multiplier) || raw.multiplier < 1 || raw.multiplier > 10) return { error: "multiplier must be from 1 to 10." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const P = 1_000_000_007n;
const LIMIT = 5000;
const show = (b: bigint): number | string => (b < 1_000_000n ? Number(b) : Number(b).toExponential(1).replace("e+", "e"));
function powMod(b: bigint, e: bigint) { let r = 1n; b %= P; while (e > 0n) { if (e & 1n) r = (r * b) % P; b = (b * b) % P; e >>= 1n; } return r; }

const sim: Approach<Input> = {
  id: "sim",
  name: "Replay every operation",
  code: `function getFinalState(nums, k, multiplier)
    heap ← min-heap of (nums[i], i)  // ties: low i
    repeat k times
        (v, i) ← heap.popMin()
        nums[i] ← v × multiplier  // exact, huge
        heap.push((nums[i], i))
    return each nums[i] mod 1e9 + 7
`,
  run({ nums: input, k, multiplier }, t) {
    if (k > LIMIT) {
      t.step({ title: "Too many", line: 3, array: [...input], vars: { k }, done: "notfound", message: `k = ${k} operations is too many to replay one by one, and the exact values would run to thousands of digits. That is the whole problem with this approach: try the Round robin tab.` });
      return;
    }
    const nums = input.map(BigInt), m = BigInt(multiplier);
    type I = { id: string; val: bigint; i: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.i < b.i), () => t.op());
    H.heapify(nums.map((v, i) => ({ id: `n${i}`, val: v, i })));
    t.step({ title: "Start", line: 2, array: nums.map(show), vars: { k, multiplier }, message: `Put every (value, index) pair in a min-heap and replay all ${k} operations, keeping the exact values.` });
    for (let r = 1; r <= k; r++) {
      const top = H.pop()!;
      nums[top.i] = top.val * m;
      H.push({ id: top.id, val: nums[top.i], i: top.i });
      if (r <= 12 || r === k) t.step({ title: `Op ${r}`, line: 5, array: nums.map(show), tones: { [top.i]: "found" }, badge: { at: top.i, text: `${show(top.val)} × ${multiplier}` }, vars: { op: r }, message: `Pop the smallest, ${show(top.val)} at index ${top.i}; it becomes ${show(nums[top.i])}.` });
      else if (r === 13) t.step({ title: "…", line: 3, array: nums.map(show), vars: { op: r }, message: `Operations 13 to ${k - 1} go the same way, one pop and one push each.` });
    }
    const out = nums.map((x) => Number(x % P));
    t.step({ title: "Answer", line: 7, array: out, vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}] after taking each value mod 10⁹ + 7. Every operation was replayed: O(k log n) time, and with k up to 10⁹ that is far too slow.` });
  },
};

const turns: Approach<Input> = {
  id: "turns",
  name: "Heap until it settles, then round robin",
  code: `function getFinalState(nums, k, multiplier)
    if multiplier = 1
        return nums
    big ← max(nums)
    heap ← min-heap of (nums[i], i)  // ties: low i
    while k > 0 and heap.top().v × multiplier ≤ big
        (v, i) ← heap.popMin()
        nums[i] ← v × multiplier
        heap.push((nums[i], i)), k -= 1
    // every value is now in (big / multiplier, big]
    order ← the pairs sorted by (value, index)
    for each position p, pair (v, i) in order
        times ← floor(k / n) + (1 if p < k mod n)
        nums[i] ← v × multiplier^times mod 1e9 + 7
    return nums
`,
  run({ nums: input, k: k0, multiplier }, t) {
    const nums = [...input], n = nums.length;
    let k = k0;
    if (multiplier === 1) {
      t.step({ title: "Multiplier 1", line: 3, array: [...nums], vars: { answer: JSON.stringify(nums) }, done: "found", message: `Multiplying by 1 changes nothing, so the array is already final.` });
      return;
    }
    const big = Math.max(...nums);
    t.step({ title: "Largest", line: 4, array: [...nums], tones: { [nums.indexOf(big)]: "compare" }, vars: { big, k }, message: `The largest value is ${big}. While the smallest can be multiplied without passing ${big}, use the heap.` });
    type I = { id: string; val: number; i: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.i < b.i), () => t.op());
    H.heapify(nums.map((v, i) => ({ id: `n${i}`, val: v, i })));
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `i${x.i}`])), label: "min-heap (value, index)" }];
    t.step({ title: "Build heap", line: 5, array: [...nums], trees: view({ [H.items[0].id]: "compare" }), vars: { big, k }, message: `Every (value, index) pair goes in a min-heap; the top, ${H.peek()!.val} at index ${H.peek()!.i}, is next.` });
    let asked = 0, op = 0;
    while (k > 0) {
      const top = H.peek()!;
      t.op();
      const goes = top.val * multiplier <= big;
      let ask: Ask = {};
      if (asked < 3 && op > 0) { asked++; const opts = ["Yes, pop it", "No, stop the heap"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The top is ${top.val} and big is ${big}. Is ${top.val} × ${multiplier} ≤ ${big}?`, options: o2, answer: o2.indexOf(opts[goes ? 0 : 1]) } }; }
      if (!goes) {
        t.step({ ...ask, title: "Settled", line: 6, array: [...nums], trees: view({ [top.id]: "compare" }), badge: { at: top.i, text: `${top.val}×${multiplier} > ${big}` }, vars: { big, k }, key: true,
          message: `${top.val} × ${multiplier} = ${top.val * multiplier} > ${big}. Every value is now above ${big} ÷ ${multiplier}, so after any value is multiplied it is bigger than all the others: from here the turns simply go round.` });
        break;
      }
      H.pop();
      nums[top.i] = top.val * multiplier;
      H.push({ id: top.id, val: nums[top.i], i: top.i });
      k--; op++;
      t.step({ ...ask, title: `Op ${op}`, line: 9, array: [...nums], tones: { [top.i]: "found" }, badge: { at: top.i, text: `${top.val} × ${multiplier}` }, trees: view({ [top.id]: "found" }), vars: { big, k },
        message: `${top.val} × ${multiplier} = ${nums[top.i]} ≤ ${big}: pop ${top.val} (index ${top.i}) and push ${nums[top.i]}. ${k} operation${k === 1 ? "" : "s"} left.` });
    }
    const order = [...H.items].sort((a, b) => a.val - b.val || a.i - b.i);
    const q = Math.floor(k / n), r = k % n;
    const labels = order.map((x) => `i${x.i}`);
    t.step({ title: "Order", line: 11, array: order.map((x) => x.val), labels, vars: { k, "k ÷ n": q, "k mod n": r }, key: true,
      message: k ? `${k} operations left over ${n} numbers: in this order, each is multiplied ${q} time${q === 1 ? "" : "s"}, and the first ${r} once more.` : `No operations left: the heap did them all.` });
    const out = nums.map((x) => x);
    asked = 0;
    if (k) order.forEach((x, p) => {
      const times = q + (p < r ? 1 : 0);
      t.op();
      const val = Number((BigInt(x.val) * powMod(BigInt(multiplier), BigInt(times))) % P);
      let ask: Ask = {};
      if (asked < 2 && k > 0 && n > 1) { asked++; const opts = [`${times}`, `${p < r ? q : q + 1}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Position ${p} in the order: how many more times is ${x.val} multiplied?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      out[x.i] = val;
      t.step({ ...ask, title: `Index ${x.i}`, line: 14, array: [...out], tones: { [x.i]: "found" }, badge: { at: x.i, text: `${x.val}×${multiplier}^${times}` }, vars: { position: p, times },
        message: `Position ${p}${p < r ? ` is among the first ${r}` : r ? ` is past the first ${r}` : ""}, so ${times} more time${times === 1 ? "" : "s"}: ${x.val} × ${multiplier}^${times}${val !== x.val * multiplier ** times ? " mod 10⁹ + 7" : ""} = ${val}.` });
    });
    t.step({ title: "Answer", line: 15, array: [...out], vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. The heap part pops each number only until it passes the largest (about log of the largest value times per number), then one fast power per number: no replay of k.` });
  },
};

export const approaches = { sim, turns };

export const growth = measureGrowth(
  [{ approach: sim, slot: 1 }, { approach: turns, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 7) + 1), k: n * n, multiplier: 2 }),
  [8, 16, 32, 64],
);
