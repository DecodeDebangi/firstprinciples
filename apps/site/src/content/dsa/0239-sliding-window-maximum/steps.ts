import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone, type TreeData } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [4, 2, 12, 3, 8, 6, 1, 7], k: 3 };
export const fields: InputField[] = [{ key: "nums", label: "nums", kind: "numbers" }, { key: "k", label: "k (window)", kind: "number" }];
export function prepare(raw: Input): Prepared<Input> {
  if (!raw.nums.length || raw.nums.length > 12 || raw.nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return { error: "Give 1 to 12 whole numbers between −99 and 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.nums.length) return { error: "Use a window k from 1 to the list's length." };
  return { input: raw };
}
const list = (a: number[]) => `[${a.join(", ")}]`;

const lazy: Approach<Input> = {
  id: "heap", name: "A max-heap, dropping old tops lazily",
  code: `function maxSlidingWindow(nums, k)
    heap ← empty max-heap  // (value, position)
    out ← []
    for i from 0 to length(nums) − 1
        push (nums[i], i) onto heap
        while top(heap)'s position ≤ i − k
            pop heap  // it left the window
        if i ≥ k − 1
            out.push(top(heap)'s value)
    return out
`,
  run({ nums, k }, t) {
    type I = { id: string; val: number; i: number };
    const H = new Heap<I>((a, b) => a.val > b.val || (a.val === b.val && a.i > b.i), () => t.op());
    const out: number[] = []; let asked = 0;
    const view = (i: number, tn: Record<string, Tone> = {}): TreeData[] => [{ ...heapTree(H.items.map((x) => ({ ...x, val: `${x.val}` }))), tones: { ...Object.fromEntries(H.items.filter((x) => x.i <= i - k).map((x) => [x.id, "discard" as Tone])), ...tn } }];
    if (t.record) t.step({ title: "Start", line: 2, array: nums, trees: view(-1), vars: { out: "[]" }, message: `A max-heap gives the biggest value, but a heap can't cheaply remove a value from the middle when it leaves the window. So don't: leave old values in, and only throw one away when it reaches the top. Each item remembers its position, which says whether it's still in the window.` });
    for (let i = 0; i < nums.length; i++) {
      H.push({ id: `n${i}`, val: nums[i], i });
      const dropped: number[] = [];
      while (H.peek()!.i <= i - k) dropped.push(H.pop()!.val);
      if (i >= k - 1) out.push(H.peek()!.val);
      if (t.record) t.step({ ...(t.record && asked < 1 && i >= k && H.items.some((x) => x.i <= i - k) ? (asked++, { ask: { q: `The heap still holds values that have left the window. Do they need removing now?`, options: ["No: only if one reaches the top", "Yes: every one, right away"], answer: 0 } }) : {}), line: i >= k - 1 ? 9 : 5, array: nums, range: [Math.max(0, i - k + 1), i], tones: { [i]: "active" }, trees: view(i, { [`n${i}`]: "found" }), vars: { i, out: list(out) },
        message: `${nums[i]} joins the heap.${dropped.length ? ` The top${dropped.length === 1 ? ", " + dropped[0] + "," : "s " + dropped.join(", ")} left the window: pop ${dropped.length === 1 ? "it" : "them"}.` : ""}${i >= k - 1 ? ` The window's maximum is the top: ${H.peek()!.val}.` : ""}${H.items.some((x) => x.i <= i - k) ? " Old values further down (faded) stay until they surface." : ""}` });
    }
    if (t.record) t.step({ line: 10, array: nums, trees: view(nums.length), vars: { out: list(out) }, done: "found", message: `${list(out)}. Each value is pushed and popped at most once, but the heap can hold up to n values: O(n log n).` });
  },
};

const deque: Approach<Input> = {
  id: "deque", name: "A deque of positions, values decreasing",
  code: `function maxSlidingWindow(nums, k)
    dq ← empty deque  // positions, falling values
    out ← []
    for i from 0 to length(nums) − 1
        while dq ≠ empty and nums[dq.back] ≤ nums[i]
            remove dq.back  // never a max again
        add i to the back of dq
        if dq.front ≤ i − k
            remove dq.front  // left the window
        if i ≥ k − 1
            out.push(nums[dq.front])
    return out
`,
  run({ nums, k }, t) {
    const dq: number[] = [], out: number[] = []; let asked = 0;
    const g = () => ({ title: "deque (front first)", rows: [dq.length ? dq.map((p) => nums[p]) : [""]], colLabels: dq.map((p) => `@${p}`) });
    if (t.record) t.step({ title: "Start", line: 2, array: nums, grid: g(), vars: { out: "[]" }, message: "A value with a bigger one after it in the window can never be the maximum again, so drop it. What's left is decreasing from front to back, and the front is the window's maximum." });
    for (let i = 0; i < nums.length; i++) {
      const gone: number[] = [];
      while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) { t.op(); gone.push(nums[dq.pop()!]); }
      dq.push(i); t.op();
      let left = false; if (dq[0] <= i - k) { dq.shift(); left = true; }
      if (i >= k - 1) out.push(nums[dq[0]]);
      const ask = t.record && asked < 1 && gone.length ? (asked++, { ask: { q: `${nums[i]} arrives; ${gone.join(", ")} at the back ${gone.length === 1 ? "is" : "are"} no bigger. Can ${gone.length === 1 ? "it" : "they"} ever be a window's maximum?`, options: ["No: the newer, bigger value outlasts them", "Yes, in a later window"], answer: 0 } }) : {};
      if (t.record) t.step({ title: `Add ${nums[i]}`, ...ask, line: i >= k - 1 ? 11 : 7, array: nums, range: [Math.max(0, i - k + 1), i], tones: { [i]: "active" }, grid: g(), vars: { i, out: list(out) },
        message: `${gone.length ? `${nums[i]} pushes out ${gone.join(", ")} from the back. ` : ""}Add ${nums[i]}.${left ? " The front left the window: remove it." : ""}${i >= k - 1 ? ` Maximum: ${nums[dq[0]]}, at the front.` : ""}` });
    }
    if (t.record) t.step({ line: 12, array: nums, grid: g(), vars: { out: list(out) }, done: "found", message: `${list(out)}. Each position enters and leaves the deque once: O(n), and the deque holds at most k positions.` });
  },
};

export const approaches = { heap: lazy, deque };
export const growth = measureGrowth(
  [{ approach: lazy, slot: 1 }, { approach: deque, slot: 3 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 37) % 101), k: 8 }),
  [16, 32, 64, 128, 256, 512],
);
