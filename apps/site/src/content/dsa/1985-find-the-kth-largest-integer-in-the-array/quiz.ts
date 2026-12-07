import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "As text, \"9\" > \"1000\". As numbers?", options: ["1000 is bigger: it has more digits", "9 is bigger", "They're equal"], answer: 0, why: "Plain text order compares the first characters; numbers compare length first." },
  { q: "Two copies of 45 and k = 3 in 7, 213, 45, 9, 1000, 45. The answer?", options: ["45", "9", "213"], answer: 0, why: "Duplicates count separately: 1000, 213, 45, 45, …" },
  { q: "Why compare as strings at all?", options: ["The numbers can have up to 100 digits", "Strings sort faster", "To keep leading zeros"], answer: 0, why: "They don't fit in a 64-bit integer." },
];
