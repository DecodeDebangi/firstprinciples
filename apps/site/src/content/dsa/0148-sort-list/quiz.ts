import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why does merge sort suit linked lists?", options: ["Merging just relinks nodes, with no shifting or extra array", "Lists can be indexed", "It needs no comparisons"], answer: 0, why: "Taking the smaller front node and linking it on is O(1) per node." },
  { q: "Why cut the list with mid.next ← none?", options: ["So the left half ends there and each half can be sorted alone", "To delete the middle", "To make it circular"], answer: 0, why: "Each recursive call needs its own list that stops." },
  { q: "Merging [2, 5] and [1, 8]. What's linked first?", options: ["1", "2", "8"], answer: 0, why: "The smaller front node always goes first." },
];
