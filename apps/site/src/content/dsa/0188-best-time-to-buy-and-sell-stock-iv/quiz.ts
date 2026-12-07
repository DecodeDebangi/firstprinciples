import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "k = 1, prices [2, 9, 1, 6]. What's the best profit?", options: ["7", "12", "5"], answer: 0, why: "With one trade, the best is 2 → 9 = 7. Two trades would give 7 + 5 = 12." },
  { q: "Why does the last trade build on row t - 1?", options: ["Everything before it used at most t - 1 trades", "Row t isn't filled yet", "Because trades can't overlap"], answer: 0, why: "If the last of at most t trades is fixed, the earlier ones are at most t - 1." },
  { q: "What does buy hold in the running version?", options: ["The best f[t - 1][i] - p[i] over earlier days i", "The lowest price so far", "The number of trades left"], answer: 0, why: "Selling on day j earns that value plus p[j], so only its maximum matters." },
];
