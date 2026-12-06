import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };

export const example: Input = { n: 20 };

export const fields: InputField[] = [{ key: "n", label: "n", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 0 || raw.n > 40) return { error: "Pick n from 0 to 40 so every number fits on screen." };
  return { input: raw };
}

const trial: Approach<Input> = {
  id: "trial",
  name: "Test each number by division",
  code: `function countPrimes(n)
    count ← 0
    for k ← 2 to n - 1
        prime ← true
        d ← 2
        while d × d ≤ k and prime
            if k mod d = 0
                prime ← false
            d += 1
        if prime
            count += 1
    return count
`,
  run({ n }, t) {
    const nums = Array.from({ length: n }, (_, k) => k);
    const tones: Record<number, Tone> = { 0: "discard", 1: "discard" };
    let count = 0;
    t.step({ title: "Start", line: 2, array: nums, tones, vars: { count }, message: `Count the primes below ${n}. Test each k from 2 up: it's prime if no d with d × d ≤ k divides it. (A divider bigger than √k would pair with one smaller than √k.)` });
    for (let k = 2; k < n; k++) {
      let d = 2, prime = true, by = 0;
      while (d * d <= k && prime) { t.op(); if (k % d === 0) { prime = false; by = d; } d++; }
      if (prime) count++;
      tones[k] = prime ? "settled" : "discard";
      t.step({ title: `Test ${k}`, line: prime ? 11 : 8, array: nums, pointers: { k }, tones: { ...tones, [k]: prime ? "found" : "miss" }, vars: { k, count },
        message: prime ? `${k}: no divider up to √${k}, so it's prime. count = ${count}.` : `${k} = ${by} × ${k / by}: not prime.` });
    }
    t.step({ title: "Answer", line: 12, array: nums, tones, vars: { answer: count }, done: "found", message: `${count} primes below ${n}. Each test costs up to √k divisions: O(n√n) in all.` });
  },
};

const sieve: Approach<Input> = {
  id: "sieve",
  name: "Sieve of Eratosthenes",
  code: `function countPrimes(n)
    if n < 3
        return 0
    isPrime ← array of n, all true
    isPrime[0], isPrime[1] ← false, false
    p ← 2
    while p × p < n
        if isPrime[p]
            for m ← p × p to n - 1 step p
                isPrime[m] ← false
        p += 1
    return how many isPrime[k] are true
`,
  run({ n }, t) {
    const nums = Array.from({ length: n }, (_, k) => k);
    if (n < 3) {
      t.step({ title: "Answer", line: 3, array: nums, vars: { answer: 0 }, done: "found", message: `No primes are below ${n}: the smallest prime is 2.` });
      return;
    }
    const isPrime = Array(n).fill(true);
    isPrime[0] = isPrime[1] = false;
    t.op(n);
    const tones = (): Record<number, Tone> => Object.fromEntries(nums.filter((k) => !isPrime[k]).map((k) => [k, "discard" as Tone]));
    t.step({ title: "Start", line: 5, array: nums, tones: tones(), vars: {}, message: "Assume every number is prime, then cross out the multiples of each prime. Whatever survives is prime. 0 and 1 aren't." });
    for (let p = 2; p * p < n; p++) {
      t.op();
      if (!isPrime[p]) {
        t.step({ ask: { q: `p = ${p}. Cross out its multiples?`, options: ["No: it's already crossed out, so its multiples are too", `Yes, from ${p * p}`], answer: 0 },
          title: `Skip ${p}`, line: 8, array: nums, pointers: { p }, tones: { ...tones(), [p]: "miss" }, vars: { p },
          message: `${p} is crossed out, so it isn't prime. Its multiples were already crossed out by its prime factors.` });
        continue;
      }
      const crossed: number[] = [];
      for (let m = p * p; m < n; m += p) { t.op(); if (isPrime[m]) crossed.push(m); isPrime[m] = false; }
      const tn = tones();
      for (const m of crossed) tn[m] = "miss";
      t.step({ ask: { q: `p = ${p} is still standing. Where does crossing out start?`, options: [`At ${p * p}`, `At ${2 * p}`, `At ${p + 1}`].filter((o, k, a) => a.indexOf(o) === k), answer: 0 },
        title: `Cross ${p}s`, line: 10, array: nums, pointers: { p }, tones: { ...tn, [p]: "found" }, vars: { p },
        message: `${p} is prime. Cross out ${p * p}, ${p * p + p}, ... (${crossed.length ? crossed.join(", ") : "none left"}). Smaller multiples like ${2 * p} were already crossed out by smaller primes.` });
    }
    const count = isPrime.filter(Boolean).length;
    t.op(n);
    t.step({ title: "Answer", line: 12, array: nums, tones: Object.fromEntries(nums.map((k) => [k, (isPrime[k] ? "settled" : "discard") as Tone])), vars: { answer: count }, done: "found",
      message: `Once p × p reaches ${n}, every non-prime below ${n} has been crossed out. ${count} numbers survive. O(n log log n) work: barely more than O(n).` });
  },
};

export const approaches = { trial, sieve };

export const growth = measureGrowth(
  [{ approach: trial, slot: 1 }, { approach: sieve, slot: 2 }],
  (n) => ({ n }),
  [50, 200, 500, 1000, 2000, 4000],
);
