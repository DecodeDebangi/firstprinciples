import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many times does \"aa\" appear as a subsequence of \"aaa\"?", options: ["3", "2", "1"], answer: 0, why: "Choose any 2 of the 3 positions: 0 and 1, 0 and 2, or 1 and 2." },
  { q: "s[i] ≠ t[j]. What is dp[i][j]?", options: ["dp[i + 1][j]", "dp[i + 1][j + 1]", "0"], answer: 0, why: "The letter can't be used for t[j], so it can only be skipped." },
  { q: "t is longer than s. What's the answer?", options: ["0", "1", "It depends on the letters"], answer: 0, why: "There aren't enough letters in s to spell t." },
];
