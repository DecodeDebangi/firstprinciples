import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can't a plain window count sums of exactly goal?", options: ["Zeros let many starts give the same sum, so there's no single place to shrink to", "The numbers are too small", "Windows can't hold zeros"], answer: 0, why: "Exactly-goal runs for one end can start at several places." },
  { q: "atMost(2) = 14 and atMost(1) = 10. How many runs sum to exactly 2?", options: ["4", "24", "10"], answer: 0, why: "Runs with sum ≤ 2 minus runs with sum ≤ 1 leaves those with sum 2." },
  { q: "Total so far 3, goal 2. Which earlier totals mark a run ending here?", options: ["Totals of 1", "Totals of 2", "Totals of 5"], answer: 0, why: "3 - 1 = 2: the numbers after that point add to the goal." },
];
