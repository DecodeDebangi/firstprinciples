import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why can at most two values appear more than n / 3 times?", options: ["Three of them would need more than n numbers in total", "The list is sorted", "Because there are two candidates"], answer: 0, why: "3 × (more than n / 3) is more than n." },
  { q: "Why recount the candidates at the end?", options: ["Surviving the votes doesn't prove a value has enough copies", "To sort them", "The votes are always right"], answer: 0, why: "In [1, 2, 3], the last numbers end as candidates, but none appears more than once." },
  { q: "For [3, 3, 4, 4, 4, 5], what's the answer?", options: ["[4]", "[3, 4]", "[3, 4, 5]"], answer: 0, why: "n / 3 = 2. 4 appears 3 times; 3 appears only twice, which isn't more than 2." },
];
