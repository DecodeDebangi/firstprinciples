import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Can \"ab\" and \"ab\" interleave into \"baab\"?", options: ["No", "Yes"], answer: 0, why: "s starts with b, but both words start with a, so the very first letter can't be made." },
  { q: "Why is the pair (i, j) enough to describe where you are?", options: ["The letters used always make the first i + j letters of s", "Because s is sorted", "Because a and b have the same length"], answer: 0, why: "Whatever order the choices came in, i letters of a and j of b fill the first i + j positions of s." },
  { q: "a's next letter and b's next letter both match s's next letter. What should happen?", options: ["Try both: one may lead to a dead end", "Take from a", "Take from b"], answer: 0, why: "Either word could be the right one; the example shows taking from a can get stuck." },
];
