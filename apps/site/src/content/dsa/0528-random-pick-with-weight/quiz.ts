import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "w = [1, 3]. How often is index 1 picked?", options: ["3 times in 4", "1 time in 2", "1 time in 4"], answer: 0, why: "It owns draws 2, 3 and 4 out of 1 to 4." },
  { q: "Why can the running totals be binary searched?", options: ["Weights are positive, so the totals only grow", "They're random", "They're all equal"], answer: 0, why: "A growing list has a clean \"too small, then big enough\" split." },
  { q: "w = [2, 5, 3], draw 7. Which index?", options: ["1", "2", "0"], answer: 0, why: "Totals are 2, 7, 10; the first reaching 7 is at index 1." },
];
