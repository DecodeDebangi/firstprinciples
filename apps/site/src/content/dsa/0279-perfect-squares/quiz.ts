import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What's the fewest squares that add up to 12?", options: ["3", "4", "2"], answer: 0, why: "4 + 4 + 4. Taking 9 first leaves 3, which needs 1 + 1 + 1: four in total." },
  { q: "Which entries does dp[10] look at?", options: ["dp[9], dp[6] and dp[1]", "dp[9] and dp[8]", "Every dp[a] for a < 10"], answer: 0, why: "The squares up to 10 are 1, 4 and 9, so it reads dp[10 − 1], dp[10 − 4] and dp[10 − 9]." },
  { q: "Why does the table take O(n√n) time?", options: ["Each of the n amounts tries about √n squares", "It sorts the squares first", "Each amount looks at every smaller amount"], answer: 0, why: "There are about √a squares no bigger than a, and n amounts to fill." },
];
