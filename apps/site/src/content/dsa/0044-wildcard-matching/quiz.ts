import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Does the pattern \"*\" match the empty string?", options: ["Yes", "No"], answer: 0, why: "* can match a run of no letters." },
  { q: "Does \"a?c\" match \"abbc\"?", options: ["No", "Yes"], answer: 0, why: "? matches exactly one letter, so \"a?c\" only matches three-letter strings." },
  { q: "p[j] is a *. Which cells decide dp[i][j]?", options: ["dp[i][j + 1] and dp[i + 1][j]", "dp[i + 1][j + 1] only", "dp[i + 1][j + 1] and dp[i][j + 1]"], answer: 0, why: "Taking nothing moves on in the pattern (j + 1); taking a letter moves on in s and stays on the * (i + 1)." },
];
