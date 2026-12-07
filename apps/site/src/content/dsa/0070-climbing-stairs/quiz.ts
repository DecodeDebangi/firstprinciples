import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "How many ways are there to climb 4 stairs?", options: ["5", "4", "6"], answer: 0, why: "ways(4) = ways(3) + ways(2) = 3 + 2 = 5." },
  { q: "Why are the counts for n - 1 and n - 2 added?", options: ["Every way starts with either a 1-step or a 2-step, never both", "Because there are two kinds of step", "To make the answer bigger"], answer: 0, why: "The two groups don't overlap and together cover every way up, so their sizes add." },
  { q: "What do the two-number and table versions have in common?", options: ["Both work out each count once, from the bottom up", "Both use recursion", "Both use O(n) space"], answer: 0, why: "Both fill in counts from small to large; the two-number one just forgets entries it no longer needs." },
];
