import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why is it safe to keep only the k smallest partial sums after each row?", options: ["Every later row adds at least its smallest number to every sum, so the order among sums can't let a dropped one back in", "Bigger sums are never valid", "k sums always fit in memory"], answer: 0, why: "If k sums are already smaller, they stay smaller after adding any next row's first number." },
  { q: "Kept sums [3, 5], next row [1, 4]. What are the two smallest new sums?", options: ["4 and 6", "4 and 7", "6 and 9"], answer: 0, why: "3 + 1 = 4 and 5 + 1 = 6; 3 + 4 = 7 is third." },
  { q: "With 3 rows of 4 numbers, how many totals are there in all?", options: ["64", "12", "81"], answer: 0, why: "4 choices per row: 4 × 4 × 4." },
];
