import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "There is one balloon, numbered 5. How many coins can you get?", options: ["5", "25", "0"], answer: 0, why: "Both its neighbours are the 1s past the ends: 1 × 5 × 1 = 5." },
  { q: "Balloons [2, 3]. What's the most coins?", options: ["9", "8", "12"], answer: 0, why: "Burst 2 first (1 × 2 × 3 = 6), then 3 (1 × 3 × 1 = 3): 9. The other order gives 6 + 2 = 8." },
  { q: "Why think about the balloon burst last in a range?", options: ["Its neighbours then are the range's ends, which are fixed", "It always earns the most coins", "It is always the largest number"], answer: 0, why: "Everything else in the range is already gone, so its neighbours are known, and the two sides can't affect each other." },
];
