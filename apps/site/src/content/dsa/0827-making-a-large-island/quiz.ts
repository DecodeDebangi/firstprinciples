import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A 0 touches island A (size 4) on two sides and island B (size 2) on one. Flipped, how big is its island?", options: ["7", "11", "6"], answer: 0, why: "Count each island once: 1 + 4 + 2." },
  { q: "Why label the islands before checking the zeros?", options: ["So each 0 can add up its neighbours' sizes without re-measuring", "So the zeros are visited in order", "To find the largest island first"], answer: 0, why: "Sizes are looked up, not recounted, making each 0 cost O(1)." },
  { q: "The map is all 1s. What is the answer?", options: ["n²: there's no 0 to flip, and the whole map is one island", "n² + 1", "1"], answer: 0, why: "Flipping is optional; the island is already the whole grid." },
];
