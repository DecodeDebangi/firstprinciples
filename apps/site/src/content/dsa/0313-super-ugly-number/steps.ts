import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number; primes: number[] };
export const example: Input = { n: 8, primes: [2, 5, 7] };
export const fields: InputField[] = [
  { key: "n", label: "n", kind: "number" },
  { key: "primes", label: "primes", kind: "numbers" },
];

const isPrime = (p: number) => { if (p < 2) return false; for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return true; };

export function prepare(raw: Input): Prepared<Input> {
  const { n, primes } = raw;
  if (!Number.isInteger(n) || n < 1 || n > 12) return { error: "Use n from 1 to 12." };
  if (primes.length < 1 || primes.length > 4) return { error: "Use 1 to 4 primes." };
  if (primes.some((p) => !Number.isInteger(p) || p > 30 || !isPrime(p))) return { error: "Use prime numbers up to 30, like 2, 3, 5, 7." };
  if (new Set(primes).size !== primes.length) return { error: "The primes must be distinct." };
  return { input: { n, primes: [...primes].sort((a, b) => a - b) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, k: number) => { if (wrong === right) wrong = String(Number(right) + 1); const o = k % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };

const check: Approach<Input> = {
  id: "check",
  name: "Check every number",
  code: `function nthSuperUglyNumber(n, primes)
    count, x ← 0, 0
    while count < n
        x += 1
        y ← x
        for each p in primes
            while y mod p = 0
                y ← y / p
        if y = 1  // only those primes divide x
            count += 1
    return x
`,
  run({ n, primes }, t) {
    let count = 0, x = 0, asked = 0;
    const found: number[] = [];
    if (t.record) t.step({ title: "Start", line: 2, array: [], vars: { n },
      message: `A super ugly number has no prime factors except ${primes.join(", ")} (1 counts too). Try 1, 2, 3, … : divide out each of those primes as often as possible, and if 1 is left, it's one of them.` });
    while (count < n) {
      x++;
      let y = x;
      for (const p of primes) while (y % p === 0) { t.op(); y /= p; }
      t.op();
      const ok = y === 1;
      if (ok) { count++; found.push(x); }
      let ask: Ask = {};
      if (t.record && asked < 2 && x > 1 && y !== x && !ok) { asked++; ask = { ask: { q: `Is ${x} super ugly with primes ${primes.join(", ")}?`, ...pick("No", "Yes", asked) } }; }
      if (t.record) t.step({ ...ask, title: `${x}: ${ok ? `#${count}` : "no"}`, line: ok ? 10 : 9, array: [...found], tones: ok ? { [found.length - 1]: "found" } : {}, vars: { x, left: y, count },
        message: ok ? `${x} breaks down into ${primes.join(", ")} only: number ${count}.` : `${x} leaves ${y} after dividing out ${primes.join(", ")}: ${y} has another prime factor, so skip it.` });
    }
    if (t.record) t.step({ title: `Answer ${x}`, line: 11, array: [...found], tones: { [n - 1]: "found" }, vars: { answer: x }, done: "found",
      message: `The ${n}th is ${x}, after testing every number up to ${x}. Super ugly numbers thin out fast, so this checks far more numbers than n.` });
  },
};

const pointers: Approach<Input> = {
  id: "pointers",
  name: "One pointer per prime",
  code: `function nthSuperUglyNumber(n, primes)
    ugly ← [1]
    idx ← array of k, all 0  // one per prime
    while length(ugly) < n
        next ← smallest ugly[idx[j]] * primes[j]
        ugly.push(next)
        for j ← 0 to k - 1
            if ugly[idx[j]] * primes[j] = next
                idx[j] += 1
    return ugly.last()
`,
  run({ n, primes }, t) {
    const k = primes.length, ugly = [1], idx = Array(k).fill(0);
    let asked = 0;
    const ptrs = () => Object.fromEntries(primes.map((p, j) => [`×${p}`, idx[j]]));
    const panel = (cands: number[], hl: number | null) => ({ title: "candidates", dense: true, rows: [cands], colLabels: primes.map((p) => `×${p}`), tones: Object.fromEntries(cands.flatMap((c, j) => (c === hl ? [[`0,${j}`, "found" as Tone]] : []))) });
    if (t.record) t.step({ title: "Start", line: 3, array: [...ugly], pointers: ptrs(), grid: panel(primes.map((p) => p), null), vars: {},
      message: `Every super ugly number after 1 is a smaller one times one of ${primes.join(", ")}. So the list is ${k} sorted lists merged: the list ×${primes.join(", the list ×")}. Keep one pointer per prime and repeatedly take the smallest candidate.` });
    while (ugly.length < n) {
      const cands = primes.map((p, j) => { t.op(); return ugly[idx[j]] * p; });
      const next = Math.min(...cands);
      let ask: Ask = {};
      if (t.record && asked < 2 && ugly.length > 2) { asked++; ask = { ask: { q: `The candidates are ${cands.join(", ")}. What's next?`, ...pick(`${next}`, `${Math.max(...cands)}`, asked) } }; }
      ugly.push(next);
      const moved = primes.filter((_, j) => cands[j] === next);
      primes.forEach((_, j) => { if (cands[j] === next) idx[j]++; });
      if (t.record) t.step({ ...ask, title: `#${ugly.length}: ${next}`, key: ugly.length === n, line: 9, array: [...ugly], pointers: ptrs(), tones: { [ugly.length - 1]: "found" }, grid: panel(cands, next), vars: { next },
        message: `Candidates ${cands.map((c, j) => `${ugly[idx[j] - (cands[j] === next ? 1 : 0)]}×${primes[j]} = ${c}`).join(", ")}. The smallest is ${next}. Move the ×${moved.join(" and ×")} pointer${moved.length > 1 ? "s, so the repeat isn't added twice" : ""}.` });
    }
    if (t.record) t.step({ title: `Answer ${ugly[n - 1]}`, line: 10, array: [...ugly], tones: { [n - 1]: "found" }, vars: { answer: ugly[n - 1] }, done: "found",
      message: `The ${n}th is ${ugly[n - 1]}. Each new number looks at k candidates: O(n · k) time and O(n + k) space.` });
  },
};

export const approaches = { check, pointers };

export const growth = measureGrowth(
  [{ approach: check, slot: 1 }, { approach: pointers, slot: 3 }],
  (n) => ({ n, primes: [3, 5, 7] }),
  [4, 8, 12, 16, 20, 24],
);
