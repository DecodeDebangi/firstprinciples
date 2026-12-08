import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "In interval DP, dp[i][j] is the answer for which part of the input?", options: ["The stretch from position i to position j", "The best using the first i items and a size limit of j", "The first i letters of one word against the first j of another"], answer: 0, why: "Every cell is one stretch of the row, from i to j; the other two are different tables, built from beginnings of the input." },
  { q: "Why is an interval table filled by range length, shortest first?", options: ["Every range is built from strictly shorter ranges inside it", "Longer ranges are cheaper to compute", "So the table can be one row"], answer: 0, why: "dp[i][j] reads ranges like [i + 1, j] or [i, k] and [k, j], all shorter, so they must be ready first." },
  { q: "With n positions and a split point tried for every range, what does the table cost?", options: ["O(n³) time, O(n²) space", "O(n²) time, O(n) space", "O(2ⁿ) time"], answer: 0, why: "About n² / 2 ranges, each trying up to n split points, and one cell per range." },
  { q: "In Burst Balloons, why choose the balloon burst LAST in a range rather than first?", options: ["When it bursts, its neighbours are the range's fixed ends, so the two sides don't affect each other", "It always earns the most coins", "It makes the table one-dimensional"], answer: 0, why: "Bursting one first makes its neighbours touch, which ties the two sides together; the last one splits the range cleanly." },
];
