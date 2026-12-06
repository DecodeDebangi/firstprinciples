import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Sorted, lo = 0 and hi = 4, and their sum is below the target. How many pairs does nums[lo] make?", options: ["4", "1", "5"], answer: 0, why: "With every position 1 to 4: hi − lo pairs." },
  { q: "Why is sorting allowed when the problem talks about positions i < j?", options: ["A pair's sum doesn't depend on the order of the two numbers", "Positions don't matter at all", "It isn't allowed"], answer: 0, why: "Each unordered pair of positions is counted once either way." },
  { q: "nums[lo] + nums[hi] ≥ target. What's safe to do?", options: ["Drop hi: nothing left pairs with it", "Drop lo", "Count hi − lo"], answer: 0, why: "nums[lo] is the smallest left, so any other partner is worse." },
];
