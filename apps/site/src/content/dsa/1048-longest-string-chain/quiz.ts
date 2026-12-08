import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Is \"rat\" a predecessor of \"rate\"?", options: ["Yes: add an e at the end", "No: the letters changed", "No: they're the same length"], answer: 0, why: "Removing the e from \"rate\" gives \"rat\", with everything else in order." },
  { q: "Why sort the words by length first?", options: ["A word's predecessor is one letter shorter, so it's already done", "To find duplicates", "Alphabetical order is needed"], answer: 0, why: "The table only looks back, so every possible predecessor must come before the word." },
  { q: "Instead of comparing with every shorter word, what does the faster version do?", options: ["Remove each letter in turn and look the result up in a map", "Binary search the words", "Sort the letters of each word"], answer: 0, why: "A word of length L has only L candidate predecessors, so look those up directly." },
];
