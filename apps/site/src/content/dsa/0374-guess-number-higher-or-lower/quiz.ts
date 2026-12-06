import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "guess(mid) returns −1. What does that mean?", options: ["mid is too high: search below it", "mid is too low", "mid is the pick"], answer: 0, why: "−1 means the pick is lower than your guess." },
  { q: "About how many guesses does halving need for n = 1000?", options: ["10", "100", "500"], answer: 0, why: "2¹⁰ = 1024, so about 10 halvings." },
  { q: "Why can lo + hi overflow on LeetCode?", options: ["n can be near 2³¹, so the sum passes the 32-bit limit", "lo can be negative", "It can't"], answer: 0, why: "Use lo + (hi − lo) / 2 instead." },
];
