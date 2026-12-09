import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[]; k: number };
export const example: Input = { nums: [1, 2, 2, 3], k: 2 };
export const fields: InputField[] = [
  { key: "nums", label: "nums (up to 5)", kind: "numbers" },
  { key: "k", label: "groups k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  const { nums, k } = raw;
  if (nums.length < 1 || nums.length > 5) return { error: "Use 1 to 5 numbers, so every set of them fits on screen." };
  if (!nums.every((x) => Number.isInteger(x) && x >= 1 && x <= 99)) return { error: "Use whole numbers from 1 to 99." };
  if (!Number.isInteger(k) || k < 1 || k > nums.length) return { error: `k must be from 1 to ${nums.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const order = (right: string, wrong: string, k: number) => { const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const letter = (b: number) => String.fromCharCode(65 + b);
/** A mask as bits, highest index first, e.g. 0110 for nums 1 and 2. */
const bits = (m: number, n: number) => m.toString(2).padStart(n, "0");
const members = (m: number, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => (m >> i) & 1);

const buckets: Approach<Input> = {
  id: "buckets",
  name: "Fill the groups by trying",
  code: `function canPartition(nums, k)
    total ← sum of nums
    if total mod k ≠ 0
        return false
    target ← total / k
    sums ← array of k, all 0
    return place(0)
function place(i)  // put nums[i] in a group
    if i = length(nums)
        return true  // every group is full
    for g ← 0 to k - 1
        if sums[g] + nums[i] ≤ target
            sums[g] += nums[i]
            if place(i + 1)
                return true
            sums[g] -= nums[i]  // undo
        if sums[g] = 0
            break  // the rest are empty too
    return false
`,
  run({ nums, k }, t) {
    const n = nums.length, total = nums.reduce((a, b) => a + b, 0);
    if (total % k !== 0) {
      t.step({ title: "Can't split", line: 4, array: nums, vars: { total, k, answer: "false" }, done: "notfound",
        message: `The numbers add up to ${total}, which doesn't divide into ${k} equal parts. No split can work.` });
      return;
    }
    const target = total / k, sums = Array(k).fill(0), at: (number | null)[] = Array(n).fill(null), parts: number[][] = Array.from({ length: k }, () => []);
    const stack: string[] = [];
    let asked = 0;
    const view = (hl: Record<number, Tone> = {}, mapHl?: string) => {
      const tones: Record<number, Tone> = {};
      at.forEach((g, i) => { if (g !== null) tones[i] = g % 2 ? "side-b" : "side-a"; });
      return {
        array: nums, tones: { ...tones, ...hl }, labels: at.map((g) => (g === null ? "" : letter(g))),
        map: { title: `Groups (each must reach ${target})`, entries: parts.map((p, g) => [letter(g), p.length ? `${p.join(" + ")} = ${sums[g]}` : "empty"] as [string, string]), highlight: mapHl },
        stack: stack.slice(), stackTitle: "Calls, newest on top",
      };
    };
    t.step({ title: "Start", line: 6, ...view(), vars: { total, k, target },
      message: `The numbers add up to ${total}, so each of the ${k} groups must add up to ${total} ÷ ${k} = ${target}. Put the numbers in one at a time; when one fits nowhere, undo the last choice.` });
    const place = (i: number): boolean => {
      t.op();
      stack.push(i < n ? `place(${i}): ${nums[i]}` : `place(${i})`);
      if (i === n) {
        t.step({ title: "All placed", line: 10, ...view(), vars: { i },
          message: `place(${i}): every number has a group. Each group stays at or under ${target} and together they hold ${total} = ${k} × ${target}, so every group is exactly ${target}.` });
        return true;
      }
      t.step({ title: `place(${i})`, line: 11, ...view({ [i]: "active" }), vars: { i, "nums[i]": nums[i] },
        message: `place(${i}): find a group for ${nums[i]}, trying the groups in order.` });
      for (let g = 0; g < k; g++) {
        t.op();
        const fits = sums[g] + nums[i] <= target;
        let ask: Ask = {};
        if (asked < 3) { asked++; ask = { ask: { q: `Group ${letter(g)} holds ${sums[g]} and must end at ${target}. Can ${nums[i]} go in?`, ...order(fits ? "Yes" : "No", fits ? "No" : "Yes", asked) } }; }
        if (!fits) {
          t.step({ ...ask, title: `${nums[i]} too big for ${letter(g)}`, line: 12, ...view({ [i]: "miss" }, letter(g)), vars: { i, g: letter(g) },
            message: `Group ${letter(g)} holds ${sums[g]}; adding ${nums[i]} makes ${sums[g] + nums[i]} > ${target}. Try the next group.` });
        } else {
          sums[g] += nums[i]; at[i] = g; parts[g].push(nums[i]);
          t.step({ ...ask, title: `${nums[i]} → ${letter(g)}`, line: 13, ...view({ [i]: "found" }, letter(g)), vars: { i, g: letter(g) },
            message: `${sums[g] - nums[i]} + ${nums[i]} = ${sums[g]} ≤ ${target}, so ${nums[i]} goes in group ${letter(g)}. On to the next number.` });
          if (place(i + 1)) { stack.pop(); return true; }
          sums[g] -= nums[i]; at[i] = null; parts[g].pop();
          t.step({ title: `Undo ${nums[i]} from ${letter(g)}`, key: true, line: 16, ...view({ [i]: "active" }, letter(g)), vars: { i, g: letter(g) },
            message: `Putting ${nums[i]} in group ${letter(g)} led nowhere, so take it out again (${letter(g)} is back to ${sums[g]}).` });
        }
        if (sums[g] === 0) {
          t.step({ title: "Stop: empty group", line: 18, ...view({ [i]: "miss" }), vars: { i, g: letter(g) },
            message: `Group ${letter(g)} is empty, and so is every group after it. Trying ${nums[i]} in another empty group would give the same split with the letters swapped, so stop.` });
          break;
        }
      }
      stack.pop();
      t.step({ title: `place(${i}) fails`, line: 19, ...view({ [i]: "miss" }), vars: { i },
        message: `No group can take ${nums[i]} here. Return false, and the call before this one moves its number elsewhere.` });
      return false;
    };
    const ok = place(0);
    t.step({ title: ok ? "Answer true" : "Answer false", line: 7, ...view(), vars: { answer: String(ok) }, done: ok ? "found" : "notfound",
      message: ok ? `true: ${parts.map((p, g) => `${letter(g)} = ${p.join(" + ")}`).join(", ")}, each ${target}. With k groups to try per number this can take up to kⁿ choices.` : `false: no way to put the numbers into ${k} groups of ${target}.` });
  },
};

