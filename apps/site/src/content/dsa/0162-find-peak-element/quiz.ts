import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why must a rising side contain a peak?", options: ["Rising can't go on past the end, where it counts as −∞", "Rising sides are sorted", "It doesn't have to"], answer: 0, why: "Keep walking up; the climb has to stop somewhere, and that's a peak." },
  { q: "nums[mid] > nums[mid + 1]. What does the search keep?", options: ["lo..mid", "mid + 1..hi", "lo..mid − 1"], answer: 0, why: "mid itself may be the peak, so it stays." },
  { q: "Is the peak unique?", options: ["No, any peak is accepted", "Yes, always", "Only in sorted lists"], answer: 0, why: "[1, 3, 2, 4, 6, 5] has peaks at 1 and 4." },
];
