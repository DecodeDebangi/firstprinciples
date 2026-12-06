import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why fill out from the back?", options: ["The largest square is always at one of the two ends", "The smallest square is always at an end", "To avoid an extra array"], answer: 0, why: "The smallest square can sit in the middle (near zero); the largest is at an end." },
  { q: "nums = [-7, 2, 5]. Which square comes first from the back?", options: ["49", "25", "4"], answer: 0, why: "|−7| = 7 beats |5| = 5." },
  { q: "What does the two-pointer version cost?", options: ["O(n) time", "O(n log n) time", "O(n²) time"], answer: 0, why: "Each step places one square and moves one pointer." },
];
