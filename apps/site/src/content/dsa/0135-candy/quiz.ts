import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Ratings [3, 2, 1]. How many candies in total?", options: ["6", "3", "5"], answer: 0, why: "A falling slope needs 3, 2, 1 from the left: 6 in total." },
  { q: "Ratings [2, 2, 2]. How many candies in total?", options: ["3", "6", "4"], answer: 0, why: "Equal neighbours impose no rule, so everyone gets 1." },
  { q: "Why does the right-to-left pass use max(c[i], c[i + 1] + 1)?", options: ["So the left rule met in the first pass still holds", "To make the total as large as possible", "Because ratings can be negative"], answer: 0, why: "The kid may already need more for their left neighbour; max keeps that while meeting the right rule." },
];
