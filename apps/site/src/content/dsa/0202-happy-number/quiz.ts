import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is next(68)?", options: ["100", "14", "48"], answer: 0, why: "6² + 8² = 36 + 64 = 100, and next(100) = 1, so 68 is happy." },
  { q: "Why does an unhappy number never run forever without repeating?", options: ["The numbers stay small, so one must come back", "It always reaches 4", "next always shrinks"], answer: 0, why: "After a step or two the values are below a few hundred, and a walk through finitely many values must repeat." },
  { q: "Why can slow and fast pointers replace the set?", options: ["In a loop, fast catches slow; otherwise fast reaches 1 first", "They visit fewer numbers", "They sort the chain"], answer: 0, why: "It's the same idea as finding a cycle in a linked list." },
];
