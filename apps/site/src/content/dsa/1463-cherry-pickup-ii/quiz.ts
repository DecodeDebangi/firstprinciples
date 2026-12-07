import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The grid is one row: 1 2. How many cherries do the robots collect?", options: ["3", "2", "1"], answer: 0, why: "A starts on the 1 and B on the 2, and that's the bottom row already." },
  { q: "Both robots stand on a cell with 4 cherries. How many does it add?", options: ["4", "8", "0"], answer: 0, why: "A shared cell's cherries are picked up once." },
  { q: "Why is (row, A's column, B's column) enough to describe the state?", options: ["The robots move down together, so they're always on the same row", "Each robot can only stay in its own half", "The cherries never change"], answer: 0, why: "Both move one row per step, so one row number covers both, and the best finish depends only on where they stand." },
];
