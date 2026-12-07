import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [2, 5]. One +1: which gives the bigger product?", options: ["3 × 5 = 15", "2 × 6 = 12", "Both equal"], answer: 0, why: "Raising the smaller number adds the larger one to the product." },
  { q: "Why take the mod while multiplying, not at the end?", options: ["The full product can overflow before the end", "It's faster", "Mod changes the answer otherwise"], answer: 0, why: "Taking mod at each step keeps numbers small." },
  { q: "Each +1 with the heap costs…", options: ["O(log n)", "O(n)", "O(1)"], answer: 0, why: "One pop and one push." },
];
