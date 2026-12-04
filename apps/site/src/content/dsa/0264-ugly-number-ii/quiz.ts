import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Is 14 an ugly number?", options: ["No: 7 is a factor", "Yes", "Only for n > 10"], answer: 0, why: "14 = 2 × 7." },
  { q: "The candidates are 6, 6 and 10. What happens?", options: ["Append 6 and advance both pointers that gave it", "Append 6 twice", "Append 10"], answer: 0, why: "Advancing both avoids a repeat." },
  { q: "Why can three pointers replace the heap?", options: ["There are only three lists to merge", "Heaps are slow", "The numbers are small"], answer: 0, why: "Picking the smallest of three needs no heap." },
  { q: "What is the 10th ugly number?", options: ["12", "10", "15"], answer: 0, why: "1, 2, 3, 4, 5, 6, 8, 9, 10, 12." },
];
