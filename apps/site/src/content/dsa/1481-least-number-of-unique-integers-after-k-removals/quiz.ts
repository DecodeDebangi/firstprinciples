import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Counts are 5 ×1, 8 ×2, 2 ×4 and k = 4. How many different values are left?", options: ["1", "2", "0"], answer: 0, why: "Drop 5 (1 removal) and 8 (2 removals); 1 removal is left, not enough for the four 2s. Only 2 is left." },
  { q: "Why remove the rarest values first?", options: ["A value only disappears when every copy is gone, and rare values need the fewest removals", "Rare values are smaller numbers", "The list must stay sorted"], answer: 0, why: "Each value gone costs its count in removals, so cheap values first gets rid of the most." },
  { q: "Why can the bucket version skip sorting?", options: ["Every count is a whole number from 1 to n, so it can index an array", "Hash maps keep their keys sorted", "Counts are always small"], answer: 0, why: "Tallying by count in an array of size n + 1 puts them in order with no comparisons." },
];
