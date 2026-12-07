import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

/** nums: digit strings of equal length, split by spaces. queries flat: k0, trim0, k1, trim1, ... */
export type Input = { nums: string; queries: number[] };
export const example: Input = { nums: "3071 9220 1503 2245 8011", queries: [2, 1, 1, 3, 3, 2] };
export const fields: InputField[] = [
  { key: "nums", label: "nums (digit strings, same length)", kind: "raw" },
  { key: "queries", label: "queries (k, trim pairs)", kind: "numbers", max: 8 },
];

const split = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]] as [number, number]);

export function prepare(raw: Input): Prepared<Input> {
  const ns = split(raw.nums);
  if (!ns.length || ns.length > 7) return { error: "Give 1 to 7 numbers." };
  if (ns.some((s) => !/^\d+$/.test(s))) return { error: "Use digits only (leading zeros are fine)." };
  if (ns.some((s) => s.length !== ns[0].length) || ns[0].length > 5) return { error: "Every number needs the same length, at most 5 digits." };
  const q = raw.queries;
  if (!q.length || q.length % 2 || q.length > 8) return { error: "Give 1 to 4 queries as k, trim pairs." };
  if (pairsOf(q).some(([k, tr]) => !Number.isInteger(k) || !Number.isInteger(tr) || k < 1 || k > ns.length || tr < 1 || tr > ns[0].length)) return { error: `Each query needs 1 ≤ k ≤ ${ns.length} and 1 ≤ trim ≤ ${ns[0].length}.` };
  return { input: { nums: ns.join(" "), queries: q } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const less = (a: string, i: number, b: string, j: number) => a < b || (a === b && i < j);
const idxLabels = (n: number) => Array.from({ length: n }, (_, i) => `i${i}`);

const sortEach: Approach<Input> = {
  id: "sort",
  name: "Trim and sort for each query",
  code: `function smallestTrimmedNumbers(nums, queries)
    answer ← empty list
    for each (k, trim) in queries
        pairs ← (last trim digits of nums[i], i)
        sort pairs  // by digits, then by index
        add the index in pairs[k - 1] to answer
    return answer
`,
  run({ nums: raw, queries }, t) {
    const ns = split(raw), n = ns.length, ans: number[] = [];
    t.step({ title: "Start", line: 2, array: [...ns], labels: idxLabels(n), vars: { queries: queries.length / 2 }, message: `For each query, cut every number down to its last trim digits, sort, and read off the kth. Equal digits keep index order.` });
    for (const [k, tr] of pairsOf(queries)) {
      const ps = ns.map((s, i) => ({ d: s.slice(-tr), i }));
      t.step({ title: `Trim ${tr}`, line: 4, array: ps.map((p) => p.d), labels: idxLabels(n), vars: { k, trim: tr }, message: `Keep the last ${tr} digit${tr > 1 ? "s" : ""} of each number. Comparing equal-length digit strings is the same as comparing the numbers.` });
      ps.sort((a, b) => { t.op(); return less(a.d, a.i, b.d, b.i) ? -1 : 1; });
      ans.push(ps[k - 1].i);
      t.step({ title: `k = ${k}`, line: 6, array: ps.map((p) => p.d), labels: ps.map((p) => `i${p.i}`), tones: { [k - 1]: "found" }, vars: { k, trim: tr }, message: `Sorted, the ${k}th smallest is ${ps[k - 1].d}, from index ${ps[k - 1].i}.` });
    }
    t.step({ title: "Answer", line: 7, array: [...ns], labels: idxLabels(n), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Each query sorted all n numbers: O(q · n log n · L), with L digits per comparison.` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Max-heap of the k smallest",
  code: `function smallestTrimmedNumbers(nums, queries)
    answer ← empty list
    for each (k, trim) in queries
        heap ← empty max-heap of (digits, index)
        for each index i, s in nums
            heap.push((last trim digits of s, i))
            if size of heap > k
                heap.popMax()  // can't be the kth
        add heap.top()'s index to answer
    return answer
`,
  run({ nums: raw, queries }, t) {
    const ns = split(raw), n = ns.length, ans: number[] = [];
    type I = { id: string; val: string; i: number };
    t.step({ title: "Start", line: 2, array: [...ns], labels: idxLabels(n), vars: { queries: queries.length / 2 }, message: `For each query, keep the k smallest trimmed numbers in a max-heap. Its top is then the kth smallest.` });
    let asked = 0;
    for (const [k, tr] of pairsOf(queries)) {
      const H = new Heap<I>((a, b) => less(b.val, b.i, a.val, a.i), () => t.op());
      const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, notes: Object.fromEntries(H.items.map((x) => [x.id, `i${x.i}`])), label: `max-heap of the ${k} smallest (trim ${tr})` }];
      const trimmed = ns.map((s) => s.slice(-tr));
      ns.forEach((s, i) => {
        const it = { id: `i${i}`, val: s.slice(-tr), i };
        let ask: Ask = {};
        const full = H.size === k;
        if (full && asked < 3) { asked++; const top = H.peek()!; const outIs = less(it.val, i, top.val, top.i) ? top : it; const other = outIs === top ? it : top; const opts = [`${outIs.val} (i${outIs.i})`, `${other.val} (i${other.i})`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The heap is full with ${top.val} on top, and ${it.val} arrives. Which leaves?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
        H.push(it);
        let gone: I | null = null;
        if (H.size > k) gone = H.pop()!;
        t.step({ ...ask, title: `Trim ${tr}: i${i}`, line: gone ? 8 : 6, array: trimmed, labels: idxLabels(n), tones: { [i]: gone?.i === i ? "discard" : "found" }, trees: view(gone?.i === i ? {} : { [it.id]: "found" }), vars: { k, trim: tr },
          message: `Push ${it.val} (index ${i}).${gone ? ` That's ${k + 1} in the heap, so pop the biggest, ${gone.val} (index ${gone.i}): it can't be among the ${k} smallest.` : ""}` });
      });
      const top = H.peek()!;
      ans.push(top.i);
      t.step({ title: `k = ${k}`, line: 9, array: trimmed, labels: idxLabels(n), tones: { [top.i]: "found" }, trees: view({ [top.id]: "found" }), vars: { k, trim: tr }, message: `The heap holds the ${k} smallest; its top, ${top.val} at index ${top.i}, is the ${k}th smallest.` });
    }
    t.step({ title: "Answer", line: 10, array: [...ns], labels: idxLabels(n), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Each query does n pushes on a heap of k: O(q · n log k · L).` });
  },
};

const radix: Approach<Input> = {
  id: "radix",
  name: "Radix sort once",
  code: `function smallestTrimmedNumbers(nums, queries)
    order ← [0, 1, …, n - 1]
    sortedBy ← empty map  // trim → order
    for d ← 1 to the length of the numbers
        stable-sort order by digit d from the right
        sortedBy[d] ← copy(order)
    answer ← empty list
    for each (k, trim) in queries
        add sortedBy[trim][k - 1] to answer
    return answer
`,
  run({ nums: raw, queries }, t) {
    const ns = split(raw), n = ns.length, L = ns[0].length;
    let order = ns.map((_, i) => i);
    const by: number[][] = [[]];
    t.step({ title: "Start", line: 2, array: [...ns], labels: idxLabels(n), vars: { digits: L }, message: `Sort once by the last digit, then the last two, and so on, saving the order after each pass. Every query then just reads it off.` });
    let asked = 0;
    for (let d = 1; d <= L; d++) {
      const buckets: number[][] = Array.from({ length: 10 }, () => []);
      for (const i of order) { buckets[Number(ns[i][L - d])].push(i); t.op(); }
      const prev = order;
      order = buckets.flat();
      by[d] = [...order];
      let ask: Ask = {};
      if (asked < 2 && d > 1 && n > 1) { asked++; const right = `i${order[0]}`, wrong = `i${prev[0] === order[0] ? order[1] : prev[0]}`; const opts = [right, wrong], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `After sorting by the last ${d} digits, which index comes first?`, options: o2, answer: o2.indexOf(right) } }; }
      t.step({ ...ask, title: `Last ${d}`, line: 6, array: order.map((i) => ns[i].slice(-d)), labels: order.map((i) => `i${i}`), tones: Object.fromEntries(order.map((_, x) => [x, "settled"])), vars: { digit: d },
        message: `Stable-sort by digit ${d} from the right (counting into 10 buckets). Ties keep the order from the last pass, so this is now sorted by the last ${d} digit${d > 1 ? "s" : ""}, then by index.` });
    }
    const ans: number[] = [];
    for (const [k, tr] of pairsOf(queries)) {
      t.op();
      const i = by[tr][k - 1];
      ans.push(i);
      t.step({ title: `k ${k}, trim ${tr}`, line: 9, array: by[tr].map((x) => ns[x].slice(-tr)), labels: by[tr].map((x) => `i${x}`), tones: { [k - 1]: "found" }, vars: { k, trim: tr }, message: `Look up the order saved for trim ${tr}: position ${k} holds index ${i} (${ns[i].slice(-tr)}).` });
    }
    t.step({ title: "Answer", line: 10, array: [...ns], labels: idxLabels(n), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. L counting-sort passes of n numbers, then O(1) per query: O(n · L + q), plus O(n · L) to store the orders.` });
  },
};

export const approaches = { sort: sortEach, heap, radix };

export const growth = measureGrowth(
  [{ approach: sortEach, slot: 1 }, { approach: heap, slot: 2 }, { approach: radix, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => String((i * 7919) % 100000).padStart(5, "0")).join(" "), queries: Array.from({ length: n }, (_, i) => [(i % n) + 1, (i % 5) + 1]).flat() }),
  [8, 16, 32, 64],
);
