import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Rows 1 and 4 both have one 1. Which is weaker?", options: ["Row 1: ties go to the smaller index", "Row 4", "Neither"], answer: 0, why: "Equal strength is broken by row index." },
  { q: "Why can binary search count a row's 1s?", options: ["All 1s come before all 0s, so it finds the first 0", "Rows are short", "1s are rare"], answer: 0, why: "The row is sorted, from 1s to 0s." },
  { q: "Why a max-heap to keep the k weakest?", options: ["Its top is the strongest kept row, the one to throw out", "It sorts rows by index", "To find the strongest row overall"], answer: 0, why: "Like keeping the k smallest numbers: evict the biggest." },
];
