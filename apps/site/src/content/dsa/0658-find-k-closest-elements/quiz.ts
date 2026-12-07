import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "x = 8: 4 and 12 are both 4 away. Which is closer by the rules?", options: ["4: ties go to the smaller number", "12", "Neither"], answer: 0, why: "Equal distance is broken by the smaller value." },
  { q: "Why must the answer be a window of the sorted array?", options: ["The k closest to x are consecutive around x", "k is small", "The array has no repeats"], answer: 0, why: "Skipping a number would leave a closer one out." },
  { q: "x - arr[mid] = 5, arr[mid + k] - x = 1. Where does the window start?", options: ["After mid", "At mid", "Before mid"], answer: 0, why: "arr[mid] is the worse end, so it can't be in the window." },
];
