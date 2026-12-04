import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Where is the median when k is odd?", options: ["On top of the low half", "On top of the high half", "Between the heaps"], answer: 0, why: "The low half holds one more value." },
  { q: "A value leaves but sits deep in the high heap. What happens?", options: ["It's counted as gone and popped when it reaches the top", "It's searched for and removed", "The heaps are rebuilt"], answer: 0, why: "That's lazy deletion." },
  { q: "Why balance by live counts?", options: ["Gone values still sit inside the heaps", "Heaps can't report their size", "To keep the halves sorted"], answer: 0, why: "Heap sizes include stale values." },
  { q: "What is the median of 1, 2, 5, 8?", options: ["3.5", "2", "5"], answer: 0, why: "The mean of the two middle values." },
];
