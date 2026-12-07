import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Both lists are sorted. The smallest cookie left is smaller than the smallest need left. What now?", options: ["Drop the cookie: no kid left can use it", "Drop the kid", "Stop: no more kids can be fed"], answer: 0, why: "Every kid left needs at least as much, so the cookie is useless, but a bigger cookie may still feed that kid." },
  { q: "Needs [1, 3], cookies [3, 1]. Giving the 3 to the kid needing 1 feeds how many kids?", options: ["1", "2", "0"], answer: 0, why: "The kid needing 3 is left with the cookie of size 1. Smallest fit first feeds both." },
  { q: "Why does sorting make the walk one pass?", options: ["After sorting, a cookie too small for one kid is too small for every later kid", "Sorting removes repeated values", "Sorting puts each kid next to their cookie"], answer: 0, why: "Needs only grow along the sorted list, so a skipped cookie never needs a second look." },
];
