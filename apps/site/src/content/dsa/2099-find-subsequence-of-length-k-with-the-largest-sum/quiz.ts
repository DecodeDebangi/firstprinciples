import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why must the chosen indexes be sorted back before returning?", options: ["A subsequence keeps the original order", "To make the sum bigger", "Heaps return random order"], answer: 0, why: "Only the k largest values matter, but their order comes from nums." },
  { q: "Kept (min-heap): 3, 5, 4 and a 6 arrives with k = 3. What leaves?", options: ["3", "6", "5"], answer: 0, why: "The smallest of the four can't be among the 3 largest." },
  { q: "What is the heap version's extra space?", options: ["O(k)", "O(n)", "O(1)"], answer: 0, why: "The heap never holds more than k + 1 items." },
];
