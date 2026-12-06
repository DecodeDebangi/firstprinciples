import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What do all cells on one diagonal share?", options: ["The same r + c", "The same r − c", "The same row"], answer: 0, why: "Moving down-left adds 1 to r and takes 1 from c, so r + c stays the same." },
  { q: "Going up-right at the top-right corner, where does the walk go?", options: ["Down one row, then down-left", "Right one column", "Back to (0, 0)"], answer: 0, why: "The right edge is checked first: past the last column, the only way on is down." },
  { q: "Why check the right edge before the top edge when going up?", options: ["At the top-right corner, stepping right would leave the grid", "The top edge never matters", "It's faster"], answer: 0, why: "At the corner both edges apply, and only stepping down stays inside." },
];
