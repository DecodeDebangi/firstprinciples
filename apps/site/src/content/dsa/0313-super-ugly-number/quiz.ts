import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With primes [3], what is the 4th super ugly number?", options: ["27", "12", "9"], answer: 0, why: "The numbers are 1, 3, 9, 27: powers of 3." },
  { q: "With primes [2, 5], the candidates are 10 (from 5 × 2) and 10 (from 2 × 5). What happens?", options: ["10 is added once and both pointers move", "10 is added twice", "Only the ×2 pointer moves"], answer: 0, why: "Moving every pointer that produced the smallest candidate keeps each number in the list once." },
  { q: "The candidates are 8, 10 and 14. Which number is appended?", options: ["8", "14", "10"], answer: 0, why: "The list is built in increasing order, so the smallest candidate comes next." },
];
