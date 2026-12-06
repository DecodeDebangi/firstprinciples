import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "t = \"AAB\". Does \"ABX\" cover it?", options: ["No: it has only one A", "Yes: it has A and B", "Yes: order doesn't matter"], answer: 0, why: "Repeats count: t needs two As." },
  { q: "need[A] is -1. What does that mean?", options: ["The window has one spare A", "One A is still missing", "A isn't in t"], answer: 0, why: "Below zero means more copies than t needs." },
  { q: "Why does the window only shrink while it covers t?", options: ["Once it stops covering, every shorter window from that left fails too", "To save memory", "Shrinking is O(n²)"], answer: 0, why: "It must grow on the right again to cover t." },
];
