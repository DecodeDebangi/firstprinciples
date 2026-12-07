import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "n = 5, k = 3, path = [1]. What is the biggest number the loop may try next?", options: ["4", "5", "3"], answer: 0, why: "2 more are needed, so the next can be at most 5 − 2 + 1 = 4, leaving 5 for the last." },
  { q: "Why does each call start its loop after the last number chosen?", options: ["So every combination is built in increasing order, exactly once", "To make the recursion faster to write", "Because numbers can't repeat in a path otherwise"], answer: 0, why: "Increasing order gives each set one way to be built." },
  { q: "How many combinations of 2 from 1 to 5 are there?", options: ["10", "20", "25"], answer: 0, why: "C(5, 2) = 5 × 4 / 2 = 10." },
];
