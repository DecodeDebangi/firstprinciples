import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums[lo], nums[mid] and nums[hi] are all 3. Why drop both ends?", options: ["You can't tell which half is in order, and neither end is the target", "They're duplicates", "To speed up"], answer: 0, why: "In [3, 1, 2, 3, 3, 3, 3] the drop is on the left; in [3, 3, 3, 3, 1, 2, 3] it's on the right." },
  { q: "What's the worst case with many repeats?", options: ["O(n)", "O(log n)", "O(n²)"], answer: 0, why: "Each shrink only removes two numbers." },
  { q: "nums[lo] ≤ nums[mid]. What does that mean here?", options: ["The left half is in order", "The right half is in order", "The target is left"], answer: 0, why: "No drop happens between lo and mid (the equal case was handled first)." },
];
