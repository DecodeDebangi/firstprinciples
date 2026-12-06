import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [5, 2, 8, 3, 2], k = 2. Do the two 2s count?", options: ["No: they're 3 places apart", "Yes: they're equal", "Yes: both are inside the array"], answer: 0, why: "Positions 1 and 4 are 3 apart, more than k." },
  { q: "Why does the set hold at most k numbers?", options: ["A repeat must be within k places, so older numbers can't help", "Sets can't grow past k", "To keep it sorted"], answer: 0, why: "Anything more than k places back is too far for every later number too." },
  { q: "What's the space of the window approach?", options: ["O(k)", "O(n²)", "O(1)"], answer: 0, why: "The set never holds more than k numbers." },
];
