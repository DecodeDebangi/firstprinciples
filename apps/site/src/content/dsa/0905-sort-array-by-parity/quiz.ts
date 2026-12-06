import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums[l] is odd and nums[r] is even. What do you do?", options: ["Swap them", "Move l right", "Move r left"], answer: 0, why: "Each is on the wrong side, so one swap fixes both." },
  { q: "What is true of everything left of l?", options: ["It's even", "It's odd", "It's sorted"], answer: 0, why: "l only moves past even numbers, and swaps bring an even to l." },
  { q: "Does the answer have to keep the original order?", options: ["No, any order with evens first is fine", "Yes, it must be stable", "Only the odds must stay in order"], answer: 0, why: "The task accepts any arrangement with every even number before every odd one." },
];
