import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In the sieve, why start crossing out p's multiples at p × p?", options: ["Smaller multiples have a smaller prime factor that already crossed them out", "p × p is the first prime", "To save memory"], answer: 0, why: "For example 2 × 5 = 10 was crossed out when p was 2." },
  { q: "When can the sieve stop picking new p?", options: ["Once p × p is at least n", "Once p reaches n", "After the first 10 primes"], answer: 0, why: "Any non-prime below n has a factor whose square is below n, so it's already crossed out." },
  { q: "Why does testing k only need dividers up to √k?", options: ["Dividers come in pairs, and one of each pair is at most √k", "Bigger dividers are always prime", "√k is always a divider"], answer: 0, why: "If k = a × b with a ≤ b, then a × a ≤ k." },
  { q: "How many primes are below 10?", options: ["4", "5", "3"], answer: 0, why: "2, 3, 5 and 7." },
];
