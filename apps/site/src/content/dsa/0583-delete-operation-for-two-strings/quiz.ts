import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many deletions make \"seat\" and \"eat\" equal?", options: ["1", "2", "3"], answer: 0, why: "Delete the s from \"seat\"; \"eat\" is already the longest common subsequence." },
  { q: "The words have lengths 5 and 4 and their longest common subsequence has 3 letters. How many deletions?", options: ["3", "2", "6"], answer: 0, why: "m + n − 2 × LCS = 5 + 4 − 6 = 3: every letter not in the kept subsequence goes." },
  { q: "What is dp[i][0]?", options: ["i: every one of the first i letters of a must go", "0", "1"], answer: 0, why: "Against an empty prefix of b, the only way to match is to delete all i letters." },
];
