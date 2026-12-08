import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The row 1 0 0 1: how many 0s must be flipped to join the two islands?", options: ["2", "3", "1"], answer: 0, why: "The two 1s are 3 steps apart, and the 2 cells between them are water." },
  { q: "Why does the search start from every cell of the first island at once?", options: ["The nearest crossing can start from any of its cells", "So the island is flooded faster", "Because one cell would never reach the other island"], answer: 0, why: "Rings grown from the whole island measure the distance from the island, not from one chosen cell." },
  { q: "A cell in ring 2 sits next to land that isn't the first island. What's the answer?", options: ["2", "3", "1"], answer: 0, why: "Ring 2 cells are 2 flips from the first island, and the step onto the other island needs no flip." },
];
