import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "AAAABBC, n = 2: what does A alone force?", options: ["(4 − 1) × 3 + 1 = 10 units", "4 units", "7 units"], answer: 0, why: "Three frames of 3, then the last A." },
  { q: "When is the answer just the number of tasks?", options: ["When the other tasks fill every gap", "When n = 0 only", "Never"], answer: 0, why: "Then no unit is idle." },
  { q: "In the simulation, which task runs at each tick?", options: ["The ready task with the most copies left", "Alphabetical order", "The one that waited longest"], answer: 0, why: "It's the hardest to fit later." },
  { q: "What does 'ties' count?", options: ["Tasks that share the largest count", "Idle units", "Different tasks"], answer: 0, why: "Each one ends the last frame." },
];
