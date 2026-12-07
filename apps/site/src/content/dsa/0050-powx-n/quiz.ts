import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "x^9 = ?, given half = x^4", options: ["half × half × x", "half × half", "half × x"], answer: 0, why: "9 is odd: x⁴ · x⁴ · x." },
  { q: "How many calls does power(x, 16) make, counting itself?", options: ["6: 16, 8, 4, 2, 1, 0", "16", "4"], answer: 0, why: "Each call halves the power until 0." },
  { q: "What is 2 to the power −2?", options: ["0.25", "−4", "4"], answer: 0, why: "A negative power is one over the positive power: 1 / 4." },
];
