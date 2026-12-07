import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Grid rows 0 1 / 0 0 (1 is a rock). How many paths reach the bottom-right?", options: ["1", "2", "0"], answer: 0, why: "Going right first hits the rock, so the only path goes down, then right." },
  { q: "The top-left cell is a rock. How many paths are there?", options: ["0", "1", "It depends on the rest of the grid"], answer: 0, why: "Every path starts in that cell, so none can begin." },
  { q: "row = [1, 2, 0, 3] holds the row above. The next row is 0 0 1 0. What is row after it?", options: ["1 3 0 3", "1 3 0 6", "1 2 0 3"], answer: 0, why: "row[0] keeps 1; row[1] = 2 + 1 = 3; row[2] is a rock, 0; row[3] = 3 + 0 = 3." },
];
