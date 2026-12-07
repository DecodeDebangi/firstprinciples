import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is 6 & 5?", options: ["4", "7", "11"], answer: 0, why: "110 & 101 = 100: only the bit both share survives, which is 4." },
  { q: "nums = [2, 7, 7, 3, 7]. What's the answer?", options: ["2", "3", "1"], answer: 0, why: "The maximum is 7, and the longest run of 7s next to each other is two long." },
  { q: "Why can't a subarray's AND be bigger than its largest element?", options: ["AND only removes bits, so x & y is at most x", "AND adds the numbers", "Subarrays are sorted"], answer: 0, why: "Every bit of x & y is also a bit of x, so the result is never more than x." },
];