const masks: Approach<Input> = {
  id: "masks",
  name: "Remember each set of used numbers",
  code: `function canPartition(nums, k)
    total ← sum of nums
    if total mod k ≠ 0
        return false
    target ← total / k
    n ← length(nums)
    fill ← array of 2ⁿ, all -1  // -1: can't reach
    fill[0] ← 0
    for mask ← 0 to 2ⁿ - 1
        if fill[mask] = -1
            continue
        for i ← 0 to n - 1
            if bit i of mask is 0  // nums[i] unused
                s ← fill[mask] + nums[i]
                if s ≤ target
                    next ← mask with bit i set
                    fill[next] ← s mod target
    return fill[2ⁿ - 1] = 0
`,
  run({ nums, k }, t) {
    const n = nums.length, total = nums.reduce((a, b) => a + b, 0), N = 1 << n;
    const labels = nums.map((_, i) => `bit ${i}`);
    if (total % k !== 0) {
      t.step({ title: "Can't split", line: 4, array: nums, labels, vars: { total, k, answer: "false" }, done: "notfound",
        message: `The numbers add up to ${total}, which doesn't divide into ${k} equal parts. No split can work.` });
      return;
    }
    const target = total / k, fill = Array(N).fill(-1);
    fill[0] = 0;
    const reached = new Map<number, number>([[0, 0]]);
    const entries = () => [...reached.entries()].sort((a, b) => a[0] - b[0]).map(([m, f]) => [bits(m, n), `fill ${f}`] as [string, string]);
    const view = (m: number, hl: Record<number, Tone> = {}) => {
      const tones: Record<number, Tone> = {};
      for (const i of members(m, n)) tones[i] = "settled";
      return { array: nums, labels, tones: { ...tones, ...hl }, map: { title: "Sets reached (mask → fill)", entries: entries(), highlight: bits(m, n) } };
    };
    t.step({ title: "Start", line: 8, ...view(0), vars: { target, masks: N },
      message: `Each group must reach ${target}. A set of used numbers is a mask: bit i is 1 when nums[i] is used, so ${n} numbers give ${N} masks. Fill the groups one after another; fill[mask] is how full the open group is, or −1 if that set can't be reached. The empty set, 0000, has fill 0.` });
    let asked = 0;
    for (let m = 0; m < N; m++) {
      t.op();
      const used = members(m, n);
      if (fill[m] === -1) {
        if (t.record) t.step({ title: `${bits(m, n)}: skip`, line: 11, ...view(m, Object.fromEntries(used.map((i) => [i, "discard" as Tone]))), vars: { mask: bits(m, n), fill: -1 },
          message: `Mask ${bits(m, n)} (${used.map((i) => `nums[${i}]`).join(", ")}: ${used.map((i) => nums[i]).join(" + ")}) was never reached: no order of filling groups uses exactly these numbers. Skip it.` });
        continue;
      }
      const hl: Record<number, Tone> = {}, said: string[] = [];
      let ask: Ask = {};
      for (let i = 0; i < n; i++) {
        if ((m >> i) & 1) continue;
        t.op();
        const s = fill[m] + nums[i];
        if (s <= target) {
          const nx = m | (1 << i), f = s % target;
          if (!ask.ask && asked < 3) { asked++; ask = { ask: { q: `fill[${bits(m, n)}] = ${fill[m]} and nums[${i}] = ${nums[i]}, target ${target}. What is fill[${bits(nx, n)}]?`, ...order(String(f), String(s === target ? s : (s + 1) % target), asked) } }; }
          fill[nx] = f; reached.set(nx, f); hl[i] = "found";
          if (t.record) said.push(`+${nums[i]} (bit ${i}) → ${bits(nx, n)}, fill ${s === target ? `${s}: a group is full, so 0` : s}`);
        } else {
          hl[i] = "miss";
          if (t.record) said.push(`+${nums[i]} (bit ${i}) is ${s} > ${target}, too big`);
        }
      }
      if (t.record) t.step({ ...ask, title: `From ${bits(m, n)}`, key: used.length === 0 || said.some((x) => x.includes("full")), line: said.some((x) => !x.includes("too big")) ? 17 : 15, ...view(m, hl), vars: { mask: bits(m, n), fill: fill[m] },
        message: `Mask ${bits(m, n)}${used.length ? ` (${used.map((i) => `nums[${i}]`).join(", ")})` : " (nothing used yet)"}, open group at ${fill[m]}. ${said.length ? said.join("; ") + "." : "Every number is used."}` });
    }
    const ok = fill[N - 1] === 0;
    t.step({ title: ok ? "Answer true" : "Answer false", line: 18, ...view(N - 1), vars: { answer: String(ok) }, done: ok ? "found" : "notfound",
      message: ok ? `The full mask ${bits(N - 1, n)} was reached with fill 0: every group closed at exactly ${target}. true. ${N} masks × ${n} numbers: O(2ⁿ · n) work.` : `The full mask ${bits(N - 1, n)} ${fill[N - 1] === -1 ? "was never reached" : `ended with an open group at ${fill[N - 1]}`}, so false.` });
  },
};

export const approaches = { buckets, masks };

/**
 * A 1 and then twos, in 3 groups (n = 5, 8, 11, 14 keep the total divisible by 3). Each group must reach an odd
 * target, but only the group with the 1 can be odd, so the answer is false, and the search only finds out late.
 */
export const growth = measureGrowth(
  [{ approach: buckets, slot: 1 }, { approach: masks, slot: 3 }],
  (n) => ({ nums: [1, ...Array(n - 1).fill(2)], k: 3 }),
  [5, 8, 11, 14],
);
