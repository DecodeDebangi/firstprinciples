import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is trib(6)?", options: ["13", "11", "24"], answer: 0, why: "0, 1, 1, 2, 4, 7, 13: trib(6) = 2 + 4 + 7 = 13." },
  { q: "How many earlier numbers does each new Tribonacci number need?", options: ["3", "2", "All of them"], answer: 0, why: "Each is the sum of the three just before it, so three running numbers are enough." },
  { q: "Why is the plain recursion exponential?", options: ["Each call makes three more, and the same numbers are recomputed", "Addition is slow", "It recurses with negative n"], answer: 0, why: "The calls branch three ways and overlap heavily, so the tree grows by about 1.84 per level of n." },
];
