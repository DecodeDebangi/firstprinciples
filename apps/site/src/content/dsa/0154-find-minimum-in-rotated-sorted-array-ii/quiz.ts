import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums[mid] = nums[hi]. Why is hi -= 1 safe?", options: ["The value at hi still exists at mid", "hi is never the minimum", "It isn't safe"], answer: 0, why: "Even if nums[hi] is the minimum, the same value remains in range at mid." },
  { q: "Why compare with nums[hi] rather than nums[lo]?", options: ["nums[hi] tells which side of the drop mid is on, even with no rotation", "It's always smaller", "nums[lo] might be missing"], answer: 0, why: "With an unrotated list, comparing with nums[lo] can point the wrong way." },
  { q: "What's the worst case for [1, 1, 1, 1, 1, 0, 1]?", options: ["O(n): many equal steps", "O(log n)", "O(1)"], answer: 0, why: "Most comparisons are equal, so hi shrinks one at a time." },
];
