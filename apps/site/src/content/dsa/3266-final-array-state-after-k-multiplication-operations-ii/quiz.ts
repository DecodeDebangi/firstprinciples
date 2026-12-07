import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can't the heap compare values after taking them mod 10⁹ + 7?", options: ["A huge value can become small after the mod, so the wrong number looks smallest", "The mod is too slow", "Heaps can't hold big numbers"], answer: 0, why: "The mod scrambles sizes; the order must use the real values." },
  { q: "big = 10, multiplier = 3, the smallest value is 4. Does the heap loop go on?", options: ["No: 4 × 3 = 12 > 10, so the turns now go round in order", "Yes: 4 < 10", "Only if k is even"], answer: 0, why: "The loop stops once the smallest times the multiplier passes the largest." },
  { q: "After the heap stops, 7 operations are left over 3 numbers. How many times is the first number in the order multiplied?", options: ["3", "2", "7"], answer: 0, why: "Each gets floor(7 / 3) = 2, and the first 7 mod 3 = 1 gets one more." },
];
