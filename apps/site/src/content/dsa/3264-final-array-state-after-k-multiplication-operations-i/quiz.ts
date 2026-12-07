import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [4, 3, 5, 3]. Which 3 is multiplied first?", options: ["The one at index 1", "The one at index 3", "Both"], answer: 0, why: "Ties go to the first occurrence." },
  { q: "Why store the index with each value in the heap?", options: ["To know where to write the new value, and to break ties", "To sort by index", "Heaps need two numbers"], answer: 0, why: "The answer is the array, so each value must remember its position." },
  { q: "What does each operation cost with the heap?", options: ["O(log n)", "O(n)", "O(1)"], answer: 0, why: "One pop and one push." },
];
