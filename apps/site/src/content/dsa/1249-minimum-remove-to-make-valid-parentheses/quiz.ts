import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Which ) must be removed?", options: ["One that comes when no ( is open", "Every second )", "The last one"], answer: 0, why: "It has nothing before it to close." },
  { q: "What does \"))((\" become?", options: ["\"\"", "\"()\"", "\")(\""], answer: 0, why: "Both ) come before any (, and both ( are never closed." },
  { q: "Why is removing only these the minimum?", options: ["Each removed one can't be matched by any choice", "Removing more is never valid", "The stack sorts them"], answer: 0, why: "An unmatched ) has too few ( before it, and leftover ( have too few ) after them." },
];
