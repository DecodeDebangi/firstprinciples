import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can't the node simply be unlinked?", options: ["Unlinking needs the node before it, which you don't have", "Nodes can't be removed", "It's the head"], answer: 0, why: "Only the previous node's next points at it." },
  { q: "Why is the node never the last one?", options: ["The trick copies from the next node, which must exist", "Last nodes have no value", "It would be O(n)"], answer: 0, why: "There's nothing to copy into the last node." },
  { q: "After deleting the 2 from 6 → 2 → 9 → 4, what is the list?", options: ["6 → 9 → 4", "6 → 2 → 4", "2 → 9 → 4"], answer: 0, why: "The 2 node takes the value 9 and skips the old 9 node." },
];
