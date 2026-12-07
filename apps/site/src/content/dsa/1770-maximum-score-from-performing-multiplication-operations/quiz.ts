import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [2, 5], multipliers = [3]. What's the best score?", options: ["15", "6", "21"], answer: 0, why: "One turn: 5 × 3 = 15 from the end beats 2 × 3 = 6 from the start." },
  { q: "nums has 8 numbers. After 3 turns, 1 of them from the left, which index is the next number on the right?", options: ["5", "6", "4"], answer: 0, why: "2 turns took from the right, removing indexes 7 and 6, so the right end is 8 - 1 - 2 = 5." },
  { q: "Why is the table m × m rather than n × n?", options: ["Turns used and turns from the left fix both ends", "Only the first m numbers can ever be used", "n is always smaller than m"], answer: 0, why: "Both are at most m, and together they say exactly which numbers are left at each end." },
];
