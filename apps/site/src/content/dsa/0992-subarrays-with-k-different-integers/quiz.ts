import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why not shrink a window to exactly k values directly?", options: ["For one end, several starts can give exactly k, so one window misses some", "Maps can't count", "k could be 0"], answer: 0, why: "Repeats on the left let a range of starts work; at-most counts all of them at once." },
  { q: "atMost(2) = 16, atMost(1) = 8. Runs with exactly 2 values?", options: ["8", "24", "16"], answer: 0, why: "16 - 8." },
  { q: "Window 2..5 is the longest with at most g values ending at 5. How many such runs end at 5?", options: ["4", "1", "5"], answer: 0, why: "Starts 2, 3, 4 and 5." },
];
