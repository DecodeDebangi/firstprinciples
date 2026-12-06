import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Heading right along the top row, the next cell is outside the grid. Which way next?", options: ["Down", "Left", "Up"], answer: 0, why: "A spiral turns right: right, down, left, up, repeat." },
  { q: "A 3 × 4 grid and a list of 9 values. How many cells stay -1?", options: ["3", "0", "9"], answer: 0, why: "12 cells, 9 filled." },
  { q: "Why does 'already filled' also trigger a turn?", options: ["It marks the edge of the inner ring", "Filled cells must be overwritten", "To skip -1 cells"], answer: 0, why: "After the first lap, the outer ring is the wall." },
];
