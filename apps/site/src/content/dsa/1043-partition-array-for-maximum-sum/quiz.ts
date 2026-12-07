import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "arr = [1, 5, 2], k = 3. What's the biggest total?", options: ["15", "8", "10"], answer: 0, why: "One piece of all three: every number becomes 5, for 15." },
  { q: "What's the answer when k = 1?", options: ["The sum of the array", "The largest number times n", "0"], answer: 0, why: "Every piece is a single number, so nothing changes." },
  { q: "dp[1] = 4, and the next two numbers are 3 and 8. As one piece, what do they offer dp[3]?", options: ["20", "15", "12"], answer: 0, why: "Both become 8: dp[1] + 8 × 2 = 4 + 16 = 20." },
];
