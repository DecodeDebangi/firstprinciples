import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "hi is 6 and lo is -12. The next number is -2. What is the new hi?", options: ["24", "-2", "-12"], answer: 0, why: "A negative swaps them: hi = max(-2, -12 × -2) = 24." },
  { q: "What's the largest product subarray of [-3, 0, -1]?", options: ["0", "3", "-1"], answer: 0, why: "The 0 splits the list, and -3 and -1 alone are negative; the subarray [0] gives 0." },
  { q: "Why must the smallest product be tracked?", options: ["A negative number turns it into the largest", "To detect zeros", "To return it if all numbers are negative"], answer: 0, why: "Multiplying the most negative product by a negative gives the biggest positive one." },
];
