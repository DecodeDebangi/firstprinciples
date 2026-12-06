import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can each node just be compared with the next one?", options: ["The list is sorted, so copies are side by side", "Lists never repeat", "The next node is always bigger"], answer: 0, why: "In a sorted list, all copies of a value form one run." },
  { q: "After unlinking a copy, why doesn't curr move?", options: ["The new next might be another copy", "To save time", "curr is now none"], answer: 0, why: "1 → 1 → 1 needs two unlinks from the same node." },
  { q: "What extra space does the in-place version use?", options: ["O(1)", "O(n)", "O(log n)"], answer: 0, why: "Only the curr pointer." },
];
