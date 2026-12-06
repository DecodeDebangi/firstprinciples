import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In a 6-node list, the 2nd node from the end is which from the start?", options: ["The 5th", "The 4th", "The 2nd"], answer: 0, why: "n - k + 1 = 6 - 2 + 1 = 5." },
  { q: "Why does second end on the k-th node from the end?", options: ["It stays k - 1 nodes behind fast, which ends on the last node", "It moves twice as fast", "It starts at the end"], answer: 0, why: "A fixed gap of k - 1 behind the last node is the k-th from the end." },
  { q: "Is swapping values enough here?", options: ["Yes: only the values' order is checked", "No: nodes must be relinked", "Only for even lists"], answer: 0, why: "The list's values end up in the same order either way." },
];
