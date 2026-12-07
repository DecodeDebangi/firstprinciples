import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A queen sits at row 1, column 3. Which of these squares does it attack along a diagonal?", options: ["Row 3, column 1", "Row 3, column 2", "Row 2, column 1"], answer: 0, why: "1 + 3 = 4 and 3 + 1 = 4: same r + c, the same ↙ diagonal." },
  { q: "What does place(r) return when r = n?", options: ["1: every row has a queen, so this is one way", "0", "n"], answer: 0, why: "Reaching past the last row means a full, valid board." },
  { q: "How many ways are there for n = 4?", options: ["2", "4", "0"], answer: 0, why: "Columns 1 3 0 2 and 2 0 3 1." },
];
