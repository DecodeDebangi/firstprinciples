import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why can't an increasing path loop back to a cell?", options: ["Every step goes to a bigger number", "The grid is small", "Each cell is visited once"], answer: 0, why: "Coming back would need a smaller number." },
  { q: "longest(r, c) for a cell whose neighbours are all smaller is…", options: ["1", "0", "The number of neighbours"], answer: 0, why: "The path is just that cell." },
  { q: "A cell's bigger neighbours have longest values 2 and 4. What is the cell's?", options: ["5", "6", "4"], answer: 0, why: "1 plus the best neighbour." },
  { q: "Why is the memoised version O(m × n)?", options: ["Each cell is worked out once, checking 4 neighbours", "It skips half the cells", "It sorts the cells"], answer: 0, why: "Every later request is a table lookup." },
];
