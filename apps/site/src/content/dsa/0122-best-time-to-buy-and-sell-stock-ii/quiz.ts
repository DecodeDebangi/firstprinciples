import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Prices [1, 4, 2, 7]. What's the most profit?", options: ["8", "6", "5"], answer: 0, why: "Rises of 3 (1 → 4) and 5 (2 → 7) add up to 8." },
  { q: "Prices [1, 2, 3, 4]. Is buying at 1 and selling at 4 the same as collecting each rise?", options: ["Yes: both give 3", "No: each rise gives more", "No: one trade gives more"], answer: 0, why: "4 - 1 = 3 = 1 + 1 + 1, the sum of the daily rises." },
  { q: "Prices [5, 4, 3]. What's the most profit?", options: ["0", "-1", "2"], answer: 0, why: "There are no rises, so the best is not to trade at all." },
];
