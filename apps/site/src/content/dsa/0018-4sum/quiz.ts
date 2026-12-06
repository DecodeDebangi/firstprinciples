import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many numbers are fixed before the two pointers start?", options: ["Two", "One", "Three"], answer: 0, why: "i and j are fixed; lo and hi find the last two." },
  { q: "Why is this O(n³) and not O(n²)?", options: ["Each of the O(n²) pairs (i, j) runs an O(n) pointer walk", "The sort is O(n³)", "Each match costs O(n)"], answer: 0, why: "One more fixed number than 3Sum adds one factor of n." },
  { q: "The sum is above the target. What moves?", options: ["hi, to the left", "lo, to the right", "j"], answer: 0, why: "The list is sorted, so a smaller right number lowers the sum." },
];
