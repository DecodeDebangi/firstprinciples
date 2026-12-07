import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is the longest palindromic subsequence of \"xaybyz\"?", options: ["3", "5", "1"], answer: 0, why: "\"yby\" works. Only y appears twice, so a palindrome can have at most one pair plus a middle letter." },
  { q: "A range starts and ends with the same letter, and the best inside it is 2. What is its answer?", options: ["4", "3", "2"], answer: 0, why: "The two matching ends wrap the best palindrome inside: 2 + 2 = 4." },
  { q: "Why is the table filled from the last row up?", options: ["dp[i][j] needs dp[i + 1][…], the row below", "The answer sits in the last row", "It avoids reading past the end of s"], answer: 0, why: "Each range reads shorter ranges that start one letter later, so those rows must be done first." },
];
