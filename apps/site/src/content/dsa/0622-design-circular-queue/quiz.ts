import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "k = 3, head = 1, count = 2. Where does the next item go?", options: ["Slot 0", "Slot 3", "Slot 1"], answer: 0, why: "(1 + 2) mod 3 = 0: it wraps around." },
  { q: "What does dequeue change in the ring buffer?", options: ["head and count only", "Every item's slot", "The capacity"], answer: 0, why: "The front just moves one slot along." },
  { q: "Why keep count instead of only head and tail?", options: ["head = tail could mean empty or full; count tells them apart", "It's faster to add", "To sort the queue"], answer: 0, why: "Both states have the two ends in the same place." },
];
