import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "rec1 = [0, 0, 2, 2], rec2 = [2, 0, 4, 2]. Do they overlap?", options: ["No: they only share an edge", "Yes: they touch", "Yes: the overlap is 2 × 2"], answer: 0, why: "The shared width is min(2, 4) − max(0, 2) = 0, and an edge has no area." },
  { q: "Where does the shared x range start?", options: ["At the larger of the two left edges", "At the smaller of the two left edges", "At 0"], answer: 0, why: "Both rectangles must have started, so it's the later (larger) left edge." },
  { q: "Why is checking the four ways to miss enough?", options: ["Two rectangles that aren't apart on x or on y must share area", "Rectangles never touch", "It also sorts the corners"], answer: 0, why: "If the x ranges overlap and the y ranges overlap, their product is a shared rectangle." },
];
