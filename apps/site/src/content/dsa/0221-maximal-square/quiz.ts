import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A cell holds 1. The cell above has 2, the one to the left 3, and the one up-left 2. What's its value?", options: ["3", "4", "2"], answer: 0, why: "1 + min(2, 3, 2) = 3: a 3 × 3 square ends here." },
  { q: "What does dp[r][c] hold?", options: ["The side of the biggest all-1 square whose bottom-right corner is (r, c)", "The area of the biggest square so far", "The number of 1s above and to the left"], answer: 0, why: "Fixing the corner is what lets each cell be built from its three neighbours." },
  { q: "The biggest value in the table is 4. What's the answer?", options: ["16", "4", "8"], answer: 0, why: "The table stores sides; the area is 4 × 4." },
];
