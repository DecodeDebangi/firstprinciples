import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Is \"aaab\" possible?", options: ["No: 3 a's in 4 places", "Yes: \"abaa\"", "Yes: \"aaba\""], answer: 0, why: "More than ceil(4 / 2) = 2." },
  { q: "Why fill even positions first, most frequent letter first?", options: ["Its copies land two apart and it gets the room it needs", "Even positions are special", "To sort the string"], answer: 0, why: "The most frequent letter is the hardest to space out." },
  { q: "In the heap version, the top letter matches the last one written. What next?", options: ["Write the next most frequent instead, then put the top back", "Write it anyway", "Give up"], answer: 0, why: "Only if nothing else is left is it impossible." },
  { q: "What's the limit for a string of length 7?", options: ["4 copies of one letter", "3", "7"], answer: 0, why: "ceil(7 / 2) = 4: positions 0, 2, 4, 6." },
];
