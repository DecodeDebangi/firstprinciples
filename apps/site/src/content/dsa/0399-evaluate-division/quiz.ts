import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "a / b = 3 and b / c = 5. What is c / a?", options: ["1/15", "15", "5/3"], answer: 0, why: "a / c = 3 · 5 = 15, so c / a is its reciprocal, 1/15." },
  { q: "The equation a / b = 4 becomes which arrows?", options: ["a → b worth ×4 and b → a worth ×1/4", "Only a → b worth ×4", "a → b and b → a, both worth ×4"], answer: 0, why: "Going the other way divides instead of multiplies." },
  { q: "In the union-find, x = 6 × root and y = 2 × root. What is x / y?", options: ["3", "12", "1/3"], answer: 0, why: "x / y = (6 · root) / (2 · root) = 6 / 2 = 3." },
];
