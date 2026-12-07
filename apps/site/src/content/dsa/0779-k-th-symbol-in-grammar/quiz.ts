import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Symbol 7 of row 5 comes from which symbol of row 4?", options: ["Symbol 4", "Symbol 3", "Symbol 7"], answer: 0, why: "Each symbol j makes positions 2j - 1 and 2j; 7 = 2 × 4 - 1, so its parent is ceil(7 / 2) = 4." },
  { q: "The parent symbol is 1 and k is even. What is the symbol?", options: ["0", "1"], answer: 0, why: "An even k is the second of its pair, which flips the parent: 1 becomes 10, and the second symbol is 0." },
  { q: "Why not just build row n?", options: ["Row n has 2^(n - 1) symbols", "The rule changes in later rows", "Rows can't be stored as strings"], answer: 0, why: "Rows double each time; row 30 has over 500 million symbols." },
];
