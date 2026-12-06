import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A limit needs fewer than k parts. Is it still fine?", options: ["Yes: split any part further, which never raises a sum", "No, it must be exactly k", "Only if k = 1"], answer: 0, why: "Parts can always be cut smaller, as long as there are enough numbers." },
  { q: "What's the smallest limit worth trying?", options: ["The biggest number", "The average", "1"], answer: 0, why: "That number sits in some part on its own at least." },
  { q: "How is this like Capacity To Ship Packages?", options: ["Same check: fill greedily in order, count the groups", "Both sort the input", "It isn't"], answer: 0, why: "Days there are parts here." },
];
