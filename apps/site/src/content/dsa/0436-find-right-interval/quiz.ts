import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Can an interval be its own right interval?", options: ["Yes, if it starts where it ends, like [3, 3]", "Never", "Only the last one"], answer: 0, why: "start ≥ end holds for [3, 3] with itself." },
  { q: "Why keep each start's index when sorting?", options: ["The answer is the original index, not the start", "To sort faster", "Starts can repeat"], answer: 0, why: "Sorting moves things around; the index remembers where each came from." },
  { q: "For [5, 6] with starts {1, 2, 3, 5}, what's the answer?", options: ["-1", "The index of 5", "The index of 3"], answer: 0, why: "Nothing starts at 6 or later." },
];
