import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is XC worth?", options: ["90", "110", "100"], answer: 0, why: "X (10) is less than C (100), so it's subtracted: −10 + 100." },
  { q: "In CDXLIX, which letters are subtracted?", options: ["C, X and I", "D, L and X", "Only the first C"], answer: 0, why: "Each is followed by a bigger letter: C before D, X before L, I before X." },
  { q: "Why is the last letter always added?", options: ["Nothing comes after it, so it can't be smaller than the next letter", "It's always I", "Roman numerals end with the biggest letter"], answer: 0, why: "Subtraction needs a bigger letter to its right." },
];
