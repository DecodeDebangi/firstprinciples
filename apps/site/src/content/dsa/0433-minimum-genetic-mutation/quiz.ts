import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "How many single mutations does an 8-letter gene have?", options: ["24", "32", "8"], answer: 0, why: "8 positions × 3 other letters." },
  { q: "Start AAAAAAAA, end AAAAAAAC, bank AAAAAAAC. Answer?", options: ["1", "2", "0"], answer: 0, why: "One letter changes, and the end is in the bank." },
  { q: "The end gene isn't in the bank. Answer?", options: ["-1", "0", "The number of letters that differ"], answer: 0, why: "Every gene after the start must be in the bank." },
  { q: "Why does the search need a seen set?", options: ["A mutation can be undone, so the graph has cycles", "To sort the genes", "To count the answer"], answer: 0, why: "Without it, genes are revisited forever." },
];
