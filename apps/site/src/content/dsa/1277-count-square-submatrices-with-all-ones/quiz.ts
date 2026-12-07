import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many all-1 squares are in a 2 × 2 grid of 1s?", options: ["5", "4", "8"], answer: 0, why: "Four 1 × 1 squares and one 2 × 2 square." },
  { q: "A cell holds 1. Above is 2, left is 3, up-left is 1. What's the biggest square ending at it?", options: ["2", "4", "3"], answer: 0, why: "1 + min(2, 3, 1) = 2. The up-left side only supports a 1 × 1, which caps the square at 2 × 2." },
  { q: "Why take the smallest of the three neighbours?", options: ["A bigger square needs all three sides to be big enough", "It counts squares that share edges only once", "It keeps the numbers from overflowing"], answer: 0, why: "A square of size k + 1 contains a size-k square ending at each of the three neighbours, so the weakest one limits it." },
];
