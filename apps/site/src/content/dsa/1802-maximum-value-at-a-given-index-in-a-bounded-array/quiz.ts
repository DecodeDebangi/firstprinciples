import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "n = 4, index = 0, peak 3. What's the cheapest list?", options: ["[3, 2, 1, 1]", "[3, 1, 1, 1]", "[3, 2, 1, 0]"], answer: 0, why: "Neighbours differ by at most 1, and every value must be at least 1." },
  { q: "Why can binary search find the peak?", options: ["A higher peak never needs a smaller total", "The list is sorted", "maxSum is small"], answer: 0, why: "So the peaks split into \"fits\" then \"too big\"." },
  { q: "Why round mid up?", options: ["lo ← mid would loop forever when hi = lo + 1", "To be faster", "To stay positive"], answer: 0, why: "Rounding down could pick mid = lo, which doesn't shrink the range." },
];
