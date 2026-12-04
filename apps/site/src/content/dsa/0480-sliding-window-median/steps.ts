import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [5, 2, 8, 1, 9, 3, 7, 4], k: 4 };
export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }, { key: "k", label: "k (window)", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 10 || raw.nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return { error: "Give 1 to 10 whole numbers between −99 and 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.nums.length) return { error: "Use a window k from 1 to the list's length." };
  return { input: raw };
}
const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
const list = (a: number[]) => `[${a.map(fmt).join(", ")}]`;
const median = (w: number[]) => { const s = [...w].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const sortEach: Approach<Input> = {
  id: "sort", name: "Sort every window",
  code: `function medianSlidingWindow(nums, k)
    out ← []
    for i from 0 to length(nums) − k
        w ← nums[i..i + k − 1], sorted
        out.push(middle of w, or mean of the two)
    return out
`,
  run({ nums, k }, t) {
    const out: number[] = [];
    if (t.record) t.step({ line: 2, array: nums, vars: { out: "[]" }, message: "The median is the middle value of a window sorted (the mean of the two middle ones when k is even). The direct way sorts every window from scratch." });
    for (let i = 0; i + k <= nums.length; i++) {
      const w = nums.slice(i, i + k).sort((a, b) => { t.op(); return a - b; }); t.op(k);
      out.push(median(w));
      if (t.record) t.step({ line: 5, array: nums, range: [i, i + k - 1], vars: { sorted: list(w), out: list(out) }, message: `Window ${i}–${i + k - 1}, sorted: ${list(w)}. Median ${fmt(out[out.length - 1])}.` });
    }
    if (t.record) t.step({ line: 6, array: nums, vars: { out: list(out) }, done: "found", message: `${list(out)}. Sorting each of the n − k + 1 windows: O(n · k log k).` });
  },
};

const twoHeaps: Approach<Input> = {
  id: "heaps", name: "Two heaps, with removals done lazily",
  code: `function medianSlidingWindow(nums, k)
    low ← max-heap, high ← min-heap  // halves
    gone ← empty count map  // removed, not popped
    out ← []
    for i from 0 to length(nums) − 1
        add nums[i] to low or high, by low's top
        if i ≥ k
            mark nums[i − k] as gone (in its half)
        rebalance: low holds ceil(k / 2) live values
        pop any gone values sitting on either top
        if i ≥ k − 1
            out.push(median from the two tops)
    return out
`,
  run({ nums, k }, t) {
    type I = { id: string; val: number };
    const low = new Heap<I>((a, b) => a.val > b.val, () => t.op()), high = new Heap<I>((a, b) => a.val < b.val, () => t.op());
    const gone = new Map<number, number>(); let lowLive = 0, highLive = 0, uid = 0, asked = 0;
    const out: number[] = [];
    const prune = (h: Heap<I>) => { while (h.size && (gone.get(h.peek()!.val) ?? 0) > 0) { gone.set(h.peek()!.val, gone.get(h.peek()!.val)! - 1); h.pop(); } };
    const view = (): TreeData[] => [{ label: "low half (max on top)", ...heapTree(low.items) }, { label: "high half (min on top)", ...heapTree(high.items) }];
    const gonePanel = () => ({ title: "gone, not yet popped", entries: [...gone].filter(([, c]) => c > 0).map(([v, c]) => [String(v), `×${c}`] as [string, string]) });
    if (t.record) t.step({ line: 2, array: nums, trees: view(), map: gonePanel(), vars: { out: "[]" }, message: "Split the window into a low half (a max-heap) and a high half (a min-heap), so the median sits on their tops. A value leaving the window may be deep inside a heap, so don't dig it out: count it as gone, and pop it only when it reaches a top." });
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i];
      prune(low);
      const toLow = !low.size || x <= low.peek()!.val;
      if (toLow) { low.push({ id: `v${uid++}`, val: x }); lowLive++; } else { high.push({ id: `v${uid++}`, val: x }); highLive++; }
      let left: number | null = null;
      if (i >= k) { left = nums[i - k]; prune(low); const inLow = low.size > 0 && left <= low.peek()!.val; gone.set(left, (gone.get(left) ?? 0) + 1); if (inLow) lowLive--; else highLive--; }
      prune(low); prune(high);
      let moved = false;
      while (lowLive > highLive + 1) { moved = true; prune(low); const m = low.pop()!; high.push(m); lowLive--; highLive++; prune(low); }
      while (lowLive < highLive) { moved = true; prune(high); const m = high.pop()!; low.push(m); highLive--; lowLive++; prune(high); }
      prune(low); prune(high);
      let msg = `${x} joins the ${toLow ? "low" : "high"} half${moved ? ", then the halves are rebalanced" : ""}.`;
      if (left !== null) msg += ` ${left} leaves the window: count it as gone${(gone.get(left) ?? 0) > 0 ? ", to be popped when it reaches a top" : ", and it was popped from a top right away"}.`;
      if (i >= k - 1) {
        const med = k % 2 ? low.peek()!.val : (low.peek()!.val + high.peek()!.val) / 2;
        out.push(med);
        msg += ` Median: ${k % 2 ? `low's top, ${fmt(med)}` : `(${low.peek()!.val} + ${high.peek()!.val}) / 2 = ${fmt(med)}`}.`;
      }
      const ask = t.record && asked < 1 && left !== null && (gone.get(left) ?? 0) > 0 ? (asked++, { ask: { q: `${left} has left the window but isn't on a top. When is it removed?`, options: ["When it reaches the top of its heap", "Right now, by searching the heap", "Never"], answer: 0 } }) : {};
      if (t.record) t.step({ ...ask, line: i >= k - 1 ? 12 : 9, array: nums, range: [Math.max(0, i - k + 1), i], tones: { [i]: "active" }, trees: view(), map: gonePanel(), vars: { "live in low": lowLive, "live in high": highLive, out: list(out) }, message: msg });
    }
    if (t.record) t.step({ line: 13, array: nums, trees: view(), map: gonePanel(), vars: { out: list(out) }, done: "found", message: `${list(out)}. Each value is pushed, moved and popped a few times at O(log n) each: O(n log n).` });
  },
};

export const approaches = { sort: sortEach, heaps: twoHeaps };
export const growth = measureGrowth(
  [{ approach: sortEach, slot: 1 }, { approach: twoHeaps, slot: 3 }],
  (n) => ({ nums: Array.from({ length: 4 * n }, (_, i) => (i * 37) % 101), k: n }),
  [4, 8, 16, 32, 64],
);
