import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why not stop at the first match binary search finds?", options: ["It could be any copy, not the first or last", "It's always the middle copy", "Binary search can't find matches"], answer: 0, why: "With [4, 4, 4], the search may land on any of them." },
  { q: "What do you return when the target isn't there?", options: ["[-1, -1]", "[0, 0]", "The nearest positions"], answer: 0, why: "Both searches finish with found still −1." },
  { q: "If every number equals the target, what does the scan cost?", options: ["O(n)", "O(log n)", "O(1)"], answer: 0, why: "It reads everything; the binary searches still take O(log n)." },
];
