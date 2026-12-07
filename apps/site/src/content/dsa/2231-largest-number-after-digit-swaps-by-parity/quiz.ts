import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In 1234, can the 1 and the 2 swap?", options: ["No: one is odd, one is even", "Yes: they're neighbours", "Only once"], answer: 0, why: "Swaps are only allowed between digits of the same parity." },
  { q: "What is the largest result for 1234?", options: ["3412", "4321", "3214"], answer: 0, why: "Odd places get 3 then 1, even places get 4 then 2." },
  { q: "Why does each position keep its parity?", options: ["Every swap trades a digit for one of the same parity", "Positions are fixed by the rules of numbers", "Heaps require it"], answer: 0, why: "Odd spots stay odd and even spots stay even, whatever swaps you make." },
];
