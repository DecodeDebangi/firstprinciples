import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "In a 6-node list, which node is the twin of index 1?", options: ["Index 4", "Index 5", "Index 3"], answer: 0, why: "The twin of i is n - 1 - i = 4." },
  { q: "Why reverse the second half?", options: ["So both halves can be walked forwards in step, twin beside twin", "To sort it", "To find the middle"], answer: 0, why: "A singly linked list can only be walked forwards." },
  { q: "What does the array version cost that the reversal doesn't?", options: ["O(n) extra space", "More time", "Wrong answers on even lists"], answer: 0, why: "Both are O(n) time; only the copy needs O(n) memory." },
];
