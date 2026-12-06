import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Capacity 2: put 1, put 2, get 1, put 3. Which key is evicted?", options: ["2", "1", "3"], answer: 0, why: "get 1 made 1 recent, so 2 was used longest ago." },
  { q: "What does the map store for each key?", options: ["Its node in the list", "Its position number", "Only its value"], answer: 0, why: "With the node, it can be unlinked in O(1)." },
  { q: "Why a doubly linked list rather than a singly linked one?", options: ["Unlinking a node needs its previous node, which prev gives in O(1)", "It uses less memory", "To sort the keys"], answer: 0, why: "A singly linked list would have to walk to find the node before." },
];
