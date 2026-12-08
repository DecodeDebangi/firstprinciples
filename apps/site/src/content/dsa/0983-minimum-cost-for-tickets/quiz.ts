import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A 7-day pass ends on day 10. Which entry does it build on?", options: ["dp[3]", "dp[4]", "dp[9]"], answer: 0, why: "It covers days 4 to 10, so everything up to day 3 had to be covered before it: dp[10 − 7]." },
  { q: "What is dp[d] on a day you don't travel?", options: ["dp[d − 1]", "0", "dp[d − 1] + the 1-day price"], answer: 0, why: "Nothing new needs covering, so the cost so far stays the same." },
  { q: "Travel days [1, 2, 3], prices 1-day 3, 7-day 7, 30-day 20. What's the least you can pay?", options: ["7", "9", "6"], answer: 0, why: "One 7-day pass covers all three days for 7; three 1-day passes cost 9." },
];
