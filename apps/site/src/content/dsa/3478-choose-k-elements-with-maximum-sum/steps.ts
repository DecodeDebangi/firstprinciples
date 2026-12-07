import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums1: number[]; nums2: number[]; k: number };
export const example: Input = { nums1: [3, 1, 4, 1, 5, 2], nums2: [6, 8, 2, 5, 7, 9], k: 2 };
export const fields: InputField[] = [
  { key: "nums1", label: "nums1", kind: "numbers" },
  { key: "nums2", label: "nums2", kind: "numbers" },
  { key: "k", label: "k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { nums1, nums2, k } = raw, n = nums1.length;
  if (!n || n > 8) return { error: "Give 1 to 8 numbers." };
  if (nums2.length !== n) return { error: "nums1 and nums2 need the same length." };
  if ([...nums1, ...nums2].some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Use whole numbers from 1 to 99." };
  if (!Number.isInteger(k) || k < 1 || k > n) return { error: `k must be from 1 to ${n}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const lab = (nums1: number[]) => nums1.map((x, i) => `i${i}: ${x}`);

const brute: Approach<Input> = {
  id: "brute",
  name: "Collect and sort for each index",
  code: `function findMaxSum(nums1, nums2, k)
    answer ← array of n, all 0
    for i ← 0 to n - 1
        picks ← nums2[j] for each j where
                nums1[j] < nums1[i]
        sort picks from largest to smallest
        answer[i] ← sum of the first k picks
    return answer
`,
  run({ nums1, nums2, k }, t) {
    const n = nums1.length, ans = Array(n).fill(0);
    t.step({ title: "Start", line: 2, array: [...nums2], labels: lab(nums1), vars: { k }, message: `The cells are nums2; under each is its index and nums1 value. For each index, gather nums2 wherever nums1 is smaller, and add up the ${k} largest.` });
    for (let i = 0; i < n; i++) {
      const js: number[] = [];
      for (let j = 0; j < n; j++) { t.op(); if (nums1[j] < nums1[i]) js.push(j); }
      js.sort((a, b) => { t.op(); return nums2[b] - nums2[a]; });
      const top = js.slice(0, k);
      ans[i] = top.reduce((s, j) => s + nums2[j], 0);
      const tones: Record<number, Tone> = { [i]: "compare" };
      for (const j of js) tones[j] = "settled";
      for (const j of top) tones[j] = "found";
      t.step({ title: `Index ${i}`, line: 7, array: [...nums2], labels: lab(nums1), tones, vars: { i, "answer[i]": ans[i] },
        message: js.length ? `nums1 is below ${nums1[i]} at ${js.length} index${js.length > 1 ? "es" : ""}. The ${top.length} largest nums2 there: ${top.map((j) => nums2[j]).join(" + ")} = ${ans[i]}.` : `No nums1 value is below ${nums1[i]}, so answer[${i}] = 0.` });
    }
    t.step({ title: "Answer", line: 8, array: [...nums2], labels: lab(nums1), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. Every index re-collected and re-sorted the others: O(n² log n).` });
  },
};

const heap: Approach<Input> = {
  id: "heap",
  name: "Sort by nums1, min-heap of k",
  code: `function findMaxSum(nums1, nums2, k)
    order ← indexes sorted by nums1
    heap ← empty min-heap, total ← 0
    answer ← array of n, all 0
    for each group in order with equal nums1
        for each i in the group
            answer[i] ← total  // only smaller nums1
        for each i in the group
            heap.push(nums2[i]), total += nums2[i]
            if size of heap > k
                total -= heap.popMin()
    return answer
`,
  run({ nums1, nums2, k }, t) {
    const n = nums1.length, ans = Array(n).fill(0);
    const order = nums1.map((_, i) => i).sort((a, b) => nums1[a] - nums1[b] || a - b);
    type I = { id: string; val: number };
    const H = new Heap<I>((a, b) => a.val < b.val || (a.val === b.val && a.id < b.id), () => t.op());
    const view = (tones: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items), tones, label: `min-heap: the ${k} largest nums2 so far` }];
    const arr = order.map((i) => nums2[i]), labels = order.map((i) => `i${i}: ${nums1[i]}`);
    let total = 0, asked = 0;
    t.step({ title: "Sort", line: 2, array: arr, labels, trees: view(), vars: { total, k }, message: `Order the indexes by nums1. Walking up that order, everything already passed has a smaller nums1, so the heap only needs to keep the ${k} largest nums2 seen and their total.` });
    for (let p = 0; p < n;) {
      let q = p;
      while (q < n && nums1[order[q]] === nums1[order[p]]) q++;
      const group = order.slice(p, q);
      let ask: Ask = {};
      if (p > 0 && asked < 3) { asked++; const wrong = total + nums2[group[0]]; const opts = [`${total}`, `${wrong}`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The heap's total is ${total}. What is answer[${group[0]}] (nums1 = ${nums1[group[0]]})?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      for (const i of group) ans[i] = total;
      const tones: Record<number, Tone> = {};
      for (let x = 0; x < p; x++) tones[x] = "visited";
      for (let x = p; x < q; x++) tones[x] = "compare";
      t.step({ ...ask, title: `nums1 = ${nums1[group[0]]}`, line: 7, array: arr, labels, tones, trees: view(), vars: { total },
        message: `${group.length > 1 ? `Indexes ${group.join(" and ")} share nums1 = ${nums1[group[0]]}, so neither may count the other. Both get` : `Index ${group[0]} (nums1 = ${nums1[group[0]]}) gets`} the current total, ${total}${p === 0 ? ": nothing is smaller" : ""}.` });
      const added: string[] = [], dropped: number[] = [];
      for (const i of group) {
        H.push({ id: `i${i}`, val: nums2[i] }); total += nums2[i]; added.push(`${nums2[i]}`);
        if (H.size > k) { const g = H.pop()!; total -= g.val; dropped.push(g.val); }
      }
      const tt: Record<string, Tone> = {};
      for (const i of group) if (H.items.some((x) => x.id === `i${i}`)) tt[`i${i}`] = "found";
      t.step({ title: `Add ${added.join(", ")}`, line: dropped.length ? 11 : 9, array: arr, labels, tones: Object.fromEntries(group.map((i) => [order.indexOf(i), "found" as Tone])), trees: view(tt), vars: { total },
        message: `Now add their nums2: ${added.join(" and ")}.${dropped.length ? ` The heap holds more than ${k}, so drop the smallest: ${dropped.join(", ")}.` : ""} Total of the ${H.size} largest: ${total}.` });
      p = q;
    }
    t.step({ title: "Answer", line: 12, array: [...ans], labels: lab(nums1), vars: { answer: JSON.stringify(ans) }, done: "found", message: `[${ans.join(", ")}]. One sort, then one push and at most one pop per index: O(n log n).` });
  },
};

export const approaches = { brute, heap };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: heap, slot: 2 }],
  (n) => ({ nums1: Array.from({ length: n }, (_, i) => (i * 5) % n + 1), nums2: Array.from({ length: n }, (_, i) => (i * 7) % 11 + 1), k: Math.max(1, n >> 2) }),
  [8, 16, 32, 64],
);
