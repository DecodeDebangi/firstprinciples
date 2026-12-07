import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why should the largest number be paired with the second largest?", options: ["The largest never scores, so its partner should be as big as possible", "Large numbers must be next to each other in the list", "It makes the pairs equal"], answer: 0, why: "The largest is never a pair's smaller number; the partner scores, so give it the biggest partner left." },
  { q: "Sorted: [1, 2, 5, 6, 8, 9]. What's the best total?", options: ["14", "15", "8"], answer: 0, why: "Pairs (1, 2), (5, 6), (8, 9) score 1 + 5 + 8 = 14." },
  { q: "After sorting, which positions score?", options: ["0, 2, 4, …", "1, 3, 5, …", "The first half"], answer: 0, why: "Each neighbour pair (i, i + 1) scores its smaller number, the one at the even index i." },
];
