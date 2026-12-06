import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many 10-letter windows does a 16-letter strand have?", options: ["7", "6", "16"], answer: 0, why: "Starts 0 to 6: n - 10 + 1." },
  { q: "A window shows up three times. How often is it in the answer?", options: ["Once", "Twice", "Three times"], answer: 0, why: "The result is a set, so each repeated window is listed once." },
  { q: "Why is the set approach O(n) even though it builds 10-letter strings?", options: ["10 is a fixed size, so each window costs constant work", "Strings are free", "It skips windows"], answer: 0, why: "Constant-size work per window adds up to O(n)." },
];
