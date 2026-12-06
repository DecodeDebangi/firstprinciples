import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can the largest gap never be inside one bucket?", options: ["A bucket is narrower than the average gap, and the largest gap is at least the average", "Buckets are sorted", "Each bucket holds one number"], answer: 0, why: "Numbers in one bucket are less than its width apart, which is no more than the average gap." },
  { q: "Why does each bucket keep only its min and max?", options: ["Gaps that matter run from one bucket's max to the next non-empty bucket's min", "To save time sorting", "The middle numbers are always equal"], answer: 0, why: "Gaps inside a bucket can't be the largest, so its inner numbers don't matter." },
  { q: "Numbers 2, 8, 14 (n = 3). What's the average gap?", options: ["6", "4", "12"], answer: 0, why: "(14 − 2) / (3 − 1) = 6." },
];
