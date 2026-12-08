import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Strings \"0\", \"1\", \"01\" with at most 1 zero and 1 one. What's the most you can pick?", options: ["2", "1", "3"], answer: 0, why: "\"0\" and \"1\" together use one of each; \"01\" alone also uses both, so it's worse." },
  { q: "Why does the table loop go down in both a and b?", options: ["So the cell it reads doesn't already include this string", "Because the answer is in the top-left corner", "To save memory"], answer: 0, why: "dp[a − z][b − o] is at a smaller budget; going down, it hasn't been updated for this string yet, so the string is used at most once." },
  { q: "What does dp[a][b] mean?", options: ["The most strings (seen so far) that fit in a zeros and b ones", "The number of strings with a zeros and b ones", "Whether exactly a zeros and b ones can be used"], answer: 0, why: "It's a budget, not an exact amount, which is why every cell starts at 0 rather than only dp[0][0]." },
];
