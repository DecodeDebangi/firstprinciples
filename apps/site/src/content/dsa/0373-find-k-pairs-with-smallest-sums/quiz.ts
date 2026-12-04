import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why does the heap start with the first column?", options: ["Each row's smallest sum is its first cell", "The first column is sorted", "To save memory"], answer: 0, why: "Every row starts there." },
  { q: "After taking [4,2], which pair becomes a candidate?", options: ["[4,3], the cell to its right", "[6,2]", "[1,8]"], answer: 0, why: "Only moving right avoids pushing a cell twice." },
  { q: "How many candidates can the heap hold?", options: ["At most k", "m · n", "n"], answer: 0, why: "It starts with at most k and each pop adds at most one." },
  { q: "Why rows only up to k?", options: ["A row past the k-th can't contain any of the k smallest", "It's arbitrary", "To keep rows sorted"], answer: 0, why: "Each earlier row's first cell is already smaller." },
];
