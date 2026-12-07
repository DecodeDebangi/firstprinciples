import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many insertions does \"abc\" need?", options: ["2", "1", "3"], answer: 0, why: "Insert b and a at the end to get \"abcba\". No single letter can mirror both a and b." },
  { q: "A 7-letter string's longest palindromic subsequence has 5 letters. How many insertions does it need?", options: ["2", "5", "7"], answer: 0, why: "The 5 kept letters already pair up; each of the other 2 needs a partner inserted: 7 - 5 = 2." },
  { q: "A range starts and ends with \"x\", and its inside needs 3 insertions. What does the range need?", options: ["3", "4", "5"], answer: 0, why: "The two x's already mirror each other, so only the inside needs fixing." },
];
