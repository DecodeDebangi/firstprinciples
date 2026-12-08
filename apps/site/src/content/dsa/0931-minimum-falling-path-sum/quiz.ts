import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A cell holds 4 and the best falls to the three cells above it are 7, 3 and 9. What's the best fall to this cell?", options: ["7", "11", "13"], answer: 0, why: "4 + min(7, 3, 9) = 4 + 3." },
  { q: "Which cells can a fall reach (2, 0) from?", options: ["(1, 0) and (1, 1)", "(1, 0) only", "(1, -1), (1, 0) and (1, 1)"], answer: 0, why: "It comes from directly above or diagonally above; column −1 is outside the grid." },
  { q: "Why is O(n) extra space enough?", options: ["Each row only needs the best falls of the row above", "The answer is in the first row", "Only one column is used"], answer: 0, why: "Once a row is done, the rows above it are never read again." },
];
