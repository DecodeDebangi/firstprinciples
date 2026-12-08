import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many ways can \"12\" be decoded?", options: ["2", "1", "3"], answer: 0, why: "1 2 (AB) and 12 (L)." },
  { q: "How many ways can \"30\" be decoded?", options: ["0", "1", "2"], answer: 0, why: "0 alone is no letter, and 30 is over 26, so there is no reading at all." },
  { q: "Why is dp[0] set to 1?", options: ["The empty prefix has exactly one decoding, so a first letter made of two digits counts once", "To avoid dividing by zero", "Because the first digit is never 0"], answer: 0, why: "dp[2] adds dp[0] when the first two digits form one letter; that reading must count as 1." },
  { q: "Which two-digit pieces can be one letter?", options: ["10 to 26", "1 to 26", "00 to 26"], answer: 0, why: "A piece can't start with 0, so 01 to 09 are out; above 26 there are no letters." },
];
