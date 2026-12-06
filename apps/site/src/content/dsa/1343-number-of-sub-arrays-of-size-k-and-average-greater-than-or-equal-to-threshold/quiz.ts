import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "k = 3, threshold = 4. Which sums pass?", options: ["12 or more", "4 or more", "More than 12"], answer: 0, why: "An average of at least 4 over 3 numbers is a sum of at least 12." },
  { q: "Window sum 11; slide by adding 2 and dropping 1. New sum?", options: ["12", "14", "10"], answer: 0, why: "11 + 2 - 1 = 12." },
  { q: "Why compare sums instead of averages?", options: ["It avoids division and fractions", "Averages can't be compared", "Sums are smaller"], answer: 0, why: "sum ≥ k × threshold is the same test with whole numbers only." },
];
