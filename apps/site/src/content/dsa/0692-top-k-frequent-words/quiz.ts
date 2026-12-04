import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Why does the heap keep the weakest kept word on top?", options: ["So it's the one to drop when a stronger word arrives", "To sort the answer", "Because heaps can only be min-heaps"], answer: 0, why: "The top is exactly the word that should leave." },
  { q: "go and at both appear 3 times. Which is weaker in the heap?", options: ["go: later in the alphabet", "at", "Neither"], answer: 0, why: "Ties go alphabetically, so the later word ranks lower." },
  { q: "How big does the heap get?", options: ["At most k + 1", "m", "n"], answer: 0, why: "It's trimmed back to k after every push." },
  { q: "What does each push or pop cost?", options: ["O(log k)", "O(log m)", "O(1)"], answer: 0, why: "The heap holds about k items." },
];
