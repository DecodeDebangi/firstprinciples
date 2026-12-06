import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What's the sum of the ranges of [1, 3]?", options: ["2", "4", "3"], answer: 0, why: "[1] and [3] have range 0; [1, 3] has 3 − 1 = 2." },
  { q: "Why is a range sum the sum of maxes minus the sum of mins?", options: ["Each subarray adds its max and subtracts its min", "Ranges are always maxes", "Mins are zero"], answer: 0, why: "Σ(max − min) = Σ max − Σ min." },
  { q: "Why does one side use \"bigger\" and the other \"at least as big\"?", options: ["So subarrays with equal maximums are counted once", "To be faster", "It doesn't matter"], answer: 0, why: "With ties, the leftmost or rightmost copy must own the subarray, not both." },
];
