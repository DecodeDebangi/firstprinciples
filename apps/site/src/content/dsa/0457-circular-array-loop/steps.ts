import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { nums: number[] };

export const example: Input = { nums: [1, -2, 1, 2, 2, 3] };

export const fields: InputField[] = [{ key: "nums", label: "nums (no zeros)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.nums;
  if (!v.length) return { error: "Give at least one number." };
  if (v.length > 10) return { error: "Use at most 10 numbers so the animation fits." };
  if (v.includes(0)) return { error: "Every number must be non-zero: it says how far to jump." };
  return { input: raw };
}

const step = (a: number[], i: number) => (((i + a[i]) % a.length) + a.length) % a.length;
const arrows = (a: number[]) => a.map((_, i) => `→${step(a, i)}`);

const walkEach: Approach<Input> = {
  id: "walk",
  name: "Walk n jumps from every start",
  code: `function circularArrayLoop(nums)
    for each start s
        cur ← s
        repeat n times
            nxt ← next(cur)
            if nxt turns back or nxt = cur
                stop this start  // can't be a loop
            cur ← nxt
        if all n jumps were fine
            return true  // stuck in a loop
    return false

next(i) = (i + nums[i]) wrapped into 0 .. n - 1
`,
  run({ nums }, t) {
    const n = nums.length;
    t.step({ title: "Start", line: 2, array: nums, labels: arrows(nums), vars: {}, message: "\"Turns back\" means nums[nxt] has the other sign from nums[s]. Under each number: where a jump from it lands, wrapping round the ends. A loop must go one way only and visit more than one spot. Walking n jumps without breaking those rules means you're going round a loop." });
    for (let s = 0; s < n; s++) {
      let cur = s, ok = true, jumps = 0, why = "";
      const path = [s];
      for (let k = 0; k < n; k++) {
        t.op();
        const nx = step(nums, cur);
        if (Math.sign(nums[nx]) !== Math.sign(nums[s])) { ok = false; why = `${nums[nx]} at ${nx} goes the other way`; break; }
        if (nx === cur) { ok = false; why = `${cur} jumps to itself`; break; }
        cur = nx; jumps++; path.push(cur);
      }
      const tones: Record<number, Tone> = Object.fromEntries(path.map((p) => [p, (ok ? "found" : "compare") as Tone]));
      t.step({ title: ok ? `Loop from ${s}` : `Start ${s} fails`, line: ok ? 10 : 7, array: nums, labels: arrows(nums), pointers: { s }, tones: { ...tones, [s]: ok ? "found" : "miss" }, vars: { start: s, jumps },
        message: ok ? `From ${s}: ${path.join(" → ")}. ${n} jumps in one direction with no self-jump: this is a loop.` : `From ${s}: ${path.join(" → ")}, then ${why}. Not a loop from here.` });
      if (ok) { t.step({ title: "Answer", line: 10, array: nums, labels: arrows(nums), tones, vars: { answer: true }, done: "found", message: "true. Each start can take n jumps, so the worst case is O(n²)." }); return; }
    }
    t.step({ title: "Answer", line: 11, array: nums, labels: arrows(nums), vars: { answer: false }, done: "notfound", message: "false: no start leads into a valid loop. Every start cost up to n jumps: O(n²)." });
  },
};

const floyd: Approach<Input> = {
  id: "floyd",
  name: "Slow and fast, clearing dead paths",
  code: `function circularArrayLoop(nums)
    for each start i with nums[i] ≠ 0
        slow ← i, fast ← next(i)
        while fast and next(fast) go nums[i]'s way
            if slow = fast
                if slow ≠ next(slow)
                    return true
                stop
            slow ← next(slow)
            fast ← next(next(fast))
        set nums to 0 along the path from i
    return false
`,
  run({ nums: input }, t) {
    const a = [...input], n = a.length;
    const dead: Record<number, Tone> = {};
    let asked = 0;
    const lab = () => a.map((x, i) => (x === 0 ? "dead" : `→${step(a, i)}`));
    const same = (x: number, d: number) => x * d > 0;
    t.step({ title: "Start", line: 2, array: [...a], labels: lab(), vars: {}, message: "From each start, run a slow pointer (one jump) and a fast one (two jumps) while both keep going the same way. If they meet on a spot that doesn't jump to itself, it's a loop. Otherwise the path is dead: set it to 0 so no later start walks it again." });
    for (let i = 0; i < n; i++) {
      if (a[i] === 0) continue;
      const d = a[i];
      let slow = i, fast = step(a, i);
      t.op();
      while (same(a[fast], d) && same(a[step(a, fast)], d)) {
        t.op(3);
        if (slow === fast) {
          if (slow !== step(a, slow)) {
            t.step({ title: "Meet", line: 7, array: [...a], labels: lab(), pointers: { slow, fast }, tones: { ...dead, [slow]: "found" }, vars: { answer: true }, done: "found", message: `slow and fast meet at ${slow}, which doesn't jump to itself: a loop, all in one direction. true.` });
            return;
          }
          break;
        }
        const ns = step(a, slow), nf = step(a, step(a, fast));
        const opts = [...new Set([String(nf), String(step(a, fast)), String(ns)])];
        let ask: { ask?: { q: string; options: string[]; answer: number } } = {};
        if (asked < 2 && opts.length > 1) { asked++; const ord = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `slow is at ${slow}, fast at ${fast}. Where does fast land after two jumps?`, options: ord, answer: ord.indexOf(String(nf)) } }; }
        slow = ns; fast = nf;
        t.step({ ...ask, title: `Move ${slow}, ${fast}`, line: 10, array: [...a], labels: lab(), pointers: slow === fast ? { "slow = fast": slow } : { slow, fast }, tones: { ...dead, [slow]: "side-a", [fast]: "side-b" }, vars: { start: i, slow, fast },
          message: `slow jumps once to ${slow}; fast jumps twice to ${fast}.${slow === fast ? " They meet." : ""}` });
      }
      if (slow === fast && slow !== step(a, slow) && same(a[slow], d)) {
        t.step({ title: "Meet", line: 7, array: [...a], labels: lab(), pointers: { slow }, tones: { ...dead, [slow]: "found" }, vars: { answer: true }, done: "found", message: `They meet at ${slow}: a loop. true.` });
        return;
      }
      const path: number[] = [];
      let j = i;
      while (same(a[j], d)) { t.op(); const k = step(a, j); path.push(j); a[j] = 0; dead[j] = "discard"; j = k; }
      t.step({ title: `Clear from ${i}`, line: 11, array: [...a], labels: lab(), pointers: { i }, tones: dead, vars: { start: i, cleared: path.length },
        message: `From ${i}, the walk changes direction or hits a dead spot, so no loop passes here. Set ${path.join(", ")} to 0: any later walk that reaches them stops at once.` });
    }
    t.step({ title: "Answer", line: 12, array: [...a], labels: lab(), tones: dead, vars: { answer: false }, done: "notfound", message: "false. Every spot was cleared at most once, so the total work is O(n)." });
  },
};

export const approaches = { walk: walkEach, floyd };

export const growth = measureGrowth(
  [{ approach: walkEach, slot: 1 }, { approach: floyd, slot: 2 }],
  (n) => ({ nums: Array.from({ length: n }, (_, i) => (i === n - 1 ? -1 : 1)) }),
  [8, 16, 32, 64, 128],
);
