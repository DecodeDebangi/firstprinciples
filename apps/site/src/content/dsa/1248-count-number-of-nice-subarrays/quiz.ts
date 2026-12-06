import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which matters about each number?", options: ["Only whether it is odd", "Its exact value", "Its position from the end"], answer: 0, why: "A run is nice by its count of odd numbers, so each number is just odd or even." },
  { q: "atMost(2) = 15 and atMost(1) = 9. How many runs have exactly 2 odd numbers?", options: ["6", "24", "9"], answer: 0, why: "15 - 9: those with at most 2 minus those with at most 1." },
  { q: "4 odd numbers so far, k = 2. Which earlier points start a nice run ending here?", options: ["Points with 2 odd so far", "Points with 4", "Points with 6"], answer: 0, why: "4 - 2 = 2: the numbers after them include exactly 2 odd ones." },
];
