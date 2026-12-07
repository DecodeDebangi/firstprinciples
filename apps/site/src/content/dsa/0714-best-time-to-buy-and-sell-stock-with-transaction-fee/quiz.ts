import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Prices [1, 2, 3], fee 1. What's the most profit?", options: ["1", "0", "2"], answer: 0, why: "One trade 1 → 3 earns 2 - 1 = 1. Two trades would pay the fee twice and earn 0." },
  { q: "cash is 3, hold is -2, today's price is 8, fee is 2. What is cash after today?", options: ["4", "3", "6"], answer: 0, why: "Selling gives -2 + 8 - 2 = 4, more than 3." },
  { q: "What does hold mean?", options: ["The best profit so far while holding a share, after paying for it", "The price of the share held", "How many shares are held"], answer: 0, why: "It's a profit that counts the purchase price as already spent, so it's often negative." },
];
