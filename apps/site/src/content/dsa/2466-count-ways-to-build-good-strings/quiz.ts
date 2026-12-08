import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Blocks are 00 and 111. How many strings of length 5 can be built?", options: ["2", "1", "3"], answer: 0, why: "5 = 2 + 3 = 3 + 2: \"00111\" and \"11100\". dp[5] = dp[3] + dp[2] = 1 + 1." },
  { q: "Why is dp[len] = dp[len − zero] + dp[len − one]?", options: ["Every string ends with one block, of zeros or of ones; remove it and a shorter string is left", "Every string starts with zeros", "Each length can be reached only one way"], answer: 0, why: "Grouping strings by their last block splits them into two separate groups, counted by the shorter lengths." },
  { q: "Blocks are 00 and 111. How many strings of length 1 are there?", options: ["0", "1", "2"], answer: 0, why: "Both blocks are longer than 1, so dp[1] = 0: no string has length 1." },
];
