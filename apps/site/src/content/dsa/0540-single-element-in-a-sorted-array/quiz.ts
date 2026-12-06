import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Where do pairs start after the single number?", options: ["At odd positions", "At even positions", "Anywhere"], answer: 0, why: "The single number shifts every later pair by one." },
  { q: "Why move mid to an even position?", options: ["So it's where a pair should start if nothing broke yet", "To round down", "Odd positions are invalid"], answer: 0, why: "Then nums[mid] = nums[mid + 1] means the pairing is still intact." },
  { q: "What's the single in [1, 1, 2, 3, 3]?", options: ["2", "1", "3"], answer: 0, why: "The pair at 2 doesn't match, and 2 is it." },
];
