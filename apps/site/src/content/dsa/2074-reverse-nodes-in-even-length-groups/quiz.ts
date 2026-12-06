import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A 7-node list splits into groups of…", options: ["1, 2, 3 and 1", "1, 2, 4", "2, 2, 3"], answer: 0, why: "Sizes grow by one; the fourth group only gets the 1 node left." },
  { q: "The last group is meant to hold 4 but only 2 nodes are left. Reverse it?", options: ["Yes: its actual length, 2, is even", "No: 4 nodes were expected", "Only if they're sorted"], answer: 0, why: "The rule uses the group's real length." },
  { q: "Why does the first group never change?", options: ["It has one node, an odd length", "It's the head", "Reversing it is undefined"], answer: 0, why: "Length 1 is odd." },
];
