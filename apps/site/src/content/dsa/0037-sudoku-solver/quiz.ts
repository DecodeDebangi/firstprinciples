import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "When does the solver go back and change an earlier digit?", options: ["When some blank has no digit left that fits", "After every placement", "When a row is full"], answer: 0, why: "A blank with no options proves an earlier choice was wrong." },
  { q: "Why fill the blank with the fewest options first?", options: ["Fewer branches: a blank with one option is no guess at all", "It's always the top-left blank", "It avoids checking the boxes"], answer: 0, why: "Narrow choices early keep the search tree small and expose dead ends sooner." },
  { q: "Which cells must a digit at row 4, column 7 not repeat?", options: ["Row 4, column 7, and the 3 × 3 box of rows 3–5, columns 6–8", "Only row 4", "Row 4 and column 7"], answer: 0, why: "Each digit appears once per row, column and box." },
];
