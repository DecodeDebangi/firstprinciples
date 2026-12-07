import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A column adds a carry of 1 and digits 1 and 1. What do you write, and what do you carry?", options: ["Write 1, carry 1", "Write 0, carry 1", "Write 1, carry 0"], answer: 0, why: "1 + 1 + 1 = 3: 3 mod 2 = 1, floor(3 / 2) = 1." },
  { q: "What is \"111\" + \"1\"?", options: ["\"1000\"", "\"112\"", "\"110\""], answer: 0, why: "7 + 1 = 8. The carry ripples through every column and adds a new digit." },
  { q: "Why not convert both strings to numbers?", options: ["Long strings overflow a 64-bit integer", "It's slower than column addition", "Binary strings can't be converted"], answer: 0, why: "A 64-bit integer holds at most 64 binary digits; the inputs can be far longer." },
];
