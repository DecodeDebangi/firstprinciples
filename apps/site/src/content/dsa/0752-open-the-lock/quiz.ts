import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "How many combinations are one move from 0000 on a 4-wheel lock?", options: ["8", "4", "10"], answer: 0, why: "Each of 4 wheels up or down." },
  { q: "What does 0 turn into when turned down?", options: ["9", "1", "It can't turn down"], answer: 0, why: "The wheels wrap around." },
  { q: "Why does the two-sided search grow the smaller side?", options: ["It keeps the total number of combinations visited low", "It finds a shorter path", "The smaller side is always the start"], answer: 0, why: "Rings grow fast, so expanding the small one is cheaper." },
  { q: "What's the answer if the target is 0000 and 0000 isn't a dead end?", options: ["0", "-1", "8"], answer: 0, why: "No moves are needed." },
];
