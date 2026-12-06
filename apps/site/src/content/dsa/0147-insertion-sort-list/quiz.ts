import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why use a dummy node before the sorted list?", options: ["Inserting at the front works like inserting anywhere else", "It stores the length", "It makes the list circular"], answer: 0, why: "There is always a node before the insert point." },
  { q: "Sorted: 1, 4, 6. Where does 3 go?", options: ["Between 1 and 4", "At the front", "At the end"], answer: 0, why: "1 ≤ 3 < 4." },
  { q: "Already-sorted input with the tail check takes…", options: ["O(n): one comparison per node", "O(n²)", "O(n log n)"], answer: 0, why: "Every node is at least the tail, so none needs a walk." },
];
